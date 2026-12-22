import { REGION_SEEDS } from "./simulation.js";
import { INCOME_LEVEL_TO_ARCHETYPE, WDI_INDICATORS, validateWdiSnapshot } from "./calibration.js";

const clampNonNegative = value => Math.max(0, value);
const sum = values => values.reduce((total, value) => total + value, 0);

const ARCHETYPE_NAMES = Object.freeze(
  Object.fromEntries(REGION_SEEDS.map(seed => [seed.id, seed.name]))
);

function indexObservations(dataset) {
  const index = new Map();
  for (const row of dataset.observations) {
    if (row.value === null) continue;
    const value = Number(row.value);
    if (Number.isFinite(value)) {
      index.set([row.iso3, Number(row.year), row.indicator].join("|"), value);
    }
  }
  return index;
}

function readValue(index, iso3, year, indicator) {
  const value = index.get([iso3, year, indicator].join("|"));
  return Number.isFinite(value) ? value : null;
}

function collectPopulation(countries, index, year) {
  const populationByCountry = new Map();
  let total = 0;
  let found = 0;
  for (const country of countries) {
    const value = readValue(index, country.iso3, year, WDI_INDICATORS.population);
    if (value !== null && value > 0) {
      populationByCountry.set(country.iso3, value);
      total += value;
      found++;
    }
  }
  const countryCoverage = countries.length ? found / countries.length : 0;
  return { populationByCountry, total, found, countryCoverage };
}

function weightedRate(countries, index, year, indicator, populationByCountry, totalPopulation, minCoverage, label) {
  let weightedTotal = 0;
  let coveredPopulation = 0;
  for (const country of countries) {
    const population = populationByCountry.get(country.iso3) || 0;
    const value = readValue(index, country.iso3, year, indicator);
    if (population > 0 && value !== null && value >= 0 && value <= 100) {
      weightedTotal += value * population;
      coveredPopulation += population;
    }
  }
  const coverage = totalPopulation > 0 ? coveredPopulation / totalPopulation : 0;
  if (coverage < minCoverage || !(coveredPopulation > 0)) {
    throw new Error(
      label + " coverage in " + year + " is " + (coverage * 100).toFixed(1) +
      "%; the historical backtest requires at least " + (minCoverage * 100).toFixed(0) + "%."
    );
  }
  return { value: weightedTotal / coveredPopulation, coverage };
}

function initialAgeStructure(countries, index, year, populationByCountry, totalPopulation, minCoverage, label) {
  const indicators = [
    WDI_INDICATORS.childrenShare,
    WDI_INDICATORS.workingAgeShare,
    WDI_INDICATORS.olderShare
  ];
  const shares = [];
  const coverages = [];
  for (const indicator of indicators) {
    let weightedTotal = 0;
    let coveredPopulation = 0;
    for (const country of countries) {
      const population = populationByCountry.get(country.iso3) || 0;
      const share = readValue(index, country.iso3, year, indicator);
      if (population > 0 && share !== null && share >= 0 && share <= 100) {
        weightedTotal += share * population;
        coveredPopulation += population;
      }
    }
    const coverage = totalPopulation > 0 ? coveredPopulation / totalPopulation : 0;
    if (coverage < minCoverage || !(coveredPopulation > 0)) {
      throw new Error(
        label + " age-share coverage in " + year + " is " + (coverage * 100).toFixed(1) +
        "%; the historical backtest requires at least " + (minCoverage * 100).toFixed(0) + "%."
      );
    }
    shares.push(weightedTotal / coveredPopulation / 100);
    coverages.push(coverage);
  }
  const shareTotal = sum(shares);
  if (Math.abs(shareTotal - 1) > 0.025) {
    throw new Error(label + " age shares in " + year + " sum to " + (shareTotal * 100).toFixed(2) +
      "%; they must reconcile within 2.5 percentage points.");
  }
  const normalized = shares.map(value => value / shareTotal);
  return {
    age: {
      children: totalPopulation * normalized[0],
      working: totalPopulation * normalized[1],
      older: totalPopulation * normalized[2]
    },
    coverage: Math.min(...coverages),
    rawShares: { children: shares[0], working: shares[1], older: shares[2] }
  };
}

