import {
  AGE_BAND_STARTS, buildPopulationAgeBands, calculateAgeBandMortalityScale
} from "./demography.js";
import { BASE_YEAR, REGION_SEEDS } from "./simulation.js";

export const WDI_INDICATORS = Object.freeze({
  population: "SP.POP.TOTL",
  childrenShare: "SP.POP.0014.TO.ZS",
  workingAgeShare: "SP.POP.1564.TO.ZS",
  olderShare: "SP.POP.65UP.TO.ZS",
  birthsPerThousand: "SP.DYN.CBRT.IN",
  deathsPerThousand: "SP.DYN.CDRT.IN",
  migration: "SM.POP.NETM",
  gdpPerCapita: "NY.GDP.PCAP.KD",
  laborParticipation: "SL.TLF.CACT.ZS",
  energyPerCapita: "EG.USE.PCAP.KG.OE",
  co2PerCapita: "EN.ATM.CO2E.PC"
});

export const INCOME_LEVEL_TO_ARCHETYPE = Object.freeze({
  HIC: "advanced",
  UMC: "industrializing",
  LMC: "labor_abundant",
  LIC: "labor_abundant"
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const sum = values => values.reduce((total, value) => total + value, 0);

export function validateWdiSnapshot(dataset) {
  const errors = [];
  if (!dataset || typeof dataset !== "object") errors.push("Snapshot must be a JSON object.");
  if (dataset?.schemaVersion !== "equitas-wdi-snapshot-v1") {
    errors.push("Unsupported or missing schemaVersion. Expected equitas-wdi-snapshot-v1.");
  }
  if (!Array.isArray(dataset?.countries) || dataset.countries.length === 0) {
    errors.push("Snapshot has no country catalog.");
  }
  if (!Array.isArray(dataset?.observations) || dataset.observations.length === 0) {
    errors.push("Snapshot has no country-indicator observations.");
  }
  if (!dataset?.metadata?.source || !dataset?.metadata?.fetchedAt) {
    errors.push("Snapshot is missing source or retrieval timestamp metadata.");
  }
  if (!Array.isArray(dataset?.indicators)) {
    errors.push("Snapshot has no indicator definitions.");
  }
  if (dataset?.metadata?.snapshotSha256 !== undefined &&
      !/^[a-f0-9]{64}$/i.test(dataset.metadata.snapshotSha256)) {
    errors.push("Snapshot SHA-256 metadata is malformed.");
  }
  if (errors.length) throw new Error(errors.join(" "));
  const iso3 = new Set();
  for (const country of dataset.countries) {
    if (!/^[A-Z]{3}$/.test(country.iso3 || "")) errors.push("Invalid ISO3 country code in catalog.");
    if (iso3.has(country.iso3)) errors.push("Duplicate ISO3 country code: " + country.iso3);
    iso3.add(country.iso3);
    if (!country.incomeLevel || typeof country.incomeLevel.id !== "string") {
      errors.push("Country " + country.iso3 + " is missing income-level metadata.");
    }
  }
  const keys = new Set();
  for (const observation of dataset.observations) {
    if (!iso3.has(observation.iso3)) errors.push("Observation references unknown country: " + observation.iso3);
    if (!Number.isInteger(Number(observation.year))) errors.push("Observation has an invalid year.");
    if (typeof observation.indicator !== "string" || !observation.indicator) errors.push("Observation has no indicator code.");
    if (observation.value !== null && !Number.isFinite(Number(observation.value))) {
      errors.push("Observation contains a non-numeric value.");
    }
    const key = [observation.iso3, observation.year, observation.indicator].join("|");
    if (keys.has(key)) errors.push("Duplicate country/year/indicator observation: " + key);
    keys.add(key);
  }
  if (errors.length) throw new Error(errors.slice(0, 20).join(" "));
  return {
    valid: true,
    countries: dataset.countries.length,
    observations: dataset.observations.length,
    yearRange: dataset.metadata.yearRange
  };
}

export async function verifyWdiSnapshotChecksum(dataset) {
  const expected = dataset?.metadata?.snapshotSha256;
  if (!/^[a-f0-9]{64}$/i.test(expected || "")) {
    return { valid: false, expected: expected || null, actual: null };
  }
  if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
    throw new Error("Web Crypto SHA-256 support is required to verify this WDI snapshot.");
  }
  const payload = JSON.parse(JSON.stringify(dataset));
  delete payload.metadata.snapshotSha256;
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const actual = Array.from(new Uint8Array(digest))
    .map(value => value.toString(16).padStart(2, "0"))
    .join("");
  return { valid: actual.toLowerCase() === expected.toLowerCase(), expected, actual };
}

export function buildIncomeGroupMap(dataset) {
  validateWdiSnapshot(dataset);
  const map = {};
  for (const country of dataset.countries) {
    const archetype = INCOME_LEVEL_TO_ARCHETYPE[country.incomeLevel?.id];
    if (archetype) map[country.iso3] = archetype;
  }
  return map;
}


export const WPP_AGE_GROUP_STARTS = AGE_BAND_STARTS;

export function validateWppAgeSexSnapshot(dataset) {
  const errors = [];
  if (!dataset || typeof dataset !== "object") errors.push("WPP snapshot must be a JSON object.");
  if (dataset?.schemaVersion !== "equitas-wpp-age-sex-v1") {
    errors.push("Unsupported or missing schemaVersion. Expected equitas-wpp-age-sex-v1.");
  }
  if (!dataset?.metadata?.source || !dataset?.metadata?.fetchedAt) {
    errors.push("WPP snapshot is missing source or retrieval timestamp metadata.");
  }
  if (!Number.isInteger(Number(dataset?.metadata?.year)) ||
      Number(dataset?.metadata?.year) < 1950 || Number(dataset?.metadata?.year) > 2100) {
    errors.push("WPP snapshot has an invalid population year.");
  }
  if (dataset?.metadata?.revision !== 2024 || dataset?.metadata?.variant !== "Medium") {
    errors.push("This importer currently accepts only UN WPP 2024 Medium-variant age-sex snapshots.");
  }
  if (!Array.isArray(dataset?.countries) || dataset.countries.length === 0) {
    errors.push("WPP snapshot has no country catalog.");
  }
  if (!Array.isArray(dataset?.observations) || dataset.observations.length === 0) {
    errors.push("WPP snapshot has no age-sex observations.");
  }
  if (!/^[a-f0-9]{64}$/i.test(dataset?.metadata?.snapshotSha256 || "")) {
    errors.push("WPP snapshot is missing a valid SHA-256 checksum.");
  }
  if (errors.length) throw new Error(errors.join(" "));

  const countries = new Set();
  for (const country of dataset.countries) {
    if (!/^[A-Z]{3}$/.test(country.iso3 || "")) errors.push("Invalid ISO3 country code in WPP catalog.");
    if (countries.has(country.iso3)) errors.push("Duplicate WPP country code: " + country.iso3);
    countries.add(country.iso3);
  }
  const seen = new Set();
  const ageGroupsByCountry = new Map();
  for (const row of dataset.observations) {
    if (!countries.has(row.iso3)) errors.push("WPP observation references unknown country: " + row.iso3);
    if (Number(row.year) !== Number(dataset.metadata.year)) errors.push("WPP observation year does not match snapshot metadata.");
    if (!WPP_AGE_GROUP_STARTS.includes(Number(row.ageGroupStart))) errors.push("Invalid WPP five-year age-group start: " + row.ageGroupStart);
    const male = Number(row.male), female = Number(row.female), total = Number(row.total);
    if (![male, female, total].every(Number.isFinite) || male < 0 || female < 0 || total < 0) {
      errors.push("WPP observation contains invalid sex-specific population values.");
    } else if (Math.abs(male + female - total) > Math.max(1, total * 0.0001)) {
      errors.push("WPP male and female populations do not reconcile with total population for " + row.iso3 + ".");
    }
    const key = row.iso3 + "|" + row.year + "|" + row.ageGroupStart;
    if (seen.has(key)) errors.push("Duplicate WPP country/year/age-group observation: " + key);
    seen.add(key);
    if (!ageGroupsByCountry.has(row.iso3)) ageGroupsByCountry.set(row.iso3, new Set());
    ageGroupsByCountry.get(row.iso3).add(Number(row.ageGroupStart));
  }
  for (const [iso3, ageGroups] of ageGroupsByCountry) {
    if (WPP_AGE_GROUP_STARTS.some(age => !ageGroups.has(age))) {
      errors.push("WPP age schedule is incomplete for " + iso3 + ".");
    }
  }
  if (errors.length) throw new Error(errors.slice(0, 20).join(" "));
  return {
    valid: true,
    year: Number(dataset.metadata.year),
    countries: dataset.countries.length,
    observations: dataset.observations.length
  };
}

export async function verifyWppAgeSexSnapshotChecksum(dataset) {
  const expected = dataset?.metadata?.snapshotSha256;
  if (!/^[a-f0-9]{64}$/i.test(expected || "")) {
    return { valid: false, expected: expected || null, actual: null };
  }
  if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
    throw new Error("Web Crypto SHA-256 support is required to verify this WPP snapshot.");
  }
  const payload = JSON.parse(JSON.stringify(dataset));
  delete payload.metadata.snapshotSha256;
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const actual = Array.from(new Uint8Array(digest))
    .map(value => value.toString(16).padStart(2, "0"))
    .join("");
  return { valid: actual.toLowerCase() === expected.toLowerCase(), expected, actual };
}

