import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  buildCalibratedRegionSeeds, buildIncomeGroupMap, validateWdiSnapshot,
  verifyWdiSnapshotChecksum, WDI_INDICATORS,
  validateWppAgeSexSnapshot, verifyWppAgeSexSnapshotChecksum
} from "./calibration.js";

const COUNTRY_FIXTURE = [
  { iso3: "USA", iso2: "US", name: "United States", incomeLevel: { id: "HIC", name: "High income" } },
  { iso3: "DEU", iso2: "DE", name: "Germany", incomeLevel: { id: "HIC", name: "High income" } },
  { iso3: "CHN", iso2: "CN", name: "China", incomeLevel: { id: "UMC", name: "Upper middle income" } },
  { iso3: "MEX", iso2: "MX", name: "Mexico", incomeLevel: { id: "UMC", name: "Upper middle income" } },
  { iso3: "IND", iso2: "IN", name: "India", incomeLevel: { id: "LMC", name: "Lower middle income" } },
  { iso3: "NGA", iso2: "NG", name: "Nigeria", incomeLevel: { id: "LIC", name: "Low income" } }
];

function fixture() {
  const observations = [];
  const values = {
    USA: { population: 340e6, children: 18, working: 64, older: 18, birth: 11, death: 10, gdp: 65000, migration: 1e6, labor: 63, energy: 7000, co2: 14 },
    DEU: { population: 84e6, children: 14, working: 63, older: 23, birth: 9, death: 12, gdp: 52000, migration: 200000, labor: 61, energy: 3900, co2: 8 },
    CHN: { population: 1410e6, children: 17, working: 69, older: 14, birth: 7, death: 8, gdp: 13000, migration: -100000, labor: 67, energy: 2400, co2: 8 },
    MEX: { population: 130e6, children: 25, working: 66, older: 9, birth: 17, death: 6, gdp: 12500, migration: -50000, labor: 60, energy: 1900, co2: 4 },
    IND: { population: 1450e6, children: 26, working: 67, older: 7, birth: 18, death: 7, gdp: 2700, migration: -300000, labor: 54, energy: 650, co2: 2 },
    NGA: { population: 230e6, children: 42, working: 55, older: 3, birth: 36, death: 12, gdp: 1100, migration: -10000, labor: 58, energy: 800, co2: 0.7 }
  };
  const codes = {
    population: WDI_INDICATORS.population,
    children: WDI_INDICATORS.childrenShare,
    working: WDI_INDICATORS.workingAgeShare,
    older: WDI_INDICATORS.olderShare,
    birth: WDI_INDICATORS.birthsPerThousand,
    death: WDI_INDICATORS.deathsPerThousand,
    gdp: WDI_INDICATORS.gdpPerCapita,
    migration: WDI_INDICATORS.migration,
    labor: WDI_INDICATORS.laborParticipation,
    energy: WDI_INDICATORS.energyPerCapita,
    co2: WDI_INDICATORS.co2PerCapita
  };
  for (const [iso3, row] of Object.entries(values)) {
    for (const [key, indicator] of Object.entries(codes)) {
      observations.push({ iso3, year: 2024, indicator, value: row[key] });
    }
  }
  return {
    schemaVersion: "equitas-wdi-snapshot-v1",
    metadata: {
      datasetId: "fixture-2024",
      source: "World Bank WDI test fixture",
      fetchedAt: "2026-12-22T00:00:00.000Z",
      snapshotSha256: "a".repeat(64),
      yearRange: { from: 2024, to: 2024 },
      countryClassificationVintage: "fixture"
    },
    indicators: Object.values(WDI_INDICATORS).map(code => ({ code, label: code, unit: "fixture" })),
    countries: COUNTRY_FIXTURE,
    observations
  };
}


const WPP_AGE_STARTS = [...Array.from({ length: 20 }, (_, i) => i * 5), 100];

