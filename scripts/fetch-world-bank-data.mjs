#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";

const API_ROOT = "https://api.worldbank.org/v2";
const DEFAULT_FROM = 2000;
const DEFAULT_TO = 2024;
const SOURCE_ID = 2; // World Development Indicators

const INDICATORS = [
  { code: "SP.POP.TOTL", label: "Population, total", unit: "persons" },
  { code: "SP.POP.0014.TO.ZS", label: "Population ages 0-14 (% of total)", unit: "percent" },
  { code: "SP.POP.1564.TO.ZS", label: "Population ages 15-64 (% of total)", unit: "percent" },
  { code: "SP.POP.65UP.TO.ZS", label: "Population ages 65 and above (% of total)", unit: "percent" },
  { code: "SP.DYN.CBRT.IN", label: "Birth rate, crude (per 1,000 people)", unit: "births per 1,000 people" },
  { code: "SP.DYN.CDRT.IN", label: "Death rate, crude (per 1,000 people)", unit: "deaths per 1,000 people" },
  { code: "SM.POP.NETM", label: "Net migration (five-year estimates; reference only in v0.4)", unit: "persons over five-year period" },
  { code: "NY.GDP.PCAP.KD", label: "GDP per capita (constant 2015 US$)", unit: "constant 2015 US$ per person" },
  { code: "SL.TLF.CACT.ZS", label: "Labor force participation rate, total, modeled ILO estimate", unit: "percent of population ages 15+" },
  { code: "EG.USE.PCAP.KG.OE", label: "Energy use per capita", unit: "kg of oil equivalent per person" },
  { code: "EN.ATM.CO2E.PC", label: "CO2 emissions (metric tons per capita)", unit: "metric tons per person" }
];

function parseArgs(argv) {
  const args = { from: DEFAULT_FROM, to: DEFAULT_TO, output: null, help: false };
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg.startsWith("--from=")) args.from = Number(arg.slice(7));
    else if (arg.startsWith("--to=")) args.to = Number(arg.slice(5));
    else if (arg.startsWith("--output=")) args.output = arg.slice(9);
    else throw new Error("Unknown argument: " + arg);
  }
  if (!Number.isInteger(args.from) || !Number.isInteger(args.to) ||
      args.from < 1960 || args.to > new Date().getUTCFullYear() ||
      args.from > args.to) {
    throw new Error("Use an integer year range from 1960 through the current year.");
  }
  if (!args.output) {
    args.output = "data/raw/world-bank-wdi-" + args.from + "-" + args.to + ".json";
  }
  // Prefer the latest pre-simulation observation (2024 for a 2025 model start).
  // A 2025-only data request is allowed, but a later-only range cannot initialize
  // the 2025 baseline without look-ahead bias.
  args.calibrationYear = args.from <= 2024
    ? Math.min(args.to, 2024)
    : (args.from <= 2025 && args.to >= 2025 ? 2025 : null);
  if (args.calibrationYear === null) {
    throw new Error("The requested range must include 2024 or 2025 so it can initialize the 2025 model start without using future observations.");
  }
  return args;
}

async function fetchJson(url, label) {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "Accept": "application/json", "User-Agent": "Equitas research data importer" },
        signal: AbortSignal.timeout(90000)
      });
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get("retry-after")) || attempt * 2;
        throw new Error("HTTP " + response.status + "; retry after " + retryAfter + "s");
      }
      if (!response.ok) throw new Error("HTTP " + response.status);
      const payload = await response.json();
      if (!Array.isArray(payload) || payload.length < 2 || !payload[0]) {
        throw new Error("Unexpected World Bank API response shape");
      }
      if (payload[0].message || payload[0].error) {
        throw new Error(payload[0].message || payload[0].error);
      }
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt < 4) await new Promise(resolve => setTimeout(resolve, attempt * 1800));
    }
  }
  throw new Error(label + " failed after retries: " + lastError?.message);
}