function aggregateWppAgeStructure(snapshot, countries, populationByCode, totalPopulation, minCoverage, regionName) {
  const byCountry = new Map();
  for (const row of snapshot.observations) {
    if (!byCountry.has(row.iso3)) {
      byCountry.set(row.iso3, {
        children: 0, working: 0, older: 0, male: 0, female: 0,
        ageBands: new Map(AGE_BAND_STARTS.map(age => [age, { ageGroupStart: age, male: 0, female: 0, total: 0 }]))
      });
    }
    const target = byCountry.get(row.iso3);
    const start = Number(row.ageGroupStart);
    target.male += Number(row.male);
    target.female += Number(row.female);
    const band = target.ageBands.get(start);
    band.male += Number(row.male);
    band.female += Number(row.female);
    band.total += Number(row.total);
    if (start < 15) target.children += Number(row.total);
    else if (start < 65) target.working += Number(row.total);
    else target.older += Number(row.total);
  }

  const totals = { children: 0, working: 0, older: 0, male: 0, female: 0 };
  const ageBandTotals = new Map(AGE_BAND_STARTS.map(age => [age, { ageGroupStart: age, male: 0, female: 0, total: 0 }]));
  let coveredWdiPopulation = 0;
  let coveredCountries = 0;
  for (const country of countries) {
    const wdiPopulation = populationByCode.get(country.iso3) || 0;
    const age = byCountry.get(country.iso3);
    if (!(wdiPopulation > 0) || !age) continue;
    coveredWdiPopulation += wdiPopulation;
    coveredCountries++;
    for (const key of Object.keys(totals)) totals[key] += age[key];
    for (const [ageStart, band] of age.ageBands) {
      const aggregate = ageBandTotals.get(ageStart);
      aggregate.male += band.male;
      aggregate.female += band.female;
      aggregate.total += band.total;
    }
  }
  const populationCoverage = totalPopulation > 0 ? coveredWdiPopulation / totalPopulation : 0;
  if (populationCoverage < minCoverage) {
    throw new Error(
      regionName + ": UN WPP age-sex data cover " + (populationCoverage * 100).toFixed(1) +
      "% of WDI population; minimum is " + (minCoverage * 100).toFixed(0) + "%."
    );
  }
  const ageTotal = totals.children + totals.working + totals.older;
  if (!(ageTotal > 0)) throw new Error(regionName + ": UN WPP age-sex population is empty.");
  const sexTotal = totals.male + totals.female;
  const ageBands = AGE_BAND_STARTS.map(age => ageBandTotals.get(age));
  return {
    ageBands,
    ageShares: {
      children: totals.children / ageTotal,
      working: totals.working / ageTotal,
      older: totals.older / ageTotal
    },
    populationCoverage,
    coveredCountries,
    totalCountries: countries.length,
    wppPopulation: ageTotal,
    sexComposition: {
      maleShare: sexTotal > 0 ? totals.male / sexTotal : null,
      femaleShare: sexTotal > 0 ? totals.female / sexTotal : null
    }
  };
}

