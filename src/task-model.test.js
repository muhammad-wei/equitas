import test from "node:test";
import assert from "node:assert/strict";
import {
  TASK_KEYS, OCCUPATION_PROFILES, DEFAULT_OCCUPATION_PROFILE,
  getOccupationProfile, calculateTaskExposure, calculateTaskDisplacement
} from "./task-model.js";

test("every sector occupation proxy has a normalized and complete task vector", () => {
  for (const [sectorId, occupation] of Object.entries(OCCUPATION_PROFILES)) {
    assert.deepEqual(Object.keys(occupation.taskWeights).sort(), [...TASK_KEYS].sort(), sectorId);
    assert.ok(Math.abs(Object.values(occupation.taskWeights).reduce((total, value) => total + value, 0) - 1) < 1e-10);
    const exposure = calculateTaskExposure(occupation);
    for (const key of ["aiTaskExposure", "robotTaskExposure", "humanComplementarity", "automationExposure"]) {
      assert.ok(Number.isFinite(exposure[key]) && exposure[key] >= 0 && exposure[key] <= 1);
    }
  }
  assert.equal(getOccupationProfile("unknown-sector"), DEFAULT_OCCUPATION_PROFILE);
});

test("task profiles distinguish cognitive automation, physical automation and human complementarity", () => {
  const production = calculateTaskExposure(OCCUPATION_PROFILES.manufacturing);
  const digital = calculateTaskExposure(OCCUPATION_PROFILES.market);
  const care = calculateTaskExposure(OCCUPATION_PROFILES.public);
  assert.ok(digital.aiTaskExposure > production.aiTaskExposure);
  assert.ok(production.robotTaskExposure > digital.robotTaskExposure);
  assert.ok(care.humanComplementarity > digital.humanComplementarity);
});

test("complementary human tasks reduce effective displacement without erasing gross exposure", () => {
  const occupation = OCCUPATION_PROFILES.public;
  const withoutProtection = calculateTaskDisplacement(occupation, {
    adoption: 0.8, taskSubstitution: 0.9, sectorComplementarity: 0
  });
  const withProtection = calculateTaskDisplacement(occupation, {
    adoption: 0.8, taskSubstitution: 0.9, sectorComplementarity: 0.8
  });
  assert.equal(withoutProtection.grossDisplacement, withProtection.grossDisplacement);
  assert.ok(withProtection.effectiveDisplacement < withoutProtection.effectiveDisplacement);
  assert.ok(withProtection.complementarityProtection > 0);
  const components = Object.values(withProtection.taskDisplacementByFamily)
    .reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(components - withProtection.effectiveDisplacement) < 1e-12);
});

test("task displacement rejects invalid automation and task assumptions", () => {
  assert.throws(() => calculateTaskDisplacement(OCCUPATION_PROFILES.primary, {
    adoption: 1.1, taskSubstitution: 0.5
  }), /adoption/);
  assert.throws(() => calculateTaskExposure({ taskWeights: { routineCognitive: 0.5 } }), /sum to one/);
  assert.throws(() => calculateTaskExposure({ taskWeights: { unknown: 1 } }), /Unknown task family/);
});


test("occupation transition responds to transferable skills, training access and destination demand", async () => {
  const { evaluateOccupationTransition } = await import("./task-model.js");
  const source = OCCUPATION_PROFILES.manufacturing;
  const destination = OCCUPATION_PROFILES.energy;
  const taskSkill = {
    routineCognitive: 0.72,
    nonRoutineCognitive: 0.78,
    interpersonal: 0.68,
    routineManual: 0.64,
    physicalMaintenance: 0.91
  };
  const constrained = evaluateOccupationTransition(source, destination, {
    skillProfile: taskSkill, retrainingAccess: 0.15, employment: 0.45,
    automationPressure: 0.75, sourceDemand: 0.32, destinationDemand: 0.95,
    sourceWage: 0.45, destinationWage: 0.82
  });
  const supported = evaluateOccupationTransition(source, destination, {
    skillProfile: taskSkill, retrainingAccess: 0.95, employment: 0.45,
    automationPressure: 0.75, sourceDemand: 0.32, destinationDemand: 0.95,
    sourceWage: 0.45, destinationWage: 0.82
  });
  assert.ok(supported.transitionCost < constrained.transitionCost);
  assert.ok(supported.annualTransitionRate >= constrained.annualTransitionRate);
  assert.ok(supported.annualTransitionRate >= 0 && supported.annualTransitionRate <= 0.05);
  const noOpportunity = evaluateOccupationTransition(source, destination, {
    skillProfile: taskSkill, retrainingAccess: 0.95, employment: 1,
    automationPressure: 0, sourceDemand: 0.95, destinationDemand: 0.20,
    sourceWage: 0.95, destinationWage: 0.25
  });
  assert.equal(noOpportunity.annualTransitionRate, 0);
});

test("occupation transition rejects invalid readiness and market signals", async () => {
  const { evaluateOccupationTransition } = await import("./task-model.js");
  assert.throws(() => evaluateOccupationTransition(
    OCCUPATION_PROFILES.primary, OCCUPATION_PROFILES.energy,
    { retrainingAccess: 1.2 }
  ), /retrainingAccess/);
});
