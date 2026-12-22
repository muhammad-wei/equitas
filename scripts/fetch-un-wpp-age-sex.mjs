#!/usr/bin/env node
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createGunzip, inflateRawSync } from "node:zlib";
import { Readable } from "node:stream";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

export const WPP_SOURCE_URL = "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_PopulationByAge5GroupSex_Medium.csv.gz";
export const WPP_UPDATE_ZIP_URL = "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/WPP2024_CSV_files_update.zip";
export const WPP_UPDATE_FILE = "WPP2024_PopulationByAge5GroupSex_Medium_Update.csv";
export const DEFAULT_YEAR = 2023;
export const AGE_GROUP_STARTS = Object.freeze([...Array.from({ length: 20 }, (_, i) => i * 5), 100]);

function parseArgs(argv) {
  const args = {
    year: DEFAULT_YEAR,
    input: "data/raw/WPP2024_PopulationByAge5GroupSex_Medium.csv.gz",
    updateZip: "data/raw/WPP2024_CSV_files_update.zip",
    output: null,
    download: true,
    applyUpdate: true,
    help: false
  };
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--no-download") args.download = false;
    else if (arg === "--no-update") args.applyUpdate = false;
    else if (arg.startsWith("--update-zip=")) args.updateZip = arg.slice(13);
    else if (arg.startsWith("--year=")) args.year = Number(arg.slice(7));
    else if (arg.startsWith("--input=")) args.input = arg.slice(8);
    else if (arg.startsWith("--output=")) args.output = arg.slice(9);
    else throw new Error("Unknown argument: " + arg);
  }
  if (!Number.isInteger(args.year) || args.year < 1950 || args.year > 2100) {
    throw new Error("Use an integer WPP year from 1950 through 2100.");
  }
  if (!args.output) args.output = "data/raw/un-wpp-age-sex-" + args.year + ".json";
  return args;
}

export function parseCsvLine(line) {
  const fields = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      fields.push(value);
      value = "";
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error("Malformed CSV row: unterminated quoted field.");
  fields.push(value);
  return fields;
}

function numericField(row, header, name, { nullable = false } = {}) {
  const index = header.get(name);
  if (index === undefined) {
    if (nullable) return null;
    throw new Error("WPP CSV is missing required column: " + name);
  }
  const raw = row[index]?.trim() ?? "";
  if (raw === "" && nullable) return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error("Invalid numeric value in WPP column " + name + ": " + raw);
  return value;
}

async function downloadSource(url, path, minBytes = 1_000_000) {
  await mkdir(dirname(path), { recursive: true });
  const response = await fetch(url, {
    headers: { "User-Agent": "Equitas demographic data importer" },
    signal: AbortSignal.timeout(180000)
  });
  if (!response.ok) throw new Error("UN WPP download failed with HTTP " + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length < minBytes) throw new Error("UN WPP download is unexpectedly small; refusing to cache it.");
  await writeFile(path, bytes);
  return bytes.length;
}

