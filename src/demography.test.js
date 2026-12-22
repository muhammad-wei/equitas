import test from "node:test";
import assert from "node:assert/strict";
import {
  AGE_BAND_STARTS, buildPopulationAgeBands, calculateAgeBandMortalityScale,
  stepDetailedDemography, summarizeAgeBands
} from "./demography.js";
import { DEFAULTS, REGION_SEEDS, runSimulation } from "./simulation.js";

function equalSexProfile() {
  return AGE_BAND_STARTS.map(ageGroupStart => ({
    ageGroupStart, male: 50, female: 50, total: 100
  }));
}

test("WPP age bands scale to WDI population without changing within-band sex ratios", () => {
  const scaled = buildPopulationAgeBands(equalSexProfile(), 2_100_000);
  assert.equal(scaled.length, 21);
  assert.ok(Math.abs(scaled.reduce((sum, row) => sum + row.total, 0) - 2_100_000) < 1e-6);
  for (const band of scaled) {
    assert.ok(Math.abs(band.male / band.total - 0.5) < 1e-12);
    assert.ok(Math.abs(band.female / band.total - 0.5) < 1e-12);
  }
});

test("age-band scaling rejects missing, duplicate and invalid source groups", () => {
  const incomplete = equalSexProfile().slice(1);
  assert.throws(() => buildPopulationAgeBands(incomplete, 2_100), /complete 21-band/);
  const duplicate = equalSexProfile();
  duplicate[1] = { ...duplicate[1], ageGroupStart: 0 };
  assert.throws(() => buildPopulationAgeBands(duplicate, 2_100), /invalid or duplicate/);
  const invalid = equalSexProfile();
  invalid[0] = { ...invalid[0], male: -1, total: 99 };
  assert.throws(() => buildPopulationAgeBands(invalid, 2_100), /invalid or unreconciled/);
});

test("age/sex mortality scale reconciles to the observed crude death rate at initialization", () => {
  const bands = buildPopulationAgeBands(equalSexProfile(), 2_100_000);
  const rate = 9.4;
  const scale = calculateAgeBandMortalityScale(bands, rate);
  const baselineDeaths = bands.reduce((total, band) => {
    const baseline = {
      0: 0.0018, 5: 0.00025, 10: 0.00015, 15: 0.00025, 20: 0.00030,
      25: 0.00035, 30: 0.00045, 35: 0.00060, 40: 0.00085, 45: 0.00120,
      50: 0.00180, 55: 0.00270, 60: 0.00420, 65: 0.00650, 70: 0.01050,
      75: 0.01700, 80: 0.02800, 85: 0.04500, 90: 0.07200, 95: 0.11000, 100: 0.16000
    }[band.ageGroupStart];
    return total + baseline * (band.male * 1.12 + band.female * 0.88);
  }, 0);
  const population = bands.reduce((total, band) => total + band.total, 0);
  assert.ok(Math.abs(baselineDeaths * scale / population * 1000 - rate) < 1e-10);
});

test("detailed cohort stepping conserves population and advances five-year age bands", () => {
  const ageBands = equalSexProfile();
  const population = ageBands.reduce((total, row) => total + row.total, 0);
  const step = stepDetailedDemography({
    population,
    ageBands,
    birthRate: 4,
    migrationRate: 1,
    mortalityScale: 0
  }, 0, 0);
  const expected = population + step.births + step.netMigration - step.deaths;
  assert.ok(Math.abs(step.population - expected) < 1e-9);
  assert.ok(Math.abs(step.ageBands[0].male - (40 + step.births * 0.512 + (1 * 50 / 1000))) < 1e-9);
  assert.ok(Math.abs(step.ageBands[1].male - (40 + 10 + (1 * 50 / 1000))) < 1e-9);
  assert.ok(Math.abs(step.ageBands.at(-1).male - (50 + 10 + (1 * 50 / 1000))) < 1e-9);
  const summary = summarizeAgeBands(step.ageBands);
  assert.ok(Math.abs(summary.population - step.population) < 1e-9);
  assert.ok(Math.abs(summary.age.children + summary.age.working + summary.age.older - step.population) < 1e-9);
});

test("WPP-calibrated simulation carries detailed male/female cohorts through every year", () => {
  const source = REGION_SEEDS[0];
  const ageBands = buildPopulationAgeBands(equalSexProfile(), source.population);
  const seed = {
    ...source,
    ageBands,
    mortalityScale: calculateAgeBandMortalityScale(ageBands, 9.2)
  };
  const rows = runSimulation(DEFAULTS, { regionSeeds: [seed] });
  assert.equal(rows[0].regions[0].ageBands.length, 21);
  assert.equal(rows[1].regions[0].ageBands.length, 21);
  assert.notDeepEqual(rows[0].regions[0].ageBands, rows[1].regions[0].ageBands);
  for (const row of rows) {
    const region = row.regions[0];
    const ageTotal = region.age.children + region.age.working + region.age.older;
    const bandTotal = region.ageBands.reduce((total, band) => total + band.male + band.female, 0);
    assert.ok(Math.abs(region.population - ageTotal) < 1e-8);
    assert.ok(Math.abs(region.population - bandTotal) < 1e-8);
    assert.ok(region.ageBands.every(band => band.male >= 0 && band.female >= 0));
  }
});
