// Equitas v0.2 — transparent synthetic demonstration model.
// The demographic accounting is cohort-based. This remains uncalibrated and is not a forecast.
export const BASE_YEAR = 2025;
export const END_YEAR = 2075;

const REGION_SEEDS = [
  {
    id: "asia", name: "Asia-Pacific", population: 4.78,
    age: { children: 1.15, working: 3.25, older: 0.38 },
    birthRate: 14.2, migrationRate: 0.15, ai: 1.00, aiAccess: 0.34,
    robots: 0.12, productivity: 1.00, prosperity: 50, inequality: 0.58,
    energy: 0.66, capitalConcentration: 0.62, laborShare: 0.54,
    description: "A broad synthetic macro-region. Country-level demographic and institutional differences are not represented."
  },
  {
    id: "europe", name: "Europe & Africa", population: 2.05,
    age: { children: 0.49, working: 1.31, older: 0.25 },
    birthRate: 12.0, migrationRate: 0.25, ai: 0.96, aiAccess: 0.39,
    robots: 0.15, productivity: 1.04, prosperity: 54, inequality: 0.49,
    energy: 0.59, capitalConcentration: 0.52, laborShare: 0.57,
    description: "A deliberately aggregated region spanning very different age structures, income levels and institutional systems."
  },
  {
    id: "americas", name: "Americas", population: 1.39,
    age: { children: 0.31, working: 0.91, older: 0.17 },
    birthRate: 14.5, migrationRate: 0.35, ai: 1.08, aiAccess: 0.43,
    robots: 0.17, productivity: 1.08, prosperity: 58, inequality: 0.61,
    energy: 0.72, capitalConcentration: 0.68, laborShare: 0.51,
    description: "A broad macro-region with substantial variation in productive capacity, migration, access and wealth concentration."
  }
];

export const DEFAULTS = Object.freeze({
  aiGrowth: 8, robotics: 5, redistribution: 45, bargaining: 50,
  fertility: -0.2, migration: 0, taskSubstitution: 0.55, scenario: "baseline"
});

export function scenarioConfig(name) {
  const presets = {
    baseline: { redistribution: 45, bargaining: 50, aiGrowth: 8, robotics: 5 },
    shared: { redistribution: 82, bargaining: 78, aiGrowth: 9, robotics: 7 },
    concentrated: { redistribution: 15, bargaining: 22, aiGrowth: 12, robotics: 10 },
    services: { redistribution: 72, bargaining: 58, aiGrowth: 8, robotics: 5 }
  };
  return { ...DEFAULTS, ...(presets[name] || presets.baseline), scenario: name };
}

const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const mean = (items, selector) => items.reduce((sum, item) => sum + selector(item), 0) / items.length;
const sumAge = age => age.children + age.working + age.older;

function stepDemography(region, fertilityAdjustment, migrationAdjustment) {
  const age = region.age;
  const birthsPerThousand = Math.max(4, region.birthRate + fertilityAdjustment);
  const births = region.population * birthsPerThousand / 1000;
  // One fifteenth of children age into the working-age cohort each year;
  // one fiftieth of working-age people age into the older cohort.
  const childDeaths = age.children * 0.00035;
  const workingDeaths = age.working * 0.0017;
  const olderDeaths = age.older * 0.045;
  const childToWork = age.children / 15;
  const workToOlder = age.working / 50;
  const netMigration = region.population * (region.migrationRate + migrationAdjustment) / 1000;
  const nextAge = {
    children: Math.max(0, age.children + births - childDeaths - childToWork + netMigration * 0.18),
    working: Math.max(0, age.working + childToWork - workingDeaths - workToOlder + netMigration * 0.72),
    older: Math.max(0, age.older + workToOlder - olderDeaths + netMigration * 0.10)
  };
  return { age: nextAge, population: sumAge(nextAge), births, deaths: childDeaths + workingDeaths + olderDeaths, netMigration };
}

