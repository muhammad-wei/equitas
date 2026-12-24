#!/usr/bin/env node
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { createGunzip } from "node:zlib";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  ILOSTAT_JOINT_DATASET,
  buildIlostatLaborSnapshot,
  normalizeIlostatLaborRow,
  parseIlostatCsvStream,
  validateIlostatLaborSnapshot
} from "../src/labor-calibration.js";

const ILOSTAT_API = "https://rplumber.ilo.org/data/indicator";
const DEFAULT_FROM = 2015;
const DEFAULT_TO = 2024;

export function parseArgs(argv, currentYear = new Date().getUTCFullYear()) {
  const args = {
    from: DEFAULT_FROM, to: DEFAULT_TO, countries: [], input: null,
    output: null, refresh: false, help: false
  };
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--refresh") args.refresh = true;
    else if (arg.startsWith("--from=")) args.from = Number(arg.slice(7));
    else if (arg.startsWith("--to=")) args.to = Number(arg.slice(5));
    else if (arg.startsWith("--countries=")) {
      args.countries = arg.slice(12).split(",").map(code => code.trim().toUpperCase()).filter(Boolean);
    } else if (arg.startsWith("--input=")) args.input = arg.slice(8);
    else if (arg.startsWith("--output=")) args.output = arg.slice(9);
    else throw new Error("Unknown argument: " + arg);
  }
  if (!Number.isInteger(args.from) || !Number.isInteger(args.to) ||
      args.from < 1960 || args.to > currentYear || args.from > args.to) {
    throw new Error("Use an integer year range from 1960 through the current year.");
  }
  if (args.countries.some(code => !/^[A-Z]{3}$/.test(code))) {
    throw new Error("Country filters must be comma-separated ISO3 codes.");
  }
  if (new Set(args.countries).size !== args.countries.length) {
    throw new Error("Country filters must not contain duplicate ISO3 codes.");
  }
  if (args.input && args.refresh) {
    throw new Error("--refresh cannot be combined with --input.");
  }
  if (!args.output) {
    args.output = "data/raw/ilostat-occupation-sector-" + args.from + "-" + args.to + ".json";
  }
  return args;
}

export function buildSourceUrl(args) {
  const url = new URL(ILOSTAT_API);
  url.searchParams.set("id", ILOSTAT_JOINT_DATASET);
  url.searchParams.set("format", ".csv.gz");
  url.searchParams.set("sex", "SEX_T");
  url.searchParams.set("timefrom", String(args.from));
  url.searchParams.set("timeto", String(args.to));
  if (args.countries.length) url.searchParams.set("ref_area", args.countries.join(" "));
  return url.toString();
}

async function downloadSource(url, output) {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          "Accept": "application/gzip, application/octet-stream, */*",
          "User-Agent": "Equitas research data importer"
        },
        signal: AbortSignal.timeout(180000)
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error("HTTP " + response.status + " from ILOSTAT");
      }
      if (!response.ok || !response.body) throw new Error("ILOSTAT returned HTTP " + response.status);
      await mkdir(dirname(output), { recursive: true });
      await pipeline(Readable.fromWeb(response.body), createWriteStream(output));
      const fileStats = await stat(output);
      if (fileStats.size < 100) throw new Error("Downloaded ILOSTAT file is unexpectedly small.");
      return fileStats.size;
    } catch (error) {
      lastError = error;
      await rm(output, { force: true }).catch(() => {});
      if (attempt < 4) await new Promise(resolve => setTimeout(resolve, attempt * 2500));
    }
  }
  throw new Error("ILOSTAT download failed after retries: " + (lastError?.message ?? lastError));
}