export async function importWppAgeSexCsv(inputSource, year, { minCountries = 150 } = {}) {
  const isBuffer = Buffer.isBuffer(inputSource);
  const source = isBuffer ? Readable.from([inputSource]) : createReadStream(inputSource);
  const input = !isBuffer && inputSource.toLowerCase().endsWith(".gz")
    ? source.pipe(createGunzip())
    : source;
  const lines = createInterface({ input, crlfDelay: Infinity });
  let header = null;
  let headerMap = null;
  let sourceRows = 0;
  const countries = new Map();
  const observations = [];
  const seen = new Set();

  for await (let line of lines) {
    sourceRows++;
    if (sourceRows === 1) line = line.replace(/^\uFEFF/, "");
    if (!header) {
      header = parseCsvLine(line);
      headerMap = new Map(header.map((name, index) => [name.trim(), index]));
      for (const name of ["ISO3_code", "Time", "AgeGrpStart", "PopMale", "PopFemale", "Location"]) {
        if (!headerMap.has(name)) throw new Error("WPP CSV is missing required column: " + name);
      }
      // The exact UN Medium-variant file is already variant-specific. Some
      // published copies include a Variant column; the official bulk CSV may not.
      // When present, it must agree with the requested Medium series.
      continue;
    }
    if (!line) continue;
    const row = parseCsvLine(line);
    if (row.length !== header.length) {
      throw new Error("Malformed WPP CSV row " + sourceRows + ": expected " + header.length + " columns, got " + row.length + ".");
    }
    if (headerMap.has("Variant") && row[headerMap.get("Variant")]?.trim() !== "Medium") continue;
    if (numericField(row, headerMap, "Time") !== year) continue;
    if (headerMap.has("LocTypeName") && row[headerMap.get("LocTypeName")]?.trim() !== "Country/Area") continue;

    const iso3 = row[headerMap.get("ISO3_code")]?.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(iso3 || "")) continue;
    const ageGroupStart = numericField(row, headerMap, "AgeGrpStart");
    if (!AGE_GROUP_STARTS.includes(ageGroupStart)) continue;
    const maleThousands = numericField(row, headerMap, "PopMale");
    const femaleThousands = numericField(row, headerMap, "PopFemale");
    const totalThousands = headerMap.has("PopTotal")
      ? numericField(row, headerMap, "PopTotal", { nullable: true })
      : null;
    if (maleThousands < 0 || femaleThousands < 0) {
      throw new Error("Negative WPP population for " + iso3 + " age group " + ageGroupStart + ".");
    }
    const totalFromSex = maleThousands + femaleThousands;
    if (totalThousands !== null &&
        Math.abs(totalThousands - totalFromSex) > Math.max(0.01, totalThousands * 0.0001)) {
      throw new Error("WPP male/female totals do not reconcile for " + iso3 + " age group " + ageGroupStart + ".");
    }
    const key = iso3 + "|" + year + "|" + ageGroupStart;
    if (seen.has(key)) throw new Error("Duplicate WPP country/year/age-group row: " + key);
    seen.add(key);
    countries.set(iso3, { iso3, name: row[headerMap.get("Location")]?.trim() || iso3 });
    observations.push({
      iso3,
      year,
      ageGroupStart,
      ageGroupSpan: ageGroupStart === 100 ? 0 : 5,
      male: maleThousands * 1000,
      female: femaleThousands * 1000,
      total: totalFromSex * 1000
    });
  }

  if (!header) throw new Error("WPP CSV is empty.");
  const byCountry = new Map();
  for (const item of observations) {
    if (!byCountry.has(item.iso3)) byCountry.set(item.iso3, new Set());
    byCountry.get(item.iso3).add(item.ageGroupStart);
  }
  const incomplete = [...byCountry]
    .filter(([, ages]) => AGE_GROUP_STARTS.some(age => !ages.has(age)))
    .map(([iso3]) => iso3);
  if (incomplete.length) {
    throw new Error("Incomplete five-year age schedules for " + incomplete.length +
      " countries (first: " + incomplete.slice(0, 8).join(", ") + ").");
  }
  if (countries.size < minCountries || observations.length < minCountries * AGE_GROUP_STARTS.length) {
    throw new Error("Only " + countries.size + " WPP country/area schedules were found for " +
      year + "; minimum required is " + minCountries + ".");
  }
  observations.sort((a, b) => a.iso3.localeCompare(b.iso3) || a.ageGroupStart - b.ageGroupStart);
  return {
    countries: [...countries.values()].sort((a, b) => a.iso3.localeCompare(b.iso3)),
    observations,
    diagnostics: { sourceRows, selectedRows: observations.length, countryCount: countries.size }
  };
}

export function applyTogoInterimUpdate(base, update) {
  const updateCodes = new Set(update.countries.map(country => country.iso3));
  if (updateCodes.size !== 1 || !updateCodes.has("TGO")) {
    throw new Error("Expected the UN interim age-sex update to contain only Togo; found " + [...updateCodes].join(", ") + ".");
  }
  if (!base.countries.some(country => country.iso3 === "TGO")) {
    throw new Error("Base WPP snapshot has no TGO country record to replace.");
  }
  const replacementRows = update.observations.filter(row => row.iso3 === "TGO");
  const replacementAgeGroups = new Set(replacementRows.map(row => Number(row.ageGroupStart)));
  if (replacementRows.length !== AGE_GROUP_STARTS.length ||
      AGE_GROUP_STARTS.some(age => !replacementAgeGroups.has(age))) {
    throw new Error("The WPP interim update does not contain one complete Togo age schedule for the requested year.");
  }
  const observations = base.observations
    .filter(row => row.iso3 !== "TGO")
    .concat(replacementRows)
    .sort((a, b) => a.iso3.localeCompare(b.iso3) || a.ageGroupStart - b.ageGroupStart);
  const countries = base.countries
    .filter(country => country.iso3 !== "TGO")
    .concat(update.countries)
    .sort((a, b) => a.iso3.localeCompare(b.iso3));
  return {
    countries,
    observations,
    rowsReplaced: replacementRows.length
  };
}