export function runSimulation(config = DEFAULTS) {
  const rows = [];
  let regions = REGION_SEEDS.map(region => ({ ...region, age: { ...region.age } }));
  let legitimacy = 0.62;
  let redistribution = config.redistribution / 100;
  let bargaining = config.bargaining / 100;
  let demand = 0.62;

  for (let year = BASE_YEAR; year <= END_YEAR; year++) {
    let annualFlows = { births: 0, deaths: 0, netMigration: 0 };
    if (year > BASE_YEAR) {
      const avgAutomation = mean(regions, r => r.robots);
      const avgInequality = mean(regions, r => r.inequality);
      const avgProsperity = mean(regions, r => r.prosperity);
      const politicalPressure = clamp(
        (avgInequality - 0.40) * 0.72 +
        (avgAutomation - 0.12) * 0.52 +
        (1 - legitimacy) * 0.30 +
        (0.60 - avgProsperity / 100) * 0.22
      );
      const captureDrag = config.scenario === "concentrated" ? 0.62 : config.scenario === "shared" ? 0.12 : 0.32;
      const policyTarget = clamp(0.16 + politicalPressure * 0.72 - captureDrag * 0.27 + (config.scenario === "services" ? 0.22 : 0));
      redistribution += (policyTarget - redistribution) * 0.035;
      const bargainingTarget = clamp(0.16 + politicalPressure * 0.54 + (config.scenario === "shared" ? 0.20 : 0));
      bargaining += (bargainingTarget - bargaining) * 0.025;

      regions = regions.map((r, index) => {
        const regionalFactor = [1.00, 0.88, 1.12][index];
        const aiGrowth = config.aiGrowth / 100 * regionalFactor;
        const robotAdoption = config.robotics / 100 * regionalFactor;
        const ai = r.ai * (1 + aiGrowth);
        // AI access is distinct from frontier capability; affordability and institutions matter.
        const accessTarget = clamp(0.16 + (ai - 0.8) / 5 + redistribution * 0.12 - r.capitalConcentration * 0.08);
        const aiAccess = clamp(r.aiAccess + (accessTarget - r.aiAccess) * 0.045);
        const robots = clamp(r.robots + robotAdoption * (1 - r.robots) * (0.72 + aiAccess * 0.30));
        const taskAutomation = clamp(robots * 0.62 + aiAccess * 0.38);
        const productivityGrowth = 0.010 + aiGrowth * 0.30 + robotAdoption * 0.18;
        const productivity = r.productivity * (1 + productivityGrowth);
        const demographics = stepDemography(r, config.fertility, config.migration);
        annualFlows.births += demographics.births;
        annualFlows.deaths += demographics.deaths;
        annualFlows.netMigration += demographics.netMigration;

        const ownershipShock = config.scenario === "concentrated" ? 0.0028 : 0.0012;
        const capitalConcentration = clamp(
          r.capitalConcentration + taskAutomation * ownershipShock -
          redistribution * 0.0038 - bargaining * 0.0022
        );
        const laborShare = clamp(
          r.laborShare + (bargaining * 0.0032 + redistribution * 0.0015) -
          taskAutomation * (1 - bargaining) * 0.0022
        );
        const inequality = clamp(
          r.inequality + (capitalConcentration - 0.5) * 0.0035 -
          redistribution * 0.0030 - bargaining * 0.0020
        );
        const workingAgeShare = demographics.age.working / demographics.population;
        const dependencyRatio = (demographics.age.children + demographics.age.older) / Math.max(0.001, demographics.age.working);
        const laborSupply = demographics.age.working * 0.62;
        const laborDemand = laborSupply * (1 - taskAutomation * config.taskSubstitution * 0.46) *
          (1 + productivityGrowth * 0.45);
        const employmentRatio = clamp(laborDemand / Math.max(0.001, laborSupply));
        const effectiveLabor = laborSupply * employmentRatio;
        const outputIndex = productivity * (0.68 + effectiveLabor / Math.max(0.001, REGION_SEEDS[index].age.working * 0.62) * 0.32);
        const perCapitaOutput = outputIndex / Math.max(0.25, demographics.population / REGION_SEEDS[index].population);
        const prosperity = clamp(
          r.prosperity / 100 +
          (perCapitaOutput - r.productivity) * 0.10 +
          (laborShare - 0.5) * 0.012 +
          redistribution * 0.0022 -
          inequality * 0.0018,
          0.05, 0.98
        ) * 100;
        const energy = clamp(
          r.energy + robots * 0.0011 + aiGrowth * 0.018 -
          productivityGrowth * 0.42
        );
        return {
          ...r, age: demographics.age, population: demographics.population,
          ai, aiAccess, robots, taskAutomation, productivity, laborDemand,
          laborSupply, employmentRatio, dependencyRatio, workingAgeShare,
          outputIndex, perCapitaOutput, capitalConcentration, laborShare,
          inequality, prosperity, energy,
          annualBirths: demographics.births, annualDeaths: demographics.deaths,
          netMigration: demographics.netMigration
        };
      });
      const updatedInequality = mean(regions, r => r.inequality);
      const updatedProsperity = mean(regions, r => r.prosperity);
      demand = clamp(demand + (updatedProsperity / 100 - updatedInequality * 0.35 - demand) * 0.04);
      legitimacy = clamp(legitimacy + (updatedProsperity / 100 - updatedInequality * 0.45 - legitimacy) * 0.035 + (redistribution - 0.4) * 0.003);
    } else {
      regions = regions.map(r => ({
        ...r,
        taskAutomation: r.robots * 0.62 + r.aiAccess * 0.38,
        laborSupply: r.age.working * 0.62,
        laborDemand: r.age.working * 0.62,
        employmentRatio: 1,
        dependencyRatio: (r.age.children + r.age.older) / r.age.working,
        workingAgeShare: r.age.working / r.population,
        outputIndex: r.productivity,
        perCapitaOutput: r.productivity,
        annualBirths: 0, annualDeaths: 0, netMigration: 0
      }));
    }

    const population = regions.reduce((s, r) => s + r.population, 0);
    const row = {
      year, population,
      ai: mean(regions, r => r.ai),
      aiAccess: mean(regions, r => r.aiAccess),
      robots: mean(regions, r => r.robots),
      taskAutomation: mean(regions, r => r.taskAutomation),
      productivity: mean(regions, r => r.productivity),
      prosperity: mean(regions, r => r.prosperity),
      inequality: mean(regions, r => r.inequality),
      laborShare: mean(regions, r => r.laborShare),
      capitalConcentration: mean(regions, r => r.capitalConcentration),
      dependencyRatio: mean(regions, r => r.dependencyRatio),
      redistribution: redistribution * 100,
      bargaining: bargaining * 100,
      legitimacy: legitimacy * 100,
      demand: demand * 100,
      flows: annualFlows,
      regions: regions.map(r => ({ ...r, age: { ...r.age } }))
    };
    rows.push(row);
  }
  return rows;
}

export function getLayerValue(region, layer) {
  return ({
    population: clamp(region.population / 5),
    ai: clamp((region.ai - 0.8) / 3.2),
    robotics: clamp(region.robots),
    prosperity: clamp(region.prosperity / 100),
    inequality: clamp(region.inequality),
    energy: clamp(region.energy),
    age: clamp(region.dependencyRatio / 1.2),
    productivity: clamp((region.productivity - 0.8) / 3.2)
  })[layer] ?? 0;
}
