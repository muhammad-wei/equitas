import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ILOSTAT_SCHEMA_VERSION,
  parseIsicRev4Industry,
  parseIsco08Occupation,
  normalizeIlostatLaborRow,
  buildIlostatLaborSnapshot,
  validateIlostatLaborSnapshot,
  parseIlostatCsvStream
} from "./labor-calibration.js";

test("ISIC Rev.4 two-digit divisions map explicitly into Equitas productive sectors", () => {
  const cases = [
    ["EC2_ISIC4_01", "A", "primary"],
    ["EC2_ISIC4_08", "B", "primary"],
    ["EC2_ISIC4_10", "C", "manufacturing"],
    ["EC2_ISIC4_43", "F", "manufacturing"],
    ["EC2_ISIC4_35", "D", "energy"],
    ["EC2_ISIC4_38", "E", "energy"],
    ["EC2_ISIC4_62", "J", "market"],
    ["ECO_ISIC4_N", "N", "market"],
    ["ECO_ISIC4_P", "P", "public"]
  ];
  for (const [code, section, sectorId] of cases) {
    const value = parseIsicRev4Industry(code);
    assert.equal(value.section, section, code);
    assert.equal(value.sectorId, sectorId, code);
  }
  assert.equal(parseIsicRev4Industry("EC2_ISIC3_10"), null);
  assert.equal(parseIsicRev4Industry("EC2_ISIC4_TOTAL"), null);
});

test("only ISCO-08 one-digit major groups and the classification total are selected", () => {
  assert.equal(parseIsco08Occupation("OCU_ISCO08_1").majorGroup, 1);
  assert.equal(parseIsco08Occupation("OCU_ISCO08_9").majorGroup, 9);
  assert.equal(parseIsco08Occupation("OCU_ISCO08_TOTAL").isTotal, true);
  assert.equal(parseIsco08Occupation("OCU_ISCO88_1"), null);
  assert.equal(parseIsco08Occupation("OCU_ISCO08_11"), null);
  assert.equal(parseIsco08Occupation("OCU_ISCO08_X"), null);
});

test("normalization preserves source, status, notes and thousands-of-persons units", () => {
  const diagnostics = {};
  const row = normalizeIlostatLaborRow({
    ref_area: "USA",
    "ref_area.label": "United States",
    source: "US:1",
    "source.label": "Labour force survey",
    indicator: "EMP_TEMP_SEX_OCU_EC2_NB",
    sex: "SEX_T",
    classif1: "OCU_ISCO08_2",
    "classif1.label": "Professionals",
    classif2: "EC2_ISIC4_62",
    "classif2.label": "Computer programming and consultancy",
    time: "2024",
    obs_value: "1234.5",
    obs_status: "E",
    note_classif: "C1",
    note_source: "S1"
  }, diagnostics);
  assert.equal(row.iso3, "USA");
  assert.equal(row.sectorId, "market");
  assert.equal(row.iscoMajorGroup, 2);
  assert.equal(row.valueThousands, 1234.5);
  assert.equal(row.observationStatus, "E");
  assert.equal(row.noteClassification, "C1");
  assert.equal(row.noteSource, "S1");
  assert.equal(diagnostics.selectedRows, 1);
});

test("normalization excludes non-total sex, unsupported classification vintages and regional aggregates", () => {
  const diagnostics = {};
  const base = {
    ref_area: "USA", time: "2024", sex: "SEX_T", classif1: "OCU_ISCO08_1",
    classif2: "EC2_ISIC4_10", obs_value: "10"
  };
  assert.equal(normalizeIlostatLaborRow({ ...base, sex: "SEX_F" }, diagnostics), null);
  assert.equal(normalizeIlostatLaborRow({ ...base, classif1: "OCU_ISCO88_1" }, diagnostics), null);
  assert.equal(normalizeIlostatLaborRow({ ...base, classif2: "EC2_ISIC3_10" }, diagnostics), null);
  assert.equal(normalizeIlostatLaborRow({ ...base, ref_area: "X01" }, diagnostics), null);
  assert.equal(diagnostics.nonTotalSexRows, 1);
  assert.equal(diagnostics.unsupportedOccupationRows, 1);
  assert.equal(diagnostics.unsupportedIndustryRows, 1);
  assert.equal(diagnostics.nonCountryAreas, 1);
});