function wppFixture(countrySubset = COUNTRY_FIXTURE, year = 2023) {
  const observations = [];
  for (const country of countrySubset) {
    for (const ageGroupStart of WPP_AGE_STARTS) {
      const share = ageGroupStart < 15 ? 0.20 / 3 : ageGroupStart < 65 ? 0.60 / 10 : 0.20 / 8;
      const total = 1_000_000 * share;
      const male = total * 0.49;
      observations.push({
        iso3: country.iso3,
        year,
        ageGroupStart,
        ageGroupSpan: ageGroupStart === 100 ? 0 : 5,
        male,
        female: total - male,
        total
      });
    }
  }
  return {
    schemaVersion: "equitas-wpp-age-sex-v1",
    metadata: {
      datasetId: "wpp-fixture-" + year,
      source: "UN WPP 2024 test fixture",
      fetchedAt: "2026-12-22T00:00:00.000Z",
      revision: 2024,
      variant: "Medium",
      year,
      referenceDate: "1 July",
      observationStatus: year <= 2023 ? "historical estimate" : "medium-variant projection",
      interimUpdate: { applied: true, date: "2026-01-19", locations: ["TGO"] },
      snapshotSha256: "b".repeat(64)
    },
    countries: countrySubset.map(country => ({ iso3: country.iso3, name: country.name })),
    observations
  };
}

async function checksumForWpp(dataset) {
  const copy = JSON.parse(JSON.stringify(dataset));
  delete copy.metadata.snapshotSha256;
  const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(copy)));
  return Array.from(new Uint8Array(digest)).map(value => value.toString(16).padStart(2, "0")).join("");
}

async function checksumFor(dataset) {
  const copy = JSON.parse(JSON.stringify(dataset));
  delete copy.metadata.snapshotSha256;
  const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(copy)));
  return Array.from(new Uint8Array(digest)).map(value => value.toString(16).padStart(2, "0")).join("");
}

test("snapshot checksum verifies imported bytes and detects content changes", async () => {
  const data = fixture();
  data.metadata.snapshotSha256 = await checksumFor(data);
  assert.equal((await verifyWdiSnapshotChecksum(data)).valid, true);
  data.observations[0].value += 1;
  assert.equal((await verifyWdiSnapshotChecksum(data)).valid, false);
});

test("WDI snapshot schema validation and income-group mapping are explicit", () => {
  const data = fixture();
  assert.equal(validateWdiSnapshot(data).valid, true);
  const map = buildIncomeGroupMap(data);
  assert.equal(map.USA, "advanced");
  assert.equal(map.CHN, "industrializing");
  assert.equal(map.IND, "labor_abundant");
  assert.equal(map.NGA, "labor_abundant");
});

test("calibration aggregates population, age cohorts and source parameters by income group", () => {
  const data = fixture();
  const result = buildCalibratedRegionSeeds(data, { year: 2024, minCoverage: 0.95 });
  assert.equal(result.regionSeeds.length, 3);
  assert.equal(result.metadata.year, 2024);
  assert.equal(result.metadata.simulationStartYear, 2025);
  assert.equal(result.metadata.initializationLagYears, 1);
  assert.equal(result.metadata.snapshotSha256, "a".repeat(64));
  for (const seed of result.regionSeeds) {
    const ageTotal = seed.age.children + seed.age.working + seed.age.older;
    assert.ok(Math.abs(ageTotal - seed.population) < 1e-9);
    assert.ok(seed.birthRate > 0);
    assert.ok(seed.mortalityScale > 0);
    assert.ok(seed.productivity > 0);
    assert.equal(seed.calibration.year, 2024);
    assert.equal(seed.calibration.source, "World Bank WDI test fixture");
  }
  assert.ok(result.regionSeeds.find(seed => seed.id === "advanced").population > 0.4);
  assert.ok(result.regionSeeds.find(seed => seed.id === "labor_abundant").population > 1.5);
  const advanced = result.regionSeeds.find(seed => seed.id === "advanced");
  assert.equal(result.aggregates.advanced.netMigrationSourceValue, 1_200_000);
  assert.equal(advanced.migrationRate, 0.35, "five-year WDI estimate must not be applied as annual migration");
  assert.ok(advanced.calibration.migrationInputStatus.includes("five-year estimate"));
});

test("calibration rejects insufficient coverage instead of silently filling gaps", () => {
  const data = fixture();
  const missing = data.observations.filter(row =>
    !(row.iso3 === "USA" && row.indicator === WDI_INDICATORS.childrenShare)
  );
  data.observations = missing;
  assert.throws(
    () => buildCalibratedRegionSeeds(data, { year: 2024, minCoverage: 0.80 }),
    /covers .*minimum is/
  );
});

