// Five-year, sex-disaggregated cohort accounting used when UN WPP age-sex data are loaded.
// Cohort transition and mortality schedules are explicit model assumptions, not UN forecasts.

export const AGE_BAND_STARTS = Object.freeze([
  ...Array.from({ length: 20 }, (_, index) => index * 5),
  100
]);

const BASE_MORTALITY_BY_AGE = Object.freeze({
  0: 0.0018,
  5: 0.00025,
  10: 0.00015,
  15: 0.00025,
  20: 0.00030,
  25: 0.00035,
  30: 0.00045,
  35: 0.00060,
  40: 0.00085,
  45: 0.00120,
  50: 0.00180,
  55: 0.00270,
  60: 0.00420,
  65: 0.00650,
  70: 0.01050,
  75: 0.01700,
  80: 0.02800,
  85: 0.04500,
  90: 0.07200,
  95: 0.11000,
  100: 0.16000
});

const SEX_MORTALITY_FACTOR = Object.freeze({ male: 1.12, female: 0.88 });
const MALE_SHARE_AT_BIRTH = 0.512;
const clampNonNegative = value => Math.max(0, value);
const sum = values => values.reduce((total, value) => total + value, 0);
const bandPopulation = band => band.male + band.female;

function baseMortalityRate(ageGroupStart, sex) {
  const ageRate = BASE_MORTALITY_BY_AGE[ageGroupStart];
  if (!Number.isFinite(ageRate) || !SEX_MORTALITY_FACTOR[sex]) {
    throw new Error("Unsupported age band or sex in demographic schedule.");
  }
  return ageRate * SEX_MORTALITY_FACTOR[sex];
}

/** Scale a complete WPP age/sex profile so it reconciles exactly to WDI population. */
export function buildPopulationAgeBands(sourceBands, targetPopulation) {
  if (!Array.isArray(sourceBands) || sourceBands.length !== AGE_BAND_STARTS.length) {
    throw new Error("A complete 21-band WPP age/sex profile is required.");
  }
  if (!Number.isFinite(targetPopulation) || targetPopulation <= 0) {
    throw new Error("Target population must be a positive finite number.");
  }
  const byAge = new Map();
  for (const row of sourceBands) {
    const ageGroupStart = Number(row.ageGroupStart);
    const male = Number(row.male);
    const female = Number(row.female);
    const total = Number(row.total ?? male + female);
    if (!AGE_BAND_STARTS.includes(ageGroupStart) || byAge.has(ageGroupStart)) {
      throw new Error("WPP profile contains an invalid or duplicate age band.");
    }
    if (![male, female, total].every(Number.isFinite) || male < 0 || female < 0 || total < 0 ||
        Math.abs(male + female - total) > Math.max(1, total * 0.0001)) {
      throw new Error("WPP profile contains invalid or unreconciled sex-specific population values.");
    }
    byAge.set(ageGroupStart, { ageGroupStart, male, female, total });
  }
  if (AGE_BAND_STARTS.some(age => !byAge.has(age))) {
    throw new Error("WPP profile is missing one or more five-year age bands.");
  }
  const sourcePopulation = sum([...byAge.values()].map(row => row.total));
  if (!(sourcePopulation > 0)) throw new Error("WPP age/sex profile has no population.");
  const scale = targetPopulation / sourcePopulation;
  return AGE_BAND_STARTS.map(ageGroupStart => {
    const row = byAge.get(ageGroupStart);
    const male = row.male * scale;
    const female = row.female * scale;
    return { ageGroupStart, male, female, total: male + female };
  });
}

/** Fit one transparent scalar to the source crude death rate at initialization. */
export function calculateAgeBandMortalityScale(ageBands, targetDeathsPerThousand) {
  if (!Array.isArray(ageBands) || ageBands.length !== AGE_BAND_STARTS.length ||
      !Number.isFinite(targetDeathsPerThousand) || targetDeathsPerThousand < 0) {
    throw new Error("A complete age profile and non-negative crude death rate are required.");
  }
  let population = 0;
  let baselineDeaths = 0;
  for (const band of ageBands) {
    const male = Number(band.male);
    const female = Number(band.female);
    if (![male, female].every(Number.isFinite) || male < 0 || female < 0) {
      throw new Error("Age/sex population values must be finite and non-negative.");
    }
    population += male + female;
    baselineDeaths += male * baseMortalityRate(Number(band.ageGroupStart), "male");
    baselineDeaths += female * baseMortalityRate(Number(band.ageGroupStart), "female");
  }
  if (!(population > 0) || !(baselineDeaths > 0)) {
    throw new Error("Cannot calibrate mortality from an empty age/sex profile.");
  }
  if (targetDeathsPerThousand === 0) return 0;
  const targetDeaths = population * targetDeathsPerThousand / 1000;
  return Math.max(0.01, Math.min(10, targetDeaths / baselineDeaths));
}

