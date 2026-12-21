import test from "node:test";
import assert from "node:assert/strict";
import { runSimulation, DEFAULTS, scenarioConfig, BASE_YEAR, END_YEAR } from "./simulation.js";

test("simulation returns one annual row for every year in the horizon", () => {
  const rows = runSimulation(DEFAULTS);
  assert.equal(rows.length, END_YEAR - BASE_YEAR + 1);
  assert.equal(rows[0].year, BASE_YEAR);
  assert.equal(rows.at(-1).year, END_YEAR);
});

test("regional population equals the sum of age cohorts", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    const regionalTotal = row.regions.reduce((sum, region) => sum + region.population, 0);
    assert.ok(Math.abs(row.population - regionalTotal) < 1e-9);
    for (const region of row.regions) {
      const cohortTotal = region.age.children + region.age.working + region.age.older;
      assert.ok(Math.abs(region.population - cohortTotal) < 1e-9);
      assert.ok(region.age.children >= 0 && region.age.working >= 0 && region.age.older >= 0);
    }
  }
});

test("population changes reconcile to births, deaths and net migration", () => {
  const rows = runSimulation(DEFAULTS);
  for (let i = 1; i < rows.length; i++) {
    const prior = rows[i - 1];
    const row = rows[i];
    const expected = prior.population + row.flows.births - row.flows.deaths + row.flows.netMigration;
    assert.ok(Math.abs(row.population - expected) < 1e-8, `population flow mismatch in ${row.year}`);
  }
});

test("AI capability and robot task penetration remain bounded and non-decreasing", () => {
  const rows = runSimulation(DEFAULTS);
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].ai >= rows[i - 1].ai);
    assert.ok(rows[i].robots >= rows[i - 1].robots);
    assert.ok(rows[i].robots <= 1);
  }
});

test("policy indicators remain within their declared bounds", () => {
  for (const row of runSimulation(scenarioConfig("concentrated"))) {
    for (const key of ["redistribution", "bargaining", "legitimacy", "demand"]) {
      assert.ok(row[key] >= 0 && row[key] <= 100, `${key} outside bounds in ${row.year}`);
    }
  }
});

test("same configuration produces deterministic output", () => {
  assert.deepEqual(runSimulation(DEFAULTS), runSimulation(DEFAULTS));
});
