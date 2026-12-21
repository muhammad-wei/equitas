// Equitas v0.1 — deterministic illustrative model, not calibrated or predictive.
export const BASE_YEAR = 2025;
export const END_YEAR = 2075;

const REGION_SEEDS = [
  { id: "asia", name: "Asia-Pacific", population: 4.78, ai: 1.00, robots: 0.12, productivity: 1.00, prosperity: 50, inequality: 0.58, energy: 0.66, description: "A broad illustrative macro-region with diverse economies, age structures and automation capacity." },
  { id: "europe", name: "Europe & Africa", population: 2.05, ai: 0.96, robots: 0.15, productivity: 1.04, prosperity: 54, inequality: 0.49, energy: 0.59, description: "A deliberately aggregated region spanning very different demographic and institutional conditions." },
  { id: "americas", name: "Americas", population: 1.39, ai: 1.08, robots: 0.17, productivity: 1.08, prosperity: 58, inequality: 0.61, energy: 0.72, description: "A broad macro-region with high variation in productive capacity, access and wealth concentration." }
];

export const DEFAULTS = Object.freeze({ aiGrowth: 8, robotics: 5, redistribution: 45, bargaining: 50, fertility: -0.2, scenario: "baseline" });

export function scenarioConfig(name) {
  const presets = {
    baseline: { redistribution: 45, bargaining: 50, aiGrowth: 8, robotics: 5 },
    shared: { redistribution: 82, bargaining: 78, aiGrowth: 9, robotics: 7 },
    concentrated: { redistribution: 15, bargaining: 22, aiGrowth: 12, robotics: 10 },
    services: { redistribution: 72, bargaining: 58, aiGrowth: 8, robotics: 5 }
  };
  return { ...DEFAULTS, ...(presets[name] || presets.baseline), scenario: name };
}

const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));

export function runSimulation(config = DEFAULTS) {
  const rows = [];
  let regions = REGION_SEEDS.map(r => ({ ...r }));
  let legitimacy = 0.62;
  let policy = config.redistribution / 100;
  let bargaining = config.bargaining / 100;
  let demand = 0.62;

  for (let year = BASE_YEAR; year <= END_YEAR; year++) {
    if (year > BASE_YEAR) {
      const elapsed = year - BASE_YEAR;
      const automationShock = regions.reduce((s, r) => s + r.robots, 0) / regions.length;
      const inequalityPressure = regions.reduce((s, r) => s + r.inequality, 0) / regions.length;
      const unmetDemand = 1 - demand;
      // Institutional response rises with visible insecurity and organizing capacity,
      // but is constrained by capture and institutional capacity.
      const politicalPressure = clamp((inequalityPressure - 0.42) * 0.7 + (automationShock - 0.12) * 0.55 + (1 - legitimacy) * 0.25);
      const captureDrag = config.scenario === "concentrated" ? 0.62 : config.scenario === "shared" ? 0.12 : 0.32;
      const policyTarget = clamp(0.18 + politicalPressure * 0.72 - captureDrag * 0.28 + (config.scenario === "services" ? 0.22 : 0));
      policy += (policyTarget - policy) * 0.035;
      const bargainingTarget = clamp(0.18 + politicalPressure * 0.56 + (config.scenario === "shared" ? 0.2 : 0));
      bargaining += (bargainingTarget - bargaining) * 0.025;

      regions = regions.map((r, index) => {
        const localFactor = [1.0, 0.88, 1.12][index];
        const aiGrowth = config.aiGrowth / 100 * localFactor;
        const robotGrowth = config.robotics / 100 * localFactor;
        const ai = r.ai * (1 + aiGrowth);
        const robots = clamp(r.robots + robotGrowth * (1 - r.robots) * (0.75 + r.ai * 0.12));
        const productivity = r.productivity * (1 + 0.012 + aiGrowth * 0.34 + robotGrowth * 0.22);
        const demographicRate = (config.fertility / 100) + [-0.0015, -0.001, 0.001][index];
        const population = r.population * (1 + demographicRate);
        const ownershipDrag = config.scenario === "concentrated" ? 0.012 : 0.004;
        const inequality = clamp(r.inequality + robots * (0.004 + ownershipDrag) - policy * 0.009 - bargaining * 0.006);
        const incomeGain = (productivity - r.productivity) * 18;
        const prosperity = clamp((r.prosperity / 100) + incomeGain / 100 + policy * 0.003 + bargaining * 0.0015 - inequality * 0.002, 0.05, 0.98) * 100;
        const energy = clamp(r.energy + robots * 0.0018 + aiGrowth * 0.025 - (productivity - r.productivity) * 0.8);
        return { ...r, ai, robots, productivity, population, inequality, prosperity, energy };
      });
      const avgProsperity = regions.reduce((s, r) => s + r.prosperity, 0) / regions.length;
      demand = clamp(demand + (avgProsperity / 100 - inequalityPressure * 0.35 - demand) * 0.04 + unmetDemand * 0.002);
      legitimacy = clamp(legitimacy + (avgProsperity / 100 - inequalityPressure * 0.45 - legitimacy) * 0.035 + (policy - 0.4) * 0.003);
    }

    const population = regions.reduce((s, r) => s + r.population, 0);
    const mean = regions.reduce((s, r) => s + r.prosperity, 0) / regions.length;
    const ai = regions.reduce((s, r) => s + r.ai, 0) / regions.length;
    const robots = regions.reduce((s, r) => s + r.robots, 0) / regions.length;
    const inequality = regions.reduce((s, r) => s + r.inequality, 0) / regions.length;
    rows.push({
      year, population, ai, robots, prosperity: mean, inequality,
      redistribution: policy * 100, bargaining: bargaining * 100,
      legitimacy: legitimacy * 100, demand: demand * 100,
      regions: regions.map(r => ({ ...r }))
    });
  }
  return rows;
}

export function getLayerValue(region, layer) {
  return ({
    population: region.population / 5.0,
    ai: clamp((region.ai - 0.8) / 3.2),
    robotics: region.robots,
    prosperity: region.prosperity / 100,
    inequality: region.inequality,
    energy: region.energy
  })[layer] ?? 0;
}