export function extractZipEntry(zipBytes, filename) {
  let endOffset = -1;
  const minOffset = Math.max(0, zipBytes.length - 22 - 65_535);
  for (let offset = zipBytes.length - 22; offset >= minOffset; offset--) {
    if (zipBytes.readUInt32LE(offset) === 0x06054b50) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset < 0) throw new Error("The WPP update archive has no ZIP end-of-central-directory record.");
  const entries = zipBytes.readUInt16LE(endOffset + 10);
  const centralSize = zipBytes.readUInt32LE(endOffset + 12);
  let cursor = zipBytes.readUInt32LE(endOffset + 16);
  const centralEnd = cursor + centralSize;

  for (let entry = 0; entry < entries && cursor < centralEnd; entry++) {
    if (zipBytes.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error("Malformed WPP update ZIP central directory.");
    }
    const method = zipBytes.readUInt16LE(cursor + 10);
    const compressedSize = zipBytes.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBytes.readUInt32LE(cursor + 24);
    const nameLength = zipBytes.readUInt16LE(cursor + 28);
    const extraLength = zipBytes.readUInt16LE(cursor + 30);
    const commentLength = zipBytes.readUInt16LE(cursor + 32);
    const localOffset = zipBytes.readUInt32LE(cursor + 42);
    const entryName = zipBytes.subarray(cursor + 46, cursor + 46 + nameLength).toString("utf8");
    cursor += 46 + nameLength + extraLength + commentLength;

    if (entryName !== filename && !entryName.endsWith("/" + filename)) continue;
    if (zipBytes.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error("Invalid local ZIP header for " + entryName + ".");
    }
    const localNameLength = zipBytes.readUInt16LE(localOffset + 26);
    const localExtraLength = zipBytes.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = zipBytes.subarray(dataStart, dataStart + compressedSize);
    const extracted = method === 0
      ? Buffer.from(compressed)
      : method === 8
        ? inflateRawSync(compressed)
        : null;
    if (!extracted) throw new Error("Unsupported ZIP compression method " + method + " for " + entryName + ".");
    if (uncompressedSize && extracted.length !== uncompressedSize) {
      throw new Error("Extracted WPP update CSV has an unexpected length.");
    }
    return extracted;
  }
  throw new Error("The WPP update archive does not contain " + filename + ".");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(
      "Equitas UN WPP age-sex importer\n" +
      "Usage: npm run data:fetch:wpp -- [--year=2023] [--input=data/raw/WPP2024_PopulationByAge5GroupSex_Medium.csv.gz] [--output=data/raw/wpp-2023.json]\n" +
      "Downloads official WPP 2024 Medium age-sex data and applies the January 2026 Togo correction by default.\n" +
      "2023 is the latest historical estimate year in this WPP 2024 series; 2024 onward are projections.\n" +
      "Use --no-update only for a documented base-release reproduction.\n"
    );
    return;
  }
  const input = resolve(process.cwd(), args.input);
  try {
    await access(input);
  } catch {
    if (!args.download) throw new Error("WPP source file not found: " + input + " (omit --no-download to download it).");
    process.stdout.write("Downloading official UN WPP 2024 medium age-sex data...\n");
    const bytes = await downloadSource(WPP_SOURCE_URL, input);
    process.stdout.write("Cached " + bytes.toLocaleString() + " compressed bytes at " + input + "\n");
  }

  process.stdout.write("Reading WPP five-year age groups for " + args.year + "...\n");
  const imported = await importWppAgeSexCsv(input, args.year);
  let interimUpdate = { applied: false };
  if (args.applyUpdate) {
    const updateZip = resolve(process.cwd(), args.updateZip);
    try {
      await access(updateZip);
    } catch {
      if (!args.download) throw new Error("UN WPP interim-update ZIP not found: " + updateZip + ".");
      process.stdout.write("Downloading official January 2026 WPP interim correction...\n");
      const bytes = await downloadSource(WPP_UPDATE_ZIP_URL, updateZip, 1000);
      process.stdout.write("Cached " + bytes.toLocaleString() + " update bytes at " + updateZip + "\n");
    }
    const zipBytes = await readFile(updateZip);
    const updateCsv = extractZipEntry(zipBytes, WPP_UPDATE_FILE);
    const update = await importWppAgeSexCsv(updateCsv, args.year, { minCountries: 1 });
    const merged = applyTogoInterimUpdate(imported, update);
    imported.countries = merged.countries;
    imported.observations = merged.observations;
    interimUpdate = {
      applied: true,
      date: "2026-01-19",
      locations: ["TGO"],
      rowsReplaced: merged.rowsReplaced,
      sourceRowsScanned: update.diagnostics.sourceRows,
      sourceUrl: WPP_UPDATE_ZIP_URL,
      description: "Replaces Togo's WPP 2024 medium age-sex rows; other countries and aggregate rows are unchanged."
    };
  }

  const snapshot = {
    schemaVersion: "equitas-wpp-age-sex-v1",
    metadata: {
      datasetId: "un-wpp-2024-medium-age-sex-" + args.year,
      source: "United Nations, World Population Prospects 2024 Revision",
      sourceUrl: WPP_SOURCE_URL,
      revision: 2024,
      variant: "Medium",
      year: args.year,
      referenceDate: "1 July",
      observationStatus: args.year <= 2023 ? "historical estimate" : "medium-variant projection",
      units: "persons (official source values in thousands, multiplied by 1,000)",
      ageGrouping: "Five-year groups 0-4 through 95-99, plus 100+",
      fetchedAt: new Date().toISOString(),
      countryCount: imported.countries.length,
      observationCount: imported.observations.length,
      rawSourceRowsScanned: imported.diagnostics.sourceRows,
      importedRows: imported.observations.length,
      transformation: "PopMale and PopFemale in thousands converted to persons; total is the sum of the two sex-specific values.",
      interimUpdate
    },
    countries: imported.countries,
    observations: imported.observations
  };
  snapshot.metadata.snapshotSha256 = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
  const output = resolve(process.cwd(), args.output);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(snapshot) + "\n", "utf8");
  process.stdout.write("Saved " + snapshot.observations.length + " age-sex observations for " +
    snapshot.countries.length + " countries to " + output + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write("WPP import failed: " + (error?.stack || error) + "\n");
    process.exitCode = 1;
  });
}