function advanceDemography(age, population, birthRate, deathRate) {
  const births = population * birthRate / 1000;
  const rawDeaths =
    age.children * 0.00035 +
    age.working * 0.0017 +
    age.older * 0.045;
  const targetDeaths = population * deathRate / 1000;
  const mortalityScale = rawDeaths > 0 ? targetDeaths / rawDeaths : 0;
  const childDeaths = Math.min(age.children, age.children * 0.00035 * mortalityScale);
  const workingDeaths = Math.min(age.working, age.working * 0.0017 * mortalityScale);
  const olderDeaths = Math.min(age.older, age.older * 0.045 * mortalityScale);
  const childToWorking = age.children / 15;
  const workingToOlder = age.working / 50;
  const nextAge = {
    children: clampNonNegative(age.children + births - childDeaths - childToWorking),
    working: clampNonNegative(age.working + childToWorking - workingDeaths - workingToOlder),
    older: clampNonNegative(age.older + workingToOlder - olderDeaths)
  };
  return {
    age: nextAge,
    population: sum(Object.values(nextAge)),
    births,
    deaths: childDeaths + workingDeaths + olderDeaths
  };
}

/**
 * Retrospective demographic-only check of WDI population change.
 *
 * The projection is initialized from observed age shares and population in the
 * first year. It then uses observed annual crude birth/death rates for each
 * preceding year. No migration flow is added. The difference from observed
 * population is reported as a combined migration/statistical-revision residual.
 *
 * Country membership follows the snapshot's current income classification
 * throughout the historical period; this is a comparability limitation, not
 * a reconstruction of historical income groups.
 */