/** Aggregate detailed age bands into the model's labor/dependency age groups. */
export function summarizeAgeBands(ageBands) {
  const age = { children: 0, working: 0, older: 0 };
  for (const band of ageBands) {
    const population = bandPopulation(band);
    if (band.ageGroupStart < 15) age.children += population;
    else if (band.ageGroupStart < 65) age.working += population;
    else age.older += population;
  }
  return { age, population: age.children + age.working + age.older };
}

/**
 * Advance a five-year age/sex profile by one year. Each five-year band is treated
 * as uniformly distributed, so one fifth of survivors moves to the next band.
 * Net migration is allocated in proportion to the pre-step age/sex profile.
 */
export function stepDetailedDemography(region, fertilityAdjustment, migrationAdjustment) {
  const ageBands = region.ageBands;
  if (!Array.isArray(ageBands) || ageBands.length !== AGE_BAND_STARTS.length) {
    throw new Error("Detailed demographic stepping requires 21 age bands.");
  }
  const population = sum(ageBands.map(bandPopulation));
  if (!(population > 0)) throw new Error("Cannot advance an empty age/sex population.");

  const birthsPerThousand = Math.max(4, Number(region.birthRate) + Number(fertilityAdjustment));
  const births = population * birthsPerThousand / 1000;
  const mortalityScale = Number.isFinite(region.mortalityScale) ? Math.max(0, region.mortalityScale) : 1;
  const netMigration = population * (Number(region.migrationRate || 0) + Number(migrationAdjustment || 0)) / 1000;
  const next = AGE_BAND_STARTS.map(ageGroupStart => ({ ageGroupStart, male: 0, female: 0, total: 0 }));
  let deaths = 0;

  for (let index = 0; index < ageBands.length; index++) {
    const band = ageBands[index];
    const maleDeaths = Math.min(band.male,
      band.male * baseMortalityRate(band.ageGroupStart, "male") * mortalityScale);
    const femaleDeaths = Math.min(band.female,
      band.female * baseMortalityRate(band.ageGroupStart, "female") * mortalityScale);
    deaths += maleDeaths + femaleDeaths;
    const maleSurvivors = band.male - maleDeaths;
    const femaleSurvivors = band.female - femaleDeaths;
    const maleAging = index === ageBands.length - 1 ? 0 : maleSurvivors / 5;
    const femaleAging = index === ageBands.length - 1 ? 0 : femaleSurvivors / 5;
    next[index].male += maleSurvivors - maleAging;
    next[index].female += femaleSurvivors - femaleAging;
    if (index < ageBands.length - 1) {
      next[index + 1].male += maleAging;
      next[index + 1].female += femaleAging;
    }
  }

  next[0].male += births * MALE_SHARE_AT_BIRTH;
  next[0].female += births * (1 - MALE_SHARE_AT_BIRTH);

  for (let index = 0; index < ageBands.length; index++) {
    const source = ageBands[index];
    const sourceTotal = bandPopulation(source);
    if (!(sourceTotal > 0)) continue;
    const allocatedMigration = netMigration * sourceTotal / population;
    next[index].male += allocatedMigration * source.male / sourceTotal;
    next[index].female += allocatedMigration * source.female / sourceTotal;
    next[index].male = clampNonNegative(next[index].male);
    next[index].female = clampNonNegative(next[index].female);
  }

  for (const band of next) band.total = bandPopulation(band);
  const summary = summarizeAgeBands(next);
  return {
    age: summary.age,
    ageBands: next,
    population: summary.population,
    births,
    deaths,
    netMigration
  };
}