async function hashFile(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

function rowToObject(headers, values) {
  const row = {};
  for (let index = 0; index < headers.length; index++) row[headers[index]] = values[index] ?? "";
  return row;
}

export async function importIlostatFile(input, args) {
  let stream = createReadStream(input);
  if (input.toLowerCase().endsWith(".gz")) stream = stream.pipe(createGunzip());
  const diagnostics = {
    inputRows: 0, selectedRows: 0, nonCountryAreas: 0, nonTotalSexRows: 0,
    invalidYears: 0, unsupportedOccupationRows: 0, unsupportedIndustryRows: 0,
    invalidValues: 0, missingValues: 0
  };
  const observations = [];
  let headers = null;
  const requestedCountries = new Set(args.countries);

  for await (const values of parseIlostatCsvStream(stream)) {
    if (!headers) {
      headers = values.map(value => String(value).replace(/^\uFEFF/, "").trim().toLowerCase());
      const required = ["ref_area", "sex", "classif1", "classif2", "time", "obs_value"];
      const missing = required.filter(name => !headers.includes(name));
      if (missing.length) throw new Error("ILOSTAT CSV is missing columns: " + missing.join(", "));
      continue;
    }
    if (values.length === 1 && values[0] === "") continue;
    const row = rowToObject(headers, values);
    const countryCode = String(row.ref_area ?? "").trim().toUpperCase();
    if (requestedCountries.size && !requestedCountries.has(countryCode)) continue;
    const year = Number(row.time);
    if (!Number.isInteger(year) || year < args.from || year > args.to) continue;
    const normalized = normalizeIlostatLaborRow(row, diagnostics);
    if (normalized) observations.push(normalized);
  }
  if (!headers) throw new Error("The ILOSTAT CSV file is empty.");
  return { observations, diagnostics };
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(
      "Equitas ILOSTAT occupation-by-industry importer\n" +
      "Usage: npm run data:fetch:ilostat -- [--from=2015] [--to=2024] [--countries=USA,CHN,IND] [--input=data/raw/file.csv.gz] [--output=data/raw/file.json] [--refresh]\n" +
      "Imports national-source employment by sex, occupation (ISCO-08) and economic activity (ISIC Rev.4 level 2).\n"
    );
    return;
  }

  const defaultInput = "data/raw/" + ILOSTAT_JOINT_DATASET + "-" + args.from + "-" + args.to + ".csv.gz";
  const input = resolve(process.cwd(), args.input ?? defaultInput);
  const output = resolve(process.cwd(), args.output);
  const sourceUrl = buildSourceUrl(args);
  let inputExists = false;
  try {
    await access(input);
    inputExists = true;
  } catch {
    inputExists = false;
  }
  if (args.input && !inputExists) throw new Error("Specified ILOSTAT input file does not exist: " + input);

  if (!inputExists || args.refresh) {
    process.stdout.write("Downloading " + ILOSTAT_JOINT_DATASET + " from ILOSTAT...\n");
    const bytes = await downloadSource(sourceUrl, input);
    process.stdout.write("Cached " + bytes.toLocaleString() + " compressed bytes at " + input + "\n");
  } else {
    process.stdout.write("Using cached ILOSTAT source file: " + input + "\n");
  }

  process.stdout.write("Reading ILOSTAT annual observations for " + args.from + "–" + args.to + "...\n");
  const imported = await importIlostatFile(input, args);
  const rawSourceBytes = (await stat(input)).size;
  const rawSourceSha256 = await hashFile(input);
  const snapshot = buildIlostatLaborSnapshot({
    ...imported,
    yearRange: { from: args.from, to: args.to },
    requestedCountries: args.countries,
    rawSourceSha256,
    rawSourceBytes,
    sourceUrl
  });
  const validation = validateIlostatLaborSnapshot(snapshot);
  snapshot.metadata.snapshotSha256 = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(snapshot) + "\n", "utf8");
  process.stdout.write(
    "Saved " + validation.observationCount + " normalized observations, " +
    validation.sectorOccupationDistributionCount + " sector distributions and " +
    validation.countryCount + " countries to " + output + "\n"
  );
  process.stdout.write(JSON.stringify(snapshot.metadata.diagnostics, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write("ILOSTAT import failed: " + (error?.stack || error) + "\n");
    process.exitCode = 1;
  });
}