test("sector-occupation aggregation retains coverage and normalized ISCO major-group shares", () => {
  const diagnostics = {};
  const base = {
    ref_area: "CHN", "ref_area.label": "China", source: "CN:S1",
    indicator: "EMP_TEMP_SEX_OCU_EC2_NB", sex: "SEX_T", time: "2023"
  };
  const rawRows = [
    { ...base, classif1: "OCU_ISCO08_TOTAL", classif2: "EC2_ISIC4_10", obs_value: "1000" },
    { ...base, classif1: "OCU_ISCO08_7", classif2: "EC2_ISIC4_10", obs_value: "300" },
    { ...base, classif1: "OCU_ISCO08_8", classif2: "EC2_ISIC4_10", obs_value: "500" },
    { ...base, classif1: "OCU_ISCO08_TOTAL", classif2: "EC2_ISIC4_11", obs_value: "500" },
    { ...base, classif1: "OCU_ISCO08_7", classif2: "EC2_ISIC4_11", obs_value: "200" },
    { ...base, classif1: "OCU_ISCO08_TOTAL", classif2: "EC2_ISIC4_35", obs_value: "600" },
    { ...base, classif1: "OCU_ISCO08_3", classif2: "EC2_ISIC4_35", obs_value: "300" }
  ];
  const observations = rawRows.map(row => normalizeIlostatLaborRow(row, diagnostics)).filter(Boolean);
  const snapshot = buildIlostatLaborSnapshot({
    observations, diagnostics, yearRange: { from: 2023, to: 2023 },
    requestedCountries: ["CHN"], fetchedAt: "2026-12-24T00:00:00.000Z"
  });
  const manufacturing = snapshot.sectorOccupationDistributions.find(row => row.sectorId === "manufacturing");
  const energy = snapshot.sectorOccupationDistributions.find(row => row.sectorId === "energy");
  assert.equal(manufacturing.sectorEmploymentThousands, 1500);
  assert.equal(manufacturing.classifiedOccupationThousands, 1000);
  assert.ok(Math.abs(manufacturing.occupationCoverageRatio - 2 / 3) < 1e-12);
  assert.ok(Math.abs(manufacturing.occupationShares.reduce((total, row) => total + row.shareOfClassifiedOccupation, 0) - 1) < 1e-12);
  assert.equal(manufacturing.occupationShares.find(row => row.majorGroup === 7).employmentThousands, 500);
  assert.equal(energy.sectorEmploymentThousands, 600);
  assert.equal(snapshot.sectorTotalsByCountryYear[0].mappedSectorTotalThousands, 2100);
  assert.equal(snapshot.sectorTotalsByCountryYear[0].sectorsWithDenominators, 2);
  assert.equal(snapshot.metadata.units, "thousands of employed persons");
  assert.equal(snapshot.schemaVersion, ILOSTAT_SCHEMA_VERSION);
  assert.doesNotThrow(() => validateIlostatLaborSnapshot(snapshot));
});

test("snapshot validation rejects duplicated observations", () => {
  const diagnostics = {};
  const raw = {
    ref_area: "USA", source: "US:S1", indicator: "EMP_TEMP_SEX_OCU_EC2_NB",
    sex: "SEX_T", time: "2022", classif1: "OCU_ISCO08_1",
    classif2: "EC2_ISIC4_01", obs_value: "100"
  };
  const observation = normalizeIlostatLaborRow(raw, diagnostics);
  const snapshot = buildIlostatLaborSnapshot({
    observations: [observation, { ...observation }],
    diagnostics,
    yearRange: { from: 2022, to: 2022 }
  });
  assert.throws(() => validateIlostatLaborSnapshot(snapshot), /Duplicate/);
});