async function fetchPaged(baseUrl, label) {
  const first = await fetchJson(baseUrl + (baseUrl.includes("?") ? "&" : "?") + "page=1", label);
  const pages = Math.max(1, Number(first[0].pages) || 1);
  const records = Array.isArray(first[1]) ? [...first[1]] : [];
  for (let page = 2; page <= pages; page++) {
    const payload = await fetchJson(baseUrl + (baseUrl.includes("?") ? "&" : "?") + "page=" + page, label + " page " + page);
    if (Array.isArray(payload[1])) records.push(...payload[1]);
  }
  return records;
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await mapper(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

function countryIso3(entry) {
  const code = String(entry?.id || entry?.iso3Code || "").toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : null;
}

function buildIndicatorUrl(code, from, to) {
  const url = new URL(API_ROOT + "/country/all/indicator/" + encodeURIComponent(code));
  url.searchParams.set("format", "json");
  url.searchParams.set("source", String(SOURCE_ID));
  url.searchParams.set("date", from + ":" + to);
  url.searchParams.set("per_page", "20000");
  return url.toString();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(
      "Equitas WDI importer\n" +
      "Usage: npm run data:fetch:wdi -- [--from=2000] [--to=2024] [--output=data/raw/file.json]\n" +
      "Fetches World Bank WDI country metadata and indicator series. It does not impute missing observations.\n"
    );
    return;
  }

  process.stdout.write("Fetching World Bank country metadata...\n");
  const countryRecords = await fetchPaged(
    API_ROOT + "/country?format=json&per_page=400",
    "country metadata"
  );
  const countries = countryRecords
    .map(entry => {
      const iso3 = countryIso3(entry);
      if (!iso3 || !entry.incomeLevel || entry.incomeLevel.id === "NA") return null;
      return {
        iso3,
        iso2: entry.iso2Code || null,
        name: entry.name || iso3,
        incomeLevel: {
          id: entry.incomeLevel.id,
          name: entry.incomeLevel.value || null
        },
        worldBankRegion: {
          id: entry.region?.id || null,
          name: entry.region?.value || null
        },
        lendingType: entry.lendingType?.id || null
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.iso3.localeCompare(b.iso3));

  if (countries.length < 100) {
    throw new Error("Country metadata unexpectedly contains only " + countries.length + " classifiable countries.");
  }
  const countryCodes = new Set(countries.map(country => country.iso3));

  process.stdout.write("Fetching " + INDICATORS.length + " WDI series for " + args.from + "–" + args.to + "...\n");
  const fetched = await mapLimit(INDICATORS, 3, async indicator => {
    const records = await fetchPaged(
      buildIndicatorUrl(indicator.code, args.from, args.to),
      indicator.code
    );
    const observations = [];
    for (const record of records) {
      const iso3 = String(record.countryiso3code || "").toUpperCase();
      if (!countryCodes.has(iso3)) continue; // exclude World Bank regional / income aggregates
      observations.push({
        iso3,
        year: Number(record.date),
        indicator: indicator.code,
        value: record.value === null ? null : Number(record.value),
        observationStatus: record.obs_status || null
      });
    }
    const available = observations.filter(row => Number.isFinite(row.value));
    return {
      indicator,
      observations,
      coverage: {
        records: observations.length,
        nonMissing: available.length,
        missing: observations.length - available.length,
        latestNonMissingYear: available.length
          ? Math.max(...available.map(row => row.year))
          : null
      }
    };
  });

  const observations = fetched.flatMap(item => item.observations);
  const indicatorCoverage = Object.fromEntries(fetched.map(item => [item.indicator.code, item.coverage]));
  const snapshot = {
    schemaVersion: "equitas-wdi-snapshot-v1",
    metadata: {
      datasetId: "world-bank-wdi-" + args.from + "-" + args.to,
      source: "World Bank, World Development Indicators (WDI), source ID 2",
      sourceUrl: "https://data.worldbank.org/indicator",
      apiRoot: API_ROOT,
      sourceId: SOURCE_ID,
      fetchedAt: new Date().toISOString(),
      yearRange: { from: args.from, to: args.to },
      defaultCalibrationYear: args.calibrationYear,
      countryClassificationVintage: "Country income-level and region metadata as returned at fetch time; this is not reconstructed historical classification.",
      countryCount: countries.length,
      observationCount: observations.length,
      missingObservationsRetained: true,
      imputation: "none",
      indicatorCoverage
    },
    indicators: INDICATORS,
    countries,
    observations
  };

  const snapshotContentBeforeChecksum = JSON.stringify(snapshot);
  snapshot.metadata.snapshotSha256 = createHash("sha256")
    .update(snapshotContentBeforeChecksum)
    .digest("hex");
  const output = resolve(process.cwd(), args.output);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
  process.stdout.write(
    "Saved " + observations.length + " observations across " + countries.length +
    " classified countries to " + output + "\n"
  );
  for (const item of fetched) {
    process.stdout.write(
      item.indicator.code + ": " + item.coverage.nonMissing + "/" +
      item.coverage.records + " non-missing; latest " +
      (item.coverage.latestNonMissingYear ?? "n/a") + "\n"
    );
  }
}

main().catch(error => {
  process.stderr.write("WDI import failed: " + (error?.stack || error) + "\n");
  process.exitCode = 1;
});
