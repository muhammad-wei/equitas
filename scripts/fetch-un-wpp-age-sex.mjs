#!/usr/bin/env node
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdir, writeFile } from "node:fs/promises";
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
  const args = { year: DEFAULT_YEAR, input: "data/raw/WPP2024_PopulationByAge5GroupSex_Medium.csv.gz", updateZip: "data/raw/WPP2024_CSV_files_update.zip", output: null, download: true, applyUpdate: true, help: false };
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
  if (!Number.isInteger(args.year) || args.year < 1950 || args.year > 2100) throw new Error("Use an integer WPP year from 1950 through 2100.");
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
      if (quoted && line[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) {
      fields.push(value);
      value = "";
    } else value += char;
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

async function downloadSource(path) {
  await mkdir(dirname(path), { recursive: true });
  const response = await fetch(WPP_SOURCE_URL, { headers: { "User-Agent": "Equitas demographic data importer" }, signal: AbortSignal.timeout(180000) });
  if (!response.ok) throw new Error("UN WPP download failed with HTTP " + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length < minBytes) throw new Error("UN WPP download is unexpectedly small; refusing to cache it.");
  await writeFile(path, bytes);
  return bytes.length;
}

export async function importWppAgeSexCsv(inputPath, year) {
  const source = createReadStream(inputPath);
  const input = inputPath.toLowerCase().endsWith(".gz") ? source.pipe(createGunzip()) : source;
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
      for (const name of ["ISO3_code", "Variant", "Time", "AgeGrpStart", "PopMale", "PopFemale", "Location"]) {
        if (!headerMap.has(name)) throw new Error("WPP CSV is missing required column: " + name);
      }
      continue;
    }
    if (!line) continue;
    const row = parseCsvLine(line);
    if (row.length !== header.length) throw new Error("Malformed WPP CSV row " + sourceRows + ": expected " + header.length + " columns, got " + row.length + ".");
    if (row[headerMap.get("Variant")]?.trim() !== "Medium") continue;
    if (numericField(row, headerMap, "Time") !== year) continue;
    if (headerMap.has("LocTypeName") && row[headerMap.get("LocTypeName")]?.trim() !== "Country/Area") continue;

    const iso3 = row[headerMap.get("ISO3_code")]?.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(iso3 || "")) continue;
    const ageGroupStart = numericField(row, headerMap, "AgeGrpStart");
    if (!AGE_GROUP_STARTS.includes(ageGroupStart)) continue;
    const maleThousands = numericField(row, headerMap, "PopMale");
    const femaleThousands = numericField(row, headerMap, "PopFemale");
    const totalThousands = headerMap.has("PopTotal") ? numericField(row, headerMap, "PopTotal", { nullable: true }) : null;
    if (maleThousands < 0 || femaleThousands < 0) throw new Error("Negative WPP population for " + iso3 + " age group " + ageGroupStart + ".");
    const totalFromSex = maleThousands + femaleThousands;
    if (totalThousands !== null && Math.abs(totalThousands - totalFromSex) > Math.max(0.01, totalThousands * 0.0001)) {
      throw new Error("WPP male/female totals do not reconcile for " + iso3 + " age group " + ageGroupStart + ".");
    }
    const key = iso3 + "|" + year + "|" + ageGroupStart;
    if (seen.has(key)) throw new Error("Duplicate WPP country/year/age-group row: " + key);
    seen.add(key);
    countries.set(iso3, { iso3, name: row[headerMap.get("Location")]?.trim() || iso3 });
    observations.push({
      iso3, year, ageGroupStart, ageGroupSpan: ageGroupStart === 100 ? 0 : 5,
      male: maleThousands * 1000, female: femaleThousands * 1000, total: totalFromSex * 1000
    });
  }

  if (!header) throw new Error("WPP CSV is empty.");
  const byCountry = new Map();
  for (const item of observations) {
    if (!byCountry.has(item.iso3)) byCountry.set(item.iso3, new Set());
    byCountry.get(item.iso3).add(item.ageGroupStart);
  }
  const incomplete = [...byCountry].filter(([, ages]) => AGE_GROUP_STARTS.some(age => !ages.has(age))).map(([iso3]) => iso3);
  if (incomplete.length) throw new Error("Incomplete five-year age schedules for " + incomplete.length + " countries (first: " + incomplete.slice(0, 8).join(", ") + ").");
  if (countries.size < minCountries || observations.length < minCountries * AGE_GROUP_STARTS.length) {
    throw new Error("Only " + countries.size + " WPP country/area schedules were found for " + year + "; minimum required is " + minCountries + ".");
  }
  observations.sort((a, b) => a.iso3.localeCompare(b.iso3) || a.ageGroupStart - b.ageGroupStart);
  return { countries: [...countries.values()].sort((a, b) => a.iso3.localeCompare(b.iso3)), observations, diagnostics: { sourceRows, selectedRows: observations.length, countryCount: countries.size } };
}

 
function extractZipEntry(zipBytes, filename) {
  const name = Buffer.from(filename, "utf8");
  const nameOffset = zipBytes.indexOf(name);
  if (nameOffset < 46) throw new Error("The WPP update archive does not contain " + filename + ".");
  const centralOffset = nameOffset - 46;
  if (zipBytes.readUInt32LE(centralOffset) !== 0x02014b50) {
    throw new Error("Unable to read central-directory entry for " + filename + ".");
  }
  const method = zipBytes.readUInt16LE(centralOffset + 10);
  const compressedSize = zipBytes.readUInt32LE(centralOffset + 20);
  const localOffset = zipBytes.readUInt32LE(centralOffset + 42);
  if (zipBytes.readUInt32LE(localOffset) !== 0x04034b50) {
    throw new Error("Invalid local ZIP header for " + filename + ".");
  }
  const localNameLength = zipBytes.readUInt16LE(localOffset + 26);
  const localExtraLength = zipBytes.readUInt16LE(localOffset + 28);
  const dataStart = localOffset + 30 + localNameLength + localExtraLength;
  const compressed = zipBytes.subarray(dataStart, dataStart + compressedSize);
  if (method === 0) return Buffer.from(compressed);
  if (method === 8) return inflateRawSync(compressed);
  throw new Error("Unsupported ZIP compression method " + method + " for " + filename + ".");
}
\nasync function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("Equitas UN WPP age-sex importer\nUsage: npm run data:fetch:wpp -- [--year=2023] [--input=data/raw/WPP2024_PopulationByAge5GroupSex_Medium.csv.gz] [--output=data/raw/wpp-2023.json]\nDownloads the official UN WPP 2024 Medium five-year age-by-sex CSV when missing. 2023 is the latest historical estimate year in this WPP 2024 series; 2024 onward are projections.\n");
    return;
  }
  const input = resolve(process.cwd(), args.input);
  try { await access(input); }
  catch {
    if (!args.download) throw new Error("WPP source file not found: " + input + " (omit --no-download to download it).");
    process.stdout.write("Downloading official UN WPP 2024 medium age-sex data...\n");
    const bytes = await downloadSource(WPP_SOURCE_URL, input);
    process.stdout.write("Cached " + bytes.toLocaleString() + " compressed bytes at " + input + "\n");
  }
  process.stdout.write("Reading WPP five-year age groups for " + args.year + "...\n");
  const imported = await importWppAgeSexCsv(input, args.year);
  const snapshot = {
    schemaVersion: "equitas-wpp-age-sex-v1",
    metadata: {
      datasetId: "un-wpp-2024-medium-age-sex-" + args.year,
      source: "United Nations, World Population Prospects 2024 Revision",
      sourceUrl: WPP_SOURCE_URL,
      revision: 2024, variant: "Medium", year: args.year, referenceDate: "1 July",
      observationStatus: args.year <= 2023 ? "historical estimate" : "medium-variant projection",
      units: "persons (official source values in thousands, multiplied by 1,000)",
      ageGrouping: "Five-year groups 0-4 through 95-99, plus 100+",
      fetchedAt: new Date().toISOString(),
      countryCount: imported.countries.length, observationCount: imported.observations.length,
      rawSourceRowsScanned: imported.diagnostics.sourceRows,
      importedRows: imported.diagnostics.selectedRows,
      transformation: "PopMale and PopFemale in thousands converted to persons; total is the sum of the two sex-specific values.",\n      interimUpdate
    },
    countries: imported.countries, observations: imported.observations
  };
  snapshot.metadata.snapshotSha256 = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
  const output = resolve(process.cwd(), args.output);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(snapshot) + "\n", "utf8");
  process.stdout.write("Saved " + snapshot.observations.length + " age-sex observations for " + snapshot.countries.length + " countries to " + output + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write("WPP import failed: " + (error?.stack || error) + "\n");
    process.exitCode = 1;
  });
}
