import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULTS, SCENARIO_IDS } from "./simulation.js";
import {
  PARETO_OBJECTIVES, UNCERTAINTY_RANGES, calculateParetoFrontier,
  evaluateScenarioPresets, runOneFactorSensitivity, runParameterUncertainty
} from "./experiments.js";

test("all mandatory scenario presets can be evaluated and assigned Pareto status", () => {
  const result = evaluateScenarioPresets({ year: 2026 });
  assert.equal(result.results.length, SCENARIO_IDS.length);
  assert.ok(result.frontier.length > 0);
  assert.equal(result.frontier.length + result.dominated.length, result.results.length);
  assert.ok(result.results.every(item => Number.isFinite(item.metrics.medianConsumptionIndex)));
});

test("Pareto dominance uses all objective directions without a composite score", () => {
  const metrics = (value, poverty) => ({
    medianConsumptionIndex: value,
    bottom20Consumption: value,
    povertyRate: poverty,
    employmentRate: 0.8,
    laborShare: 0.6,
    legitimacy: 70,
    energyPressure: 0.5
  });
  const result = calculateParetoFrontier([
    { id: "A", metrics: metrics(50, 0.2) },
    { id: "B", metrics: metrics(55, 0.1) },
    { id: "C", metrics: metrics(45, 0.3) }
  ]);
  assert.deepEqual(result.frontier.map(item => item.id), ["B"]);
  assert.deepEqual(result.dominated.map(item => item.id), ["A", "C"]);
  assert.ok(result.objectives.length >= 5);
});

test("Latin-hypercube parameter draws are reproducible and stay within declared ranges", () => {
  const options = { sampleCount: 8, seed: 1234, year: 2026 };
  const a = runParameterUncertainty(DEFAULTS, options);
  const b = runParameterUncertainty(DEFAULTS, options);
  assert.deepEqual(a, b);
  assert.equal(a.samples.length, 8);
  assert.ok(a.interpretation.includes("not a forecast probability"));
  for (const range of UNCERTAINTY_RANGES) {
    for (const sample of a.samples) {
      assert.ok(sample.parameters[range.key] >= range.min);
      assert.ok(sample.parameters[range.key] <= range.max);
    }
    const values = a.samples.map(sample => sample.parameters[range.key]).sort((x, y) => x - y);
    assert.equal(new Set(values).size, values.length);
  }
  for (const objective of PARETO_OBJECTIVES) {
    const summary = a.summary[objective.key];
    assert.ok(summary.p10 <= summary.p50 && summary.p50 <= summary.p90);
    assert.equal(summary.count, 8);
  }
});

test("one-factor sensitivity varies each selected parameter at three points", () => {
  const ranges = UNCERTAINTY_RANGES.slice(0, 2);
  const result = runOneFactorSensitivity(DEFAULTS, { year: 2026, ranges });
  assert.equal(result.results.length, 6);
  for (const key of ranges.map(range => range.key)) {
    const values = result.results.filter(item => item.parameter === key).map(item => item.fraction);
    assert.deepEqual(values, [0, 0.5, 1]);
  }
});
