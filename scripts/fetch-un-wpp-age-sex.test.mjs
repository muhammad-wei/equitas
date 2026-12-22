import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { importWppAgeSexCsv, parseCsvLine, extractZipEntry, applyTogoInterimUpdate, WPP_UPDATE_FILE } from "./fetch-un-wpp-age-sex.mjs";

const AGE_STARTS = [...Array.from({ length: 20 }, (_, i) => i * 5), 100];

function csvRows({ duplicate = false, missingLast = false, minimalHeader = false } = {}) {
  const header = minimalHeader
    ? "ISO3_code,Time,Location,AgeGrp,AgeGrpStart,AgeGrpSpan,PopMale,PopFemale,PopTotal"
    : "ISO3_code,LocTypeName,Variant,Time,Location,AgeGrpStart,PopMale,PopFemale,PopTotal";
  const rows = [];
  for (const age of AGE_STARTS) {
    if (missingLast && age === 100) continue;
    const male = 10 + age;
    const female = 11 + age;
    rows.push(minimalHeader
      ? ["TGO",2023,'"Test, Country"',age===100?"100+":age+"-"+(age+4),age,age===100?0:5,male,female,male+female].join(",")
      : ["TGO","Country/Area","Medium",2023,'"Test, Country"',age,male,female,male+female].join(","));
  }
  if (duplicate) rows.push(rows[0]);
  return [header,...rows].join("\n") + "\n";
}

function makeZip(filename, payload) {
  const name = Buffer.from(filename);
  const compressed = deflateRawSync(payload);
  const local = Buffer.alloc(30 + name.length + compressed.length);
  local.writeUInt32LE(0x04034b50,0);
  local.writeUInt16LE(20,4);
  local.writeUInt16LE(8,8);
  local.writeUInt32LE(compressed.length,18);
  local.writeUInt32LE(payload.length,22);
  local.writeUInt16LE(name.length,26);
  name.copy(local,30);
  compressed.copy(local,30+name.length);

  const central = Buffer.alloc(46 + name.length);
  central.writeUInt32LE(0x02014b50,0);
  central.writeUInt16LE(20,4);
  central.writeUInt16LE(20,6);
  central.writeUInt16LE(8,10);
  central.writeUInt32LE(compressed.length,20);
  central.writeUInt32LE(payload.length,24);
  central.writeUInt16LE(name.length,28);
  central.writeUInt32LE(0,42);
  name.copy(central,46);

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0);
  end.writeUInt16LE(1,8);
  end.writeUInt16LE(1,10);
  end.writeUInt32LE(central.length,12);
  end.writeUInt32LE(local.length,16);
  return Buffer.concat([local,central,end]);
}

test("CSV line parser handles quoted commas and escaped quotes", () => {
  assert.deepEqual(parseCsvLine('"TGO","Country, area","He said ""yes"""'), ["TGO","Country, area",'He said "yes"']);
});

test("WPP importer reads all five-year age groups and converts thousands to persons", async () => {
  const imported = await importWppAgeSexCsv(Buffer.from(csvRows()), 2023, { minCountries: 1 });
  assert.equal(imported.countries.length, 1);
  assert.equal(imported.countries[0].iso3, "TGO");
  assert.equal(imported.countries[0].name, "Test, Country");
  assert.equal(imported.observations.length, 21);
  assert.equal(imported.observations[0].male, 10_000);
  assert.equal(imported.observations[0].female, 11_000);
  assert.equal(imported.observations.at(-1).ageGroupStart, 100);
});


test("WPP importer accepts the actual variant-specific CSV schema without Variant columns", async () => {
  const imported = await importWppAgeSexCsv(Buffer.from(csvRows({ minimalHeader: true })), 2023, { minCountries: 1 });
  assert.equal(imported.countries.length, 1);
  assert.equal(imported.observations.length, 21);
  assert.equal(imported.observations[0].ageGroupStart, 0);
  assert.equal(imported.observations[0].total, 21_000);
});

test("WPP importer rejects incomplete and duplicate age schedules", async () => {
  await assert.rejects(
    () => importWppAgeSexCsv(Buffer.from(csvRows({ missingLast: true })), 2023, { minCountries: 1 }),
    /age schedules/
  );
  await assert.rejects(
    () => importWppAgeSexCsv(Buffer.from(csvRows({ duplicate: true })), 2023, { minCountries: 1 }),
    /Duplicate WPP country/
  );
});


test("UN interim correction replaces Togo only and preserves other countries", () => {
  const base = {
    countries: [{ iso3: "TGO", name: "Togo" }, { iso3: "USA", name: "United States" }],
    observations: AGE_STARTS.flatMap(ageGroupStart => [
      { iso3: "TGO", year: 2023, ageGroupStart, male: 10, female: 10, total: 20 },
      { iso3: "USA", year: 2023, ageGroupStart, male: 100, female: 100, total: 200 }
    ])
  };
  const update = {
    countries: [{ iso3: "TGO", name: "Togo" }],
    observations: AGE_STARTS.map(ageGroupStart => ({
      iso3: "TGO", year: 2023, ageGroupStart, male: 40, female: 50, total: 90
    }))
  };
  const merged = applyTogoInterimUpdate(base, update);
  assert.equal(merged.rowsReplaced, 21);
  assert.equal(merged.countries.length, 2);
  assert.equal(merged.observations.length, 42);
  assert.equal(merged.observations.find(row => row.iso3 === "TGO" && row.ageGroupStart === 0).total, 90);
  assert.equal(merged.observations.find(row => row.iso3 === "USA" && row.ageGroupStart === 0).total, 200);
  assert.throws(() => applyTogoInterimUpdate(base, {
    countries: [{ iso3: "TGO", name: "Togo" }, { iso3: "GHA", name: "Ghana" }],
    observations: update.observations
  }), /only Togo/);
});

test("ZIP reader extracts the correction CSV by its central-directory path", () => {
  const body = Buffer.from("header\nTGO,2023\n");
  const zip = makeZip("updates/" + WPP_UPDATE_FILE, body);
  assert.equal(extractZipEntry(zip,WPP_UPDATE_FILE).toString("utf8"),body.toString("utf8"));
});
