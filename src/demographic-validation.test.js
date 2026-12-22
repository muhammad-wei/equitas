import test from "node:test";
import assert from "node:assert/strict";
import {
  runHistoricalDemographicBacktest
} from "./demographic-validation.js";
import { WDI_INDICATORS } from "./calibration.js";

const COUNTRIES = [
  { iso3: "USA", incomeLevel: { id: "HIC", name: "High income" } },
  { iso3: "DEU", incomeLevel: { id: "HIC", name: "High income" } },
  { iso3: "CHN", incomeLevel: { id: "UMC", name: "Upper middle income" } },
  { iso3: "MEX", incomeLevel: { id: "UMC", name: "Upper middle income" } },
  { iso3: "IND", incomeLevel: { id: "LMC", name: "Lower middle income" } },
  { iso3: "NGA", incomeLevel: { id: "LIC", name: "Low income" } }
];

const GROUPS = {
  HIC: { population: [100e6, 50e6], births: 10, deaths: 8, shares: [17, 64, 19] },
  UMC: { population: [200e6, 40e6], births: 14, deaths: 7, shares: [22, 68, 10] },
  LMC: { population: [300e6], births: 22, deaths: 8, shares: [29, 65, 6] },
  LIC: { population: [100e6], births: 34, deaths: 11, shares: [42, 55, 3] }
};

function makeSnapshot({ from = 2000, to = 2008, migrationResidual = 0, missingRateYear = null } = {}) {
  const observations = [];
  for (const country of COUNTRIES) {
    const group = GROUPS[country.incomeLevel.id];
    const baseIndex = group.population[COUNTRIES.filter(item =>
      item.incomeLevel.id === country.incomeLevel.id
    ).indexOf(country)];
    const basePopulation = group.population[baseIndex];
    for (let year = from; year <= to; year++) {
      const elapsed = year - from;
      const actualNetRate = group.births - group.deaths + migrationResidual;
      const population = basePopulation * Math.pow(1 + actualNetRate / 1000, elapsed);
      const rows = [
        [WDI_INDICATORS.population, population],
        [WDI_INDICATORS.childrenShare, group.shares[0]],
        [WDI_INDICATORS.workingAgeShare, group.shares[1]],
        [WDI_INDICATORS.olderShare, group.shares[2]],
        [WDI_INDICATORS.birthsPerThousand, group.births],
        [WDI_INDICATORS.deathsPerThousand, group.deaths]
      ];
      for (const [indicator, value] of rows) {
        if (missingRateYear === year && indicator === WDI_INDICATORS.birthsPerThousand) continue;
        observations.push({ iso3: country.iso3, year, indicator, value });
      }
    }
  }
  return {
    schemaVersion: "equitas-wdi-snapshot-v1",
    metadata: {
      datasetId: "demographic-backtest-test-fixture",
      source: "Synthetic WDI-shaped fixture (not official data)",
      fetchedAt: "2026-12-22T00:00:00.000Z",
      yearRange: { from, to },
      countryClassificationVintage: "test fixture current classification"
    },
    indicators: Object.values(WDI_INDICATORS).map(code => ({ code, label: code, unit: "fixture" })),
    countries: COUNTRIES,
    observations
  };
}

test("historical demographic backtest reproduces a no-migration population path", () => {
  const result = runHistoricalDemographicBacktest(makeSnapshot(), {
    fromYear: 2000, toYear: 2008, minCoverage: 0.8
  });
  assert.equal(result.regions.length, 3);
  assert.equal(result.fromYear, 2000);
  assert.equal(result.toYear, 2008);
  assert.ok(result.overall.meanAbsoluteErrorPercent < 1e-10);
  for (const region of result.regions) {
    assert.equal(region.annual.length, 9);
    assert.ok(region.meanAbsoluteErrorPercent < 1e-10);
    assert.ok(Math.abs(region.finalProjectedErrorPercent) < 1e-10);
    assert.ok(region.annual.slice(1).every(row => row.residualRatePerThousand !== undefined));
  }
});

test("migration and revisions remain visible as an unexplained population residual", () => {
  const result = runHistoricalDemographicBacktest(makeSnapshot({ migrationResidual: 4 }), {
    fromYear: 2000, toYear: 2008
  });
  for (const region of result.regions) {
    assert.ok(region.finalObservedPopulation > region.finalProjectedPopulation);
    assert.ok(region.finalProjectedErrorPercent < 0);
    assert.ok(region.annual.at(-1).residualPopulation > 0);
  }
  assert.match(result.migrationTreatment, /combined migration and statistical-revision residual/);
});

test("the historical backtest uses the prior year's observed rates", () => {
  const snapshot = makeSnapshot({ from: 2000, to: 2008 });
  const result = runHistoricalDemographicBacktest(snapshot, { fromYear: 2000, toYear: 2008 });
  const firstProjectedYear = result.regions[0].annual[1];
  assert.equal(firstProjectedYear.year, 2001);
  assert.ok(Math.abs(firstProjectedYear.birthRatePerThousand - 10) < 1e-12);
  assert.ok(Math.abs(firstProjectedYear.deathRatePerThousand - 8) < 1e-12);
  assert.match(result.rateTiming, /year t-1/);
});

test("backtest rejects short ranges, out-of-snapshot ranges and insufficient annual coverage", () => {
  const snapshot = makeSnapshot();
  assert.throws(
    () => runHistoricalDemographicBacktest(snapshot, { fromYear: 2000, toYear: 2004 }),
    /at least 5 years/
  );
  assert.throws(
    () => runHistoricalDemographicBacktest(snapshot, { fromYear: 1999, toYear: 2008 }),
    /outside the WDI snapshot/
  );
  const incomplete = makeSnapshot({ missingRateYear: 2003 });
  assert.throws(
    () => runHistoricalDemographicBacktest(incomplete, { fromYear: 2000, toYear: 2008 }),
    /crude birth-rate coverage in 2003/
  );
});