test("streaming CSV parser handles quoted commas, escaped quotes, CRLF and quoted newlines", async () => {
  const csv = ["ref_area,source.label,note_source", 'USA,"LFS, household survey","line one\nline ""two"""', "CHN,Census,ok"].join("\r\n");
  async function* chunks() {
    for (let index = 0; index < csv.length; index += 7) yield Buffer.from(csv.slice(index, index + 7));
  }
  const rows = [];
  for await (const row of parseIlostatCsvStream(Readable.from(chunks()))) rows.push(row);
  assert.deepEqual(rows, [
    ["ref_area", "source.label", "note_source"],
    ["USA", "LFS, household survey", 'line one\nline "two"'],
    ["CHN", "Census", "ok"]
  ]);
});


test("ILOSTAT importer CLI validates year ranges and country filters", async () => {
  const { parseArgs, buildSourceUrl } = await import("../scripts/fetch-ilostat-occupational-data.mjs");
  const args = parseArgs(["--from=2018", "--to=2024", "--countries=usa,chn"], 2026);
  assert.deepEqual(args.countries, ["USA", "CHN"]);
  const url = new URL(buildSourceUrl(args));
  assert.equal(url.searchParams.get("id"), "EMP_TEMP_SEX_OCU_EC2_NB_A");
  assert.equal(url.searchParams.get("sex"), "SEX_T");
  assert.equal(url.searchParams.get("timefrom"), "2018");
  assert.equal(url.searchParams.get("timeto"), "2024");
  assert.equal(url.searchParams.get("ref_area"), "USA CHN");
  assert.throws(() => parseArgs(["--countries=USA,not-a-code"], 2026), /ISO3/);
  assert.throws(() => parseArgs(["--from=2027"], 2026), /year range/);
});


test("ILOSTAT importer reads a local CSV, filters years and normalizes its data columns", async () => {
  const { parseArgs, importIlostatFile } = await import("../scripts/fetch-ilostat-occupational-data.mjs");
  const directory = await mkdtemp(join(tmpdir(), "equitas-ilostat-"));
  const input = join(directory, "fixture.csv");
  try {
    const header = [
      "ref_area", "ref_area.label", "source", "source.label", "indicator",
      "sex", "classif1", "classif1.label", "classif2", "classif2.label",
      "time", "obs_value", "obs_status", "note_classif", "note_source"
    ].join(",");
    const rows = [
      header,
      'USA,United States,US:LFS,National labour force survey,EMP_TEMP_SEX_OCU_EC2_NB,SEX_T,OCU_ISCO08_TOTAL,Total,EC2_ISIC4_10,Manufacturing,2023,1000,,C1,S1',
      'USA,United States,US:LFS,National labour force survey,EMP_TEMP_SEX_OCU_EC2_NB,SEX_T,OCU_ISCO08_7,Craft workers,EC2_ISIC4_10,Manufacturing,2023,420,E,C1,S1',
      'USA,United States,US:LFS,National labour force survey,EMP_TEMP_SEX_OCU_EC2_NB,SEX_F,OCU_ISCO08_TOTAL,Total,EC2_ISIC4_10,Manufacturing,2023,500,,C1,S1',
      'USA,United States,US:LFS,National labour force survey,EMP_TEMP_SEX_OCU_EC2_NB,SEX_T,OCU_ISCO08_7,Craft workers,EC2_ISIC4_10,Manufacturing,2022,400,,C1,S1'
    ];
    await writeFile(input, rows.join("\r\n") + "\r\n", "utf8");
    const imported = await importIlostatFile(input, parseArgs(["--from=2023", "--to=2023"], 2026));
    assert.equal(imported.observations.length, 2);
    assert.equal(imported.observations[0].occupationTotal, true);
    assert.equal(imported.observations[1].iscoMajorGroup, 7);
    assert.equal(imported.observations[1].valueThousands, 420);
    assert.equal(imported.diagnostics.nonTotalSexRows, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