test("malformed snapshot checksums are rejected", () => {
  const data = fixture();
  data.metadata.snapshotSha256 = "not-a-sha256";
  assert.throws(() => validateWdiSnapshot(data), /Snapshot SHA-256 metadata is malformed/);
});

test("duplicate country-year-indicator records are rejected", () => {
  const data = fixture();
  data.observations.push({ ...data.observations[0] });
  assert.throws(() => validateWdiSnapshot(data), /Duplicate country\/year\/indicator/);
});

test("UN WPP age-sex snapshot checksum and complete age schedules are validated", async () => {
  const data = wppFixture();
  data.metadata.snapshotSha256 = await checksumForWpp(data);
  assert.equal(validateWppAgeSexSnapshot(data).valid, true);
  assert.equal((await verifyWppAgeSexSnapshotChecksum(data)).valid, true);
  data.observations[0].total += 2_000;
  assert.equal((await verifyWppAgeSexSnapshotChecksum(data)).valid, false);
  assert.throws(() => validateWppAgeSexSnapshot(data), /do not reconcile/);
});

test("UN WPP age-sex schedule refines the three cohorts while WDI supplies population and macro inputs", async () => {
  const wdi = fixture();
  wdi.observations = wdi.observations.filter(row => ![
    WDI_INDICATORS.childrenShare,
    WDI_INDICATORS.workingAgeShare,
    WDI_INDICATORS.olderShare
  ].includes(row.indicator));
  const wpp = wppFixture();
  wpp.metadata.snapshotSha256 = await checksumForWpp(wpp);
  const result = buildCalibratedRegionSeeds(wdi, { year: 2024, minCoverage: 0.95, wppSnapshot: wpp });
  assert.equal(result.metadata.wpp.datasetId, "wpp-fixture-2023");
  assert.equal(result.metadata.wpp.interimUpdate.applied, true);
  assert.equal(result.metadata.ageStructureYear, 2023);
  assert.equal(result.metadata.ageStructureLagFromWdiYears, 1);
  assert.equal(result.metadata.ageStructureLagToSimulationStartYears, 2);
  for (const seed of result.regionSeeds) {
    assert.ok(Math.abs(seed.age.children / seed.population - 0.20) < 1e-10);
    assert.ok(Math.abs(seed.age.working / seed.population - 0.60) < 1e-10);
    assert.ok(Math.abs(seed.age.older / seed.population - 0.20) < 1e-10);
    assert.equal(seed.calibration.ageStructureSource, "UN WPP 2024 test fixture");
    assert.equal(seed.calibration.wdiAgeShares, null, "WPP is authoritative when WDI age-share series are absent");
    assert.equal(seed.calibration.ageStructureYear, 2023);
    assert.equal(seed.calibration.wppCoveredCountries, seed.calibration.wppTotalCountries);
    assert.ok(Math.abs(seed.calibration.sexComposition.maleShare - 0.49) < 1e-10);
    assert.equal(seed.birthRate > 0, true, "birth rate remains sourced from WDI");
  }
});

test("UN WPP age-sex coverage below threshold blocks calibration and future projections are rejected", () => {
  const wdi = fixture();
  const onlyHighIncome = COUNTRY_FIXTURE.filter(country => country.incomeLevel.id === "HIC");
  const partial = wppFixture(onlyHighIncome);
  assert.throws(
    () => buildCalibratedRegionSeeds(wdi, { year: 2024, minCoverage: 0.80, wppSnapshot: partial }),
    /UN WPP age-sex data cover .*minimum is/
  );
  const future = wppFixture(COUNTRY_FIXTURE, 2025);
  assert.throws(
    () => buildCalibratedRegionSeeds(wdi, { year: 2024, minCoverage: 0.80, wppSnapshot: future }),
    /future age projections are not accepted/
  );
});

test("incomplete UN WPP country age schedules and duplicate groups are rejected", () => {
  const incomplete = wppFixture();
  incomplete.observations = incomplete.observations.filter(row =>
    !(row.iso3 === "USA" && row.ageGroupStart === 100)
  );
  assert.throws(() => validateWppAgeSexSnapshot(incomplete), /age schedule is incomplete/);
  const duplicate = wppFixture();
  duplicate.observations.push({ ...duplicate.observations[0] });
  assert.throws(() => validateWppAgeSexSnapshot(duplicate), /Duplicate WPP country\/year\/age-group/);
});
