import test from "node:test";
import assert from "node:assert/strict";
import { initializeRegionalAgents, stepRegionalAgents } from "./agents.js";

const sectors = [
  { id: "manufacturing", share: 0.5, labor: 0.54, capital: 0.68, aiExposure: 0.44, robotExposure: 0.72, energy: 0.92, adoption: 0.18, capitalStock: 100 },
  { id: "services", share: 0.5, labor: 0.66, capital: 0.48, aiExposure: 0.78, robotExposure: 0.18, energy: 0.42, adoption: 0.12, capitalStock: 100 }
];
const households = [
  { id: "lowWealth", populationShare: 0.5, wageShare: 0.2, mpc: 0.96 },
  { id: "owners", populationShare: 0.5, wageShare: 0.8, mpc: 0.48 }
];
const config = {
  capitalMobility: 25, capitalTax: 26, taskSubstitution: 0.55,
  lobbyingIntensity: 35, bargaining: 50, institutionalLag: 8
};
const context = {
  config, sectors: sectors.map(sector => ({ sector, feasibility: 0.6, adoption: sector.adoption })),
  aiAccess: 0.5, energyAvailability: 0.9, laborSupply: 100, capacityUtilization: 0.82
};

test("initializes all eight SPEC agent categories with stable identities", () => {
  const state = initializeRegionalAgents({ id: "test" }, sectors, households);
  for (const key of ["households", "workers", "firms", "capitalOwners", "government",
    "laborOrganization", "financialInstitution", "automation"]) {
    assert.ok(state[key], key + " agent category missing");
  }
  assert.equal(state.firms.length, sectors.length * 2);
  assert.equal(state.workers.length, sectors.length * 3);
  assert.equal(state.households.length, households.length * 3);
});

test("agent decisions are deterministic, finite and bounded", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const first = stepRegionalAgents(initial, context);
  const second = stepRegionalAgents(initial, context);
  assert.deepEqual(first, second);
  for (const value of Object.values(first.aggregates)) {
    assert.ok(Number.isFinite(value));
    assert.ok(value >= 0 && value <= 1);
  }
  for (const firm of first.state.firms) {
    assert.ok(firm.automation >= 0 && firm.automation <= 1);
    assert.ok(firm.retainedEarnings >= 0 && firm.retainedEarnings <= 1);
    assert.ok(firm.laborDemand >= 0.18 && firm.laborDemand <= 1.12);
    assert.ok(firm.researchInvestment >= 0 && firm.researchInvestment <= 1);
    assert.ok(firm.productivity >= 0.5 && firm.productivity <= 2);
  }
  for (const household of first.state.households) {
    assert.ok(household.training >= 0 && household.training <= 1);
    assert.ok(household.skills >= 0 && household.skills <= 1);
    assert.ok(household.politicalParticipation >= 0 && household.politicalParticipation <= 1);
  }
  for (const worker of first.state.workers) {
    assert.ok(worker.skill >= 0 && worker.skill <= 1);
    assert.ok(worker.jobSecurity >= 0 && worker.jobSecurity <= 1);
  }
});

test("energy scarcity and capital constraints reduce firm automation investment", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const abundant = stepRegionalAgents(initial, context).aggregates.firmAutomation;
  const constrained = stepRegionalAgents(initial, {
    ...context, energyAvailability: 0.45
  }).aggregates.firmAutomation;
  assert.ok(constrained < abundant);
});

test("higher displacement pressure strengthens organizing response", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const low = stepRegionalAgents(initial, {
    ...context, config: { ...config, taskSubstitution: 0.1 }
  }).aggregates.bargainingPower;
  const high = stepRegionalAgents(initial, {
    ...context, config: { ...config, taskSubstitution: 0.95 }
  }).aggregates.bargainingPower;
  assert.ok(high >= low);
});
