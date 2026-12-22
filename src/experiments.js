import {
  BASE_YEAR, DEFAULTS, END_YEAR, SCENARIO_IDS, runSimulation, scenarioConfig
} from "./simulation.js";

export const PARETO_OBJECTIVES = Object.freeze([
  { key: "medianConsumptionIndex", label: "Median consumption", direction: "max" },
  { key: "bottom20Consumption", label: "Bottom 20% consumption", direction: "max" },
  { key: "povertyRate", label: "Poverty proxy", direction: "min" },
  { key: "employmentRate", label: "Employment rate", direction: "max" },
  { key: "laborShare", label: "Labor share", direction: "max" },
  { key: "legitimacy", label: "Institutional legitimacy", direction: "max" },
  { key: "energyPressure", label: "Energy pressure", direction: "min" }
]);

export const UNCERTAINTY_RANGES = Object.freeze([
  { key: "aiGrowth", label: "AI capability growth", min: 2, max: 16 },
  { key: "taskSubstitution", label: "Task substitution", min: 0.20, max: 0.90 },
  { key: "redistribution", label: "Redistribution response", min: 10, max: 90 },
  { key: "capitalTax", label: "Capital tax", min: 5, max: 55 },
  { key: "employeeOwnership", label: "Employee ownership", min: 0, max: 45 },
  { key: "consumptionPropensity", label: "Consumption propensity", min: 45, max: 99 },
  { key: "institutionalLag", label: "Institutional lag", min: 2, max: 25 },
  { key: "energyConstraint", label: "Energy availability", min: 50, max: 115 },
  { key: "lobbyingIntensity", label: "Lobbying intensity", min: 0, max: 90 }
]);

export function extractOutcomeMetrics(row) {
  return {
    year: row.year,
    medianConsumptionIndex: row.medianConsumptionIndex,
    bottom20Consumption: row.bottom20Consumption,
    povertyRate: row.povertyRate,
    employmentRate: row.employmentRate,
    laborShare: row.laborShare,
    legitimacy: row.legitimacy,
    energyPressure: row.energyPressure,
    population: row.population,
    gdpPerCapita: row.gdpPerCapita,
    investment: row.investment
  };
}

function dominates(a, b, tolerance = 1e-9) {
  let strictlyBetter = false;
  for (const objective of PARETO_OBJECTIVES) {
    const left = a.metrics[objective.key];
    const right = b.metrics[objective.key];
    if (!Number.isFinite(left) || !Number.isFinite(right)) return false;
    const difference = objective.direction === "max" ? left - right : right - left;
    if (difference < -tolerance) return false;
    if (difference > tolerance) strictlyBetter = true;
  }
  return strictlyBetter;
}

export function calculateParetoFrontier(results) {
  const annotated = results.map((candidate, index) => {
    const dominators = [];
    for (let i = 0; i < results.length; i++) {
      if (i !== index && dominates(results[i], candidate)) {
        dominators.push(results[i].id);
      }
    }
    return {
      ...candidate,
      dominated: dominators.length > 0,
      dominators,
      isPareto: dominators.length === 0
    };
  });
  return {
    objectives: PARETO_OBJECTIVES,
    results: annotated,
    frontier: annotated.filter(result => result.isPareto),
    dominated: annotated.filter(result => result.dominated)
  };
}

export function evaluateScenarioPresets(options = {}) {
  const requestedYear = Number(options.year ?? END_YEAR);
  const year = Math.max(BASE_YEAR, Math.min(END_YEAR, Math.round(requestedYear)));
  const regionSeeds = options.regionSeeds;
  const baseOverrides = options.baseOverrides || {};
  const results = SCENARIO_IDS.map(id => {
    const config = { ...scenarioConfig(id), ...baseOverrides, scenario: id };
    const rows = runSimulation(config, { regionSeeds });
    const row = rows[year - BASE_YEAR];
    return {
      id,
      label: options.labels?.[id] || id,
      year,
      config,
      metrics: extractOutcomeMetrics(row)
    };
  });
  return calculateParetoFrontier(results);
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function shuffled(values, random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function quantile(values, q) {
  const sorted = [...values].filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  const fraction = position - lower;
  return sorted[lower] * (1 - fraction) + sorted[upper] * fraction;
}

function summarizeSamples(samples) {
  const keys = PARETO_OBJECTIVES.map(item => item.key);
  return Object.fromEntries(keys.map(key => {
    const values = samples.map(sample => sample.metrics[key]);
    return [key, {
      p10: quantile(values, 0.10),
      p50: quantile(values, 0.50),
      p90: quantile(values, 0.90),
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.filter(Number.isFinite).length
    }];
  }));
}

// Latin-hypercube draws represent uncertainty in model parameters. They do not
// represent stochastic year-by-year shocks or a probability distribution of futures.
export function runParameterUncertainty(baseConfig = DEFAULTS, options = {}) {
  const sampleCount = Math.max(4, Math.min(128, Math.round(options.sampleCount ?? 24)));
  const seed = Number(options.seed ?? 20261222) >>> 0;
  const year = Math.max(BASE_YEAR, Math.min(END_YEAR, Math.round(options.year ?? END_YEAR)));
  const ranges = options.ranges || UNCERTAINTY_RANGES;
  const random = seededRandom(seed);
  const columns = {};
  for (const range of ranges) {
    columns[range.key] = shuffled(
      Array.from({ length: sampleCount }, (_, i) => i),
      random
    ).map(stratum => range.min + ((stratum + random()) / sampleCount) * (range.max - range.min));
  }
  const samples = [];
  for (let i = 0; i < sampleCount; i++) {
    const config = { ...baseConfig };
    for (const range of ranges) config[range.key] = columns[range.key][i];
    const rows = runSimulation(config, { regionSeeds: options.regionSeeds });
    samples.push({
      id: "lhs-" + String(i + 1).padStart(3, "0"),
      parameters: Object.fromEntries(ranges.map(range => [range.key, config[range.key]])),
      metrics: extractOutcomeMetrics(rows[year - BASE_YEAR])
    });
  }
  return {
    method: "Latin hypercube parameter uncertainty",
    seed,
    sampleCount,
    year,
    ranges: ranges.map(range => ({ ...range })),
    interpretation: "Conditional sensitivity to the stated parameter ranges; not a forecast probability or stochastic shock model.",
    summary: summarizeSamples(samples),
    samples
  };
}

export function runOneFactorSensitivity(baseConfig = DEFAULTS, options = {}) {
  const year = Math.max(BASE_YEAR, Math.min(END_YEAR, Math.round(options.year ?? END_YEAR)));
  const ranges = options.ranges || UNCERTAINTY_RANGES;
  const results = [];
  for (const range of ranges) {
    for (const fraction of [0, 0.5, 1]) {
      const value = range.min + fraction * (range.max - range.min);
      const config = { ...baseConfig, [range.key]: value };
      const rows = runSimulation(config, { regionSeeds: options.regionSeeds });
      results.push({
        parameter: range.key,
        value,
        fraction,
        metrics: extractOutcomeMetrics(rows[year - BASE_YEAR])
      });
    }
  }
  return { year, results, ranges: ranges.map(range => ({ ...range })) };
}