function indicatorValue(index, iso3, year, indicator) {
  const value = index.get(iso3 + "|" + year + "|" + indicator);
  return Number.isFinite(value) ? value : null;
}

function summedIndicator(countries, index, year, indicator, populationByCode, totalPopulation) {
  let total = 0;
  let coveredPopulation = 0;
  let coveredCountries = 0;
  for (const country of countries) {
    const population = populationByCode.get(country.iso3) || 0;
    const value = indicatorValue(index, country.iso3, year, indicator);
    if (population > 0 && value !== null) {
      total += value;
      coveredPopulation += population;
      coveredCountries++;
    }
  }
  return {
    value: coveredCountries > 0 ? total : null,
    populationCoverage: totalPopulation > 0 ? coveredPopulation / totalPopulation : 0,
    coveredCountries
  };
}

function weightedIndicator(countries, index, year, indicator, populationByCode, totalPopulation) {
  let weightedTotal = 0;
  let coveredPopulation = 0;
  let coveredCountries = 0;
  for (const country of countries) {
    const population = populationByCode.get(country.iso3) || 0;
    const value = indicatorValue(index, country.iso3, year, indicator);
    if (population > 0 && value !== null) {
      weightedTotal += value * population;
      coveredPopulation += population;
      coveredCountries++;
    }
  }
  return {
    value: coveredPopulation > 0 ? weightedTotal / coveredPopulation : null,
    populationCoverage: totalPopulation > 0 ? coveredPopulation / totalPopulation : 0,
    coveredCountries
  };
}