export function runHistoricalDemographicBacktest(dataset, options = {}) {
  validateWdiSnapshot(dataset);
  const metadataRange = dataset.metadata.yearRange || {};
  const dataFrom = Number(metadataRange.from);
  const dataTo = Number(metadataRange.to);
  const fromYear = Number(options.fromYear ?? dataFrom);
  const toYear = Number(options.toYear ?? Math.min(dataTo, 2024));
  const minCoverage = Number(options.minCoverage ?? 0.8);
  const minimumYears = Number(options.minimumYears ?? 5);

  if (!Number.isInteger(fromYear) || !Number.isInteger(toYear) ||
      fromYear < 1960 || toYear > 2024 || toYear <= fromYear) {
    throw new Error("Historical backtest requires an increasing integer year range ending no later than 2024.");
  }
  if (fromYear < dataFrom || toYear > dataTo) {
    throw new Error("Requested historical backtest range is outside the WDI snapshot year range.");
  }
  if (toYear - fromYear < minimumYears) {
    throw new Error("Historical backtest needs at least " + minimumYears +
      " years between its starting and ending observations; the snapshot spans only " + (toYear - fromYear) + ".");
  }
  if (!(minCoverage > 0 && minCoverage <= 1)) {
    throw new Error("minCoverage must be greater than 0 and no greater than 1.");
  }

  const index = indexObservations(dataset);
  const countryGroups = Object.fromEntries(
    Object.keys(INCOME_LEVEL_TO_ARCHETYPE).map(code => [code, []])
  );
  for (const country of dataset.countries) {
    const code = country.incomeLevel?.id;
    if (countryGroups[code]) countryGroups[code].push(country);
  }

  const archetypes = REGION_SEEDS.map(seed => {
    const incomeCodes = Object.keys(INCOME_LEVEL_TO_ARCHETYPE)
      .filter(code => INCOME_LEVEL_TO_ARCHETYPE[code] === seed.id);
    const countries = incomeCodes.flatMap(code => countryGroups[code]);
    if (!countries.length) {
      throw new Error(seed.name + " has no countries in the WDI snapshot's income classification.");
    }

    const initialPopulation = collectPopulation(countries, index, fromYear);
    if (!(initialPopulation.total > 0) || initialPopulation.countryCoverage < minCoverage) {
      throw new Error(
        seed.name + " population coverage in " + fromYear + " is " +
        (initialPopulation.countryCoverage * 100).toFixed(1) +
        "% (" + initialPopulation.found + "/" + countries.length + " countries); minimum is " +
        (minCoverage * 100).toFixed(0) + "%."
      );
    }
    const initialAge = initialAgeStructure(
      countries, index, fromYear, initialPopulation.populationByCountry,
      initialPopulation.total, minCoverage, seed.name
    );
    let projectedPopulation = initialPopulation.total;
    let projectedAge = initialAge.age;
    const annual = [{
      year: fromYear,
      observedPopulation: initialPopulation.total,
      projectedPopulation,
      residualPopulation: 0,
      projectedErrorPercent: 0,
      birthRatePerThousand: null,
      deathRatePerThousand: null,
      populationCoverage: initialPopulation.countryCoverage,
      ageShareCoverage: initialAge.coverage
    }];
    const absoluteErrors = [];

    for (let year = fromYear + 1; year <= toYear; year++) {
      const rateYear = year - 1;
      const previousObserved = collectPopulation(countries, index, rateYear);
      if (!(previousObserved.total > 0) || previousObserved.countryCoverage < minCoverage) {
        throw new Error(
          seed.name + " population coverage in " + rateYear + " is " +
          (previousObserved.countryCoverage * 100).toFixed(1) +
          "%; minimum is " + (minCoverage * 100).toFixed(0) + "%."
        );
      }
      const births = weightedRate(
        countries, index, rateYear, WDI_INDICATORS.birthsPerThousand,
        previousObserved.populationByCountry, previousObserved.total, minCoverage,
        seed.name + " crude birth-rate"
      );
      const deaths = weightedRate(
        countries, index, rateYear, WDI_INDICATORS.deathsPerThousand,
        previousObserved.populationByCountry, previousObserved.total, minCoverage,
        seed.name + " crude death-rate"
      );
      const observed = collectPopulation(countries, index, year);
      if (!(observed.total > 0) || observed.countryCoverage < minCoverage) {
        throw new Error(
          seed.name + " population coverage in " + year + " is " +
          (observed.countryCoverage * 100).toFixed(1) +
          "%; minimum is " + (minCoverage * 100).toFixed(0) + "%."
        );
      }

      const advanced = advanceDemography(
        projectedAge, projectedPopulation, births.value, deaths.value
      );
      projectedAge = advanced.age;
      projectedPopulation = advanced.population;
      const residualPopulation = observed.total - projectedPopulation;
      const projectedErrorPercent = -residualPopulation / observed.total * 100;
      absoluteErrors.push(Math.abs(projectedErrorPercent));
      annual.push({
        year,
        observedPopulation: observed.total,
        projectedPopulation,
        residualPopulation,
        residualRatePerThousand: projectedPopulation > 0
          ? residualPopulation / projectedPopulation * 1000
          : null,
        projectedErrorPercent,
        birthRatePerThousand: births.value,
        deathRatePerThousand: deaths.value,
        birthRateCoverage: births.coverage,
        deathRateCoverage: deaths.coverage,
        populationCoverage: observed.countryCoverage,
        ageShareCoverage: null
      });
    }

    const meanAbsoluteErrorPercent = absoluteErrors.length
      ? sum(absoluteErrors) / absoluteErrors.length
      : 0;
    const rootMeanSquaredErrorPercent = absoluteErrors.length
      ? Math.sqrt(sum(absoluteErrors.map(value => value * value)) / absoluteErrors.length)
      : 0;
    const maxAbsoluteErrorPercent = absoluteErrors.length ? Math.max(...absoluteErrors) : 0;
    const final = annual.at(-1);
    return {
      regionId: seed.id,
      label: seed.name,
      incomeLevels: incomeCodes,
      countryCount: countries.length,
      startYear: fromYear,
      endYear: toYear,
      startPopulation: initialPopulation.total,
      finalObservedPopulation: final.observedPopulation,
      finalProjectedPopulation: final.projectedPopulation,
      finalProjectedErrorPercent: final.projectedErrorPercent,
      meanAbsoluteErrorPercent,
      rootMeanSquaredErrorPercent,
      maxAbsoluteErrorPercent,
      annual
    };
  });

  return {
    source: dataset.metadata.source,
    datasetId: dataset.metadata.datasetId || null,
    classificationVintage: dataset.metadata.countryClassificationVintage || null,
    fromYear,
    toYear,
    minCoverage,
    migrationTreatment: "No migration is added. Observed minus projected population is a combined migration and statistical-revision residual.",
    rateTiming: "Observed birth and death rates from year t-1 advance the projection from year t-1 to year t.",
    regions: archetypes,
    overall: {
      meanAbsoluteErrorPercent: sum(archetypes.map(region => region.meanAbsoluteErrorPercent)) / archetypes.length,
      maxAbsoluteErrorPercent: Math.max(...archetypes.map(region => region.maxAbsoluteErrorPercent))
    }
  };
}