function calculateMortalityScale(age, population, targetDeathsPerThousand) {
  const modeledDeaths =
    age.children * 0.00035 +
    age.working * 0.0017 +
    age.older * 0.045;
  const targetDeaths = population * targetDeathsPerThousand / 1000;
  if (!(modeledDeaths > 0) || !(targetDeaths >= 0)) {
    throw new Error("Cannot derive a valid age-structure mortality scale.");
  }
  return clamp(targetDeaths / modeledDeaths, 0.01, 10);
}

export function buildCalibratedRegionSeeds(dataset, options = {}) {
  validateWdiSnapshot(dataset);
  const year = Number(options.year ?? dataset.metadata.defaultCalibrationYear ?? Math.min(dataset.metadata.yearRange?.to ?? BASE_YEAR, BASE_YEAR));
  const minCoverage = Number(options.minCoverage ?? 0.80);
  const wppSnapshot = options.wppSnapshot ?? null;
  if (wppSnapshot) {
    validateWppAgeSexSnapshot(wppSnapshot);
    const wppYear = Number(wppSnapshot.metadata.year);
    if (wppYear > year || year - wppYear > 5) {
      throw new Error("UN WPP age structure must be from the WDI calibration year or up to five years earlier; future age projections are not accepted for initialization.");
    }
  }
  if (!Number.isInteger(year) || year < 1950 || year > BASE_YEAR) {
    throw new Error("Calibration year must be an integer from 1950 through the simulation start year (" + BASE_YEAR + ").");
  }
  if (!(minCoverage > 0 && minCoverage <= 1)) {
    throw new Error("minCoverage must be greater than 0 and no greater than 1.");
  }

  const index = new Map();
  for (const observation of dataset.observations) {
    if (Number(observation.year) !== year || observation.value === null) continue;
    index.set(
      observation.iso3 + "|" + year + "|" + observation.indicator,
      Number(observation.value)
    );
  }

  const groups = Object.fromEntries(Object.keys(INCOME_LEVEL_TO_ARCHETYPE).map(level => [level, []]));
  for (const country of dataset.countries) {
    if (groups[country.incomeLevel?.id]) groups[country.incomeLevel.id].push(country);
  }

  const ageShareIndicators = [
    WDI_INDICATORS.childrenShare,
    WDI_INDICATORS.workingAgeShare,
    WDI_INDICATORS.olderShare
  ];
  const required = [
    WDI_INDICATORS.population,
    WDI_INDICATORS.birthsPerThousand,
    WDI_INDICATORS.deathsPerThousand,
    WDI_INDICATORS.gdpPerCapita,
    ...(wppSnapshot ? [] : ageShareIndicators)
  ];
  const aggregates = {};
  const diagnostics = {};

  for (const region of REGION_SEEDS) {
    const incomeLevels = Object.keys(INCOME_LEVEL_TO_ARCHETYPE)
      .filter(level => INCOME_LEVEL_TO_ARCHETYPE[level] === region.id);
    const countries = incomeLevels.flatMap(level => groups[level]);
    const countryPopulation = new Map();
    let totalPopulation = 0;
    let countriesWithPopulation = 0;

    for (const country of countries) {
      const value = indicatorValue(index, country.iso3, year, WDI_INDICATORS.population);
      if (value !== null && value > 0) {
        countryPopulation.set(country.iso3, value);
        totalPopulation += value;
        countriesWithPopulation++;
      }
    }
    const countryCoverage = countries.length ? countriesWithPopulation / countries.length : 0;
    if (!(totalPopulation > 0) || countryCoverage < minCoverage) {
      throw new Error(
        region.name + ": population coverage is " + (countryCoverage * 100).toFixed(1) +
        "% across " + countriesWithPopulation + "/" + countries.length +
        " countries; minimum is " + (minCoverage * 100).toFixed(0) + "%."
      );
    }

    const weighted = {};
    const coverage = {};
    for (const indicator of required) {
      const result = weightedIndicator(countries, index, year, indicator, countryPopulation, totalPopulation);
      weighted[indicator] = result.value;
      coverage[indicator] = result.populationCoverage;
      if (result.value === null || result.populationCoverage < minCoverage) {
        throw new Error(
          region.name + ": " + indicator + " covers " +
          (result.populationCoverage * 100).toFixed(1) +
          "% of known population; minimum is " + (minCoverage * 100).toFixed(0) + "%."
        );
      }
    }

    const wdiAgeValues = ageShareIndicators.map(indicator => {
      const result = weightedIndicator(countries, index, year, indicator, countryPopulation, totalPopulation);
      weighted[indicator] = result.value;
      coverage[indicator] = result.populationCoverage;
      return result.value;
    });
    let normalizedAge = null;
    let wdiAgeSharesDiagnostic = null;
    if (wdiAgeValues.every(value => Number.isFinite(value)) &&
        ageShareIndicators.every(indicator => coverage[indicator] >= minCoverage)) {
      const [childrenShare, workingShare, olderShare] = wdiAgeValues.map(value => value / 100);
      const shareTotal = childrenShare + workingShare + olderShare;
      wdiAgeSharesDiagnostic = {
        children: childrenShare,
        working: workingShare,
        older: olderShare
      };
      if (Math.abs(shareTotal - 1) <= 0.025) {
        normalizedAge = {
          children: childrenShare / shareTotal,
          working: workingShare / shareTotal,
          older: olderShare / shareTotal
        };
      } else if (!wppSnapshot) {
        throw new Error(region.name + ": age-group shares sum to " + (shareTotal * 100).toFixed(2) + "%, outside the 2.5 percentage-point tolerance.");
      }
    }
    const wppAgeStructure = wppSnapshot
      ? aggregateWppAgeStructure(wppSnapshot, countries, countryPopulation, totalPopulation, minCoverage, region.name)
      : null;
    if (!wppAgeStructure && !normalizedAge) {
      throw new Error(region.name + ": WDI age-share indicators are unavailable or below the required coverage threshold.");
    }
    const ageShares = wppAgeStructure?.ageShares ?? normalizedAge;
    const ageStructureCoverage = wppAgeStructure?.populationCoverage ??
      Math.min(...ageShareIndicators.map(indicator => coverage[indicator] || 0));
    const populationBillions = totalPopulation / 1e9;
    const optionalIndicators = [
      WDI_INDICATORS.migration,
      WDI_INDICATORS.laborParticipation,
      WDI_INDICATORS.energyPerCapita,
      WDI_INDICATORS.co2PerCapita
    ];
    for (const indicator of optionalIndicators) {
      const result = indicator === WDI_INDICATORS.migration
        ? summedIndicator(countries, index, year, indicator, countryPopulation, totalPopulation)
        : weightedIndicator(countries, index, year, indicator, countryPopulation, totalPopulation);
      weighted[indicator] = result.value;
      coverage[indicator] = result.populationCoverage;
    }

    const migrationCoverage = coverage[WDI_INDICATORS.migration] || 0;
    const netMigrationSourceValue =
      migrationCoverage >= minCoverage ? weighted[WDI_INDICATORS.migration] : null;
    // WDI's SM.POP.NETM values are five-year estimates. Do not divide them into
    // annual flows without a documented temporal-allocation model. The raw
    // aggregate is retained for reference, but the annual migration control stays
    // at its explicit synthetic baseline in this version.
    const migrationInputStatus = netMigrationSourceValue === null
      ? "WDI five-year net migration estimate is missing or below coverage threshold; synthetic annual migration control retained."
      : "WDI net migration retained for reference only because it is a five-year estimate; synthetic annual migration control retained.";
    const participationCoverage = coverage[WDI_INDICATORS.laborParticipation] || 0;
    const participationRate =
      participationCoverage >= minCoverage && weighted[WDI_INDICATORS.laborParticipation] !== null
        ? weighted[WDI_INDICATORS.laborParticipation] / 100
        : null;
    const energyCoverage = coverage[WDI_INDICATORS.energyPerCapita] || 0;
    const energyUsePerCapita =
      energyCoverage >= minCoverage ? weighted[WDI_INDICATORS.energyPerCapita] : null;
    const co2Coverage = coverage[WDI_INDICATORS.co2PerCapita] || 0;
    const co2PerCapita =
      co2Coverage >= minCoverage ? weighted[WDI_INDICATORS.co2PerCapita] : null;

    aggregates[region.id] = {
      regionId: region.id,
      incomeLevels,
      year,
      countryCount: countries.length,
      countriesWithPopulation,
      countryCoverage,
      populationBillions,
      ageShares,
      wppAgeBands: wppAgeStructure?.ageBands ?? null,
      wdiAgeShares: wdiAgeSharesDiagnostic,
      ageStructureSource: wppSnapshot ? wppSnapshot.metadata.source : "World Bank WDI age-share indicators",
      ageStructureYear: wppSnapshot ? Number(wppSnapshot.metadata.year) : year,
      ageStructureCoverage,
      wppCoveredCountries: wppAgeStructure?.coveredCountries ?? null,
      wppTotalCountries: wppAgeStructure?.totalCountries ?? null,
      wppPopulation: wppAgeStructure?.wppPopulation ?? null,
      sexComposition: wppAgeStructure?.sexComposition ?? null,
      birthRatePerThousand: weighted[WDI_INDICATORS.birthsPerThousand],
      crudeDeathRatePerThousand: weighted[WDI_INDICATORS.deathsPerThousand],
      netMigrationSourceValue,
      migrationInputStatus,
      gdpPerCapita2015Usd: weighted[WDI_INDICATORS.gdpPerCapita],
      laborForceParticipation: participationRate,
      energyUsePerCapita,
      co2EmissionsPerCapita: co2PerCapita,
      coverage,
      missingOptionalIndicators: [
        ...(netMigrationSourceValue === null ? ["net migration source value"] : []),
        ...(participationRate === null ? ["labor force participation"] : []),
        ...(energyUsePerCapita === null ? ["energy use per capita"] : []),
        ...(co2PerCapita === null ? ["CO2 emissions per capita"] : [])
      ]
    };
    diagnostics[region.id] = aggregates[region.id];
  }

  const totalPopulation = sum(Object.values(aggregates).map(item => item.populationBillions));
  const weightedMeanGdpPerCapita = sum(
    Object.values(aggregates).map(item => item.populationBillions * item.gdpPerCapita2015Usd)
  ) / totalPopulation;
  const weightedMeanEnergy = (() => {
    const covered = Object.values(aggregates).filter(item => item.energyUsePerCapita !== null);
    const mass = sum(covered.map(item => item.populationBillions));
    return mass > 0
      ? sum(covered.map(item => item.populationBillions * item.energyUsePerCapita)) / mass
      : null;
  })();

  const calibratedSeeds = REGION_SEEDS.map(seed => {
    const data = aggregates[seed.id];
    const population = data.populationBillions;
    const age = {
      children: population * data.ageShares.children,
      working: population * data.ageShares.working,
      older: population * data.ageShares.older
    };
    const ageBands = data.wppAgeBands
      ? buildPopulationAgeBands(data.wppAgeBands, population)
      : null;
    const crudeDeathRate = data.crudeDeathRatePerThousand;
    const rawProductivityRatio = data.gdpPerCapita2015Usd / weightedMeanGdpPerCapita;
    const migrationFallback = true;
    const participationFallback = data.laborForceParticipation === null;
    const energyFallback = data.energyUsePerCapita === null || !(weightedMeanEnergy > 0);
    return {
      ...seed,
      population,
      age,
      birthRate: data.birthRatePerThousand,
      mortalityScale: ageBands
        ? calculateAgeBandMortalityScale(ageBands, crudeDeathRate)
        : calculateMortalityScale(age, population, crudeDeathRate),
      ...(ageBands ? { ageBands } : {}),
      migrationRate: seed.migrationRate,
      participationRate: participationFallback ? (seed.participationRate ?? 0.62) : data.laborForceParticipation,
      productivity: clamp(rawProductivityRatio, 0.25, 2.75),
      energyUseScale: energyFallback ? (seed.energyUseScale ?? 1) : clamp(data.energyUsePerCapita / weightedMeanEnergy, 0.25, 4),
      calibration: {
        source: dataset.metadata.source,
        datasetId: dataset.metadata.datasetId,
        year,
        incomeLevels: data.incomeLevels,
        gdpPerCapita2015Usd: data.gdpPerCapita2015Usd,
        rawProductivityRatio,
        energyUsePerCapita: data.energyUsePerCapita,
        co2EmissionsPerCapita: data.co2EmissionsPerCapita,
        coverage: data.coverage,
        missingOptionalIndicators: data.missingOptionalIndicators,
        migrationInputStatus: data.migrationInputStatus,
        netMigrationSourceValue: data.netMigrationSourceValue,
        ageStructureSource: data.ageStructureSource,
        ageStructureYear: data.ageStructureYear,
        demographicEngine: ageBands ? "21-band male/female cohort flow" : "three-cohort synthetic flow",
        ageStructureCoverage: data.ageStructureCoverage,
        wdiAgeShares: data.wdiAgeShares,
        wppCoveredCountries: data.wppCoveredCountries,
        wppTotalCountries: data.wppTotalCountries,
        wppPopulation: data.wppPopulation,
        sexComposition: data.sexComposition,
        wppDatasetId: wppSnapshot?.metadata?.datasetId ?? null,
        wppSnapshotSha256: wppSnapshot?.metadata?.snapshotSha256 ?? null,
        wppInterimUpdate: wppSnapshot?.metadata?.interimUpdate ?? null,
        explicitSyntheticFallbacks: [
          ...(migrationFallback ? [data.migrationInputStatus] : []),
          ...(participationFallback ? ["labor force participation: retained synthetic default because source coverage was below threshold"] : []),
          ...(energyFallback ? ["energy use per capita: retained synthetic default because source coverage was below threshold"] : [])
        ]
      }
    };
  });

  return {
    regionSeeds: calibratedSeeds,
    aggregates,
    metadata: {
      source: dataset.metadata.source,
      datasetId: dataset.metadata.datasetId,
      snapshotSha256: dataset.metadata.snapshotSha256 || null,
      year,
      simulationStartYear: BASE_YEAR,
      initializationLagYears: BASE_YEAR - year,
      minCoverage,
      countryClassificationVintage: dataset.metadata.countryClassificationVintage || null,
      weightedMeanGdpPerCapita2015Usd: weightedMeanGdpPerCapita,
      weightedMeanEnergyUsePerCapita: weightedMeanEnergy,
      ageStructureSource: wppSnapshot ? wppSnapshot.metadata.source : "World Bank WDI age-share indicators",
      ageStructureYear: wppSnapshot ? Number(wppSnapshot.metadata.year) : year,
      ageStructureLagFromWdiYears: wppSnapshot ? year - Number(wppSnapshot.metadata.year) : 0,
      ageStructureLagToSimulationStartYears: BASE_YEAR - (wppSnapshot ? Number(wppSnapshot.metadata.year) : year),
      wpp: wppSnapshot ? {
        datasetId: wppSnapshot.metadata.datasetId,
        revision: wppSnapshot.metadata.revision,
        variant: wppSnapshot.metadata.variant,
        year: Number(wppSnapshot.metadata.year),
        observationStatus: wppSnapshot.metadata.observationStatus,
        referenceDate: wppSnapshot.metadata.referenceDate,
        snapshotSha256: wppSnapshot.metadata.snapshotSha256,
        interimUpdate: wppSnapshot.metadata.interimUpdate ?? { applied: false }
      } : null,
      calibratedAt: new Date().toISOString()
    },
    diagnostics
  };
}
