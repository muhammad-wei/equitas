import { stepDetailedDemography } from "./demography.js";
import { initializeRegionalAgents, settleHouseholdBalanceSheets, stepRegionalAgents } from "./agents.js";

// Equitas v0.3 — sectoral production, household distribution and fiscal feedback.
// All starting values and coefficients remain synthetic demonstration assumptions.
// They are not calibrated observations, causal estimates or forecasts.

export const BASE_YEAR = 2025;
export const END_YEAR = 2075;
export const POVERTY_CONSUMPTION_THRESHOLD = 30;

export const SECTORS = Object.freeze([
  { id: "primary", name: "Primary production & resources", share: 0.10, labor: 0.70, capital: 0.42, aiExposure: 0.34, robotExposure: 0.38, complementarity: 0.15, energy: 0.78, depreciation: 0.055 },
  { id: "manufacturing", name: "Manufacturing & construction", share: 0.24, labor: 0.54, capital: 0.68, aiExposure: 0.44, robotExposure: 0.72, complementarity: 0.18, energy: 0.92, depreciation: 0.065 },
  { id: "energy", name: "Energy & infrastructure", share: 0.13, labor: 0.46, capital: 0.78, aiExposure: 0.40, robotExposure: 0.64, complementarity: 0.20, energy: 0.66, depreciation: 0.045 },
  { id: "market", name: "Market & digital services", share: 0.32, labor: 0.66, capital: 0.48, aiExposure: 0.78, robotExposure: 0.18, complementarity: 0.32, energy: 0.42, depreciation: 0.050 },
  { id: "public", name: "Healthcare, education & public services", share: 0.21, labor: 0.82, capital: 0.34, aiExposure: 0.42, robotExposure: 0.12, complementarity: 0.42, energy: 0.35, depreciation: 0.035 }
]);

export const HOUSEHOLD_GROUPS = Object.freeze([
  { id: "lowWealth", name: "Low-wealth & vulnerable", populationShare: 0.34, wageShare: 0.14, employeeShare: 0.20, capitalShare: 0.01, mpc: 0.96 },
  { id: "workers", name: "Workers & lower-middle", populationShare: 0.34, wageShare: 0.44, employeeShare: 0.48, capitalShare: 0.05, mpc: 0.88 },
  { id: "middle", name: "Middle-income households", populationShare: 0.24, wageShare: 0.34, employeeShare: 0.27, capitalShare: 0.24, mpc: 0.76 },
  { id: "owners", name: "Capital-owning households", populationShare: 0.08, wageShare: 0.08, employeeShare: 0.05, capitalShare: 0.70, mpc: 0.48 }
]);

export const REGION_SEEDS = [
  {
    id: "advanced", name: "High-income economies", population: 1.40,
    age: { children: 0.23, working: 0.88, older: 0.29 },
    birthRate: 9.8, migrationRate: 0.35, ai: 1.12, aiAccess: 0.53,
    robots: 0.28, productivity: 1.20, prosperity: 70, inequality: 0.55,
    energy: 0.58, capitalConcentration: 0.66, laborShare: 0.57,
    description: "Synthetic high-income archetype. When calibrated, country membership follows the World Bank HIC classification captured in the uploaded snapshot; this is an income-group proxy, not a homogeneous economy."
  },
  {
    id: "industrializing", name: "Upper-middle-income economies", population: 3.85,
    age: { children: 0.95, working: 2.55, older: 0.35 },
    birthRate: 16.5, migrationRate: 0.05, ai: 1.00, aiAccess: 0.34,
    robots: 0.13, productivity: 0.95, prosperity: 48, inequality: 0.53,
    energy: 0.71, capitalConcentration: 0.59, laborShare: 0.54,
    description: "Synthetic upper-middle-income archetype. When calibrated, country membership follows the World Bank UMC classification captured in the uploaded snapshot; countries remain heterogeneous."
  },
  {
    id: "labor_abundant", name: "Low- and lower-middle-income economies", population: 2.97,
    age: { children: 1.00, working: 1.70, older: 0.27 },
    birthRate: 21.0, migrationRate: -0.10, ai: 0.78, aiAccess: 0.17,
    robots: 0.05, productivity: 0.58, prosperity: 24, inequality: 0.48,
    energy: 0.62, capitalConcentration: 0.46, laborShare: 0.58,
    description: "Synthetic lower-income archetype. When calibrated, country membership combines World Bank LMC and LIC classifications captured in the uploaded snapshot; countries remain heterogeneous."
  }
];

export const DEFAULTS = Object.freeze({
  aiGrowth: 8,
  robotics: 5,
  redistribution: 45,
  bargaining: 50,
  fertility: -0.2,
  migration: 0,
  taskSubstitution: 0.55,
  capitalTax: 26,
  inheritanceTax: 12,
  ubi: 6,
  consumptionPropensity: 78,
  publicServices: 18,
  employeeOwnership: 10,
  capitalMobility: 25,
  institutionalLag: 8,
  energyConstraint: 95,
  lobbyingIntensity: 35,
  demandFeedback: 100,
  scenario: "baseline"
});

const SCENARIOS = {
  baseline: {},
  redistribution: { redistribution: 78, bargaining: 72, capitalTax: 36, inheritanceTax: 25, ubi: 10, publicServices: 25 },
  socialized: { redistribution: 74, bargaining: 74, capitalTax: 30, employeeOwnership: 30, publicServices: 23, ubi: 8 },
  population_decline: { fertility: -1.0, migration: -1.0, publicServices: 17 },
  concentrated: { aiGrowth: 12, robotics: 9, redistribution: 15, bargaining: 20, capitalTax: 12, inheritanceTax: 5, ubi: 1, employeeOwnership: 2, capitalMobility: 75, institutionalLag: 18, lobbyingIntensity: 78 },
  shared_decline: { aiGrowth: 12, robotics: 9, fertility: -1.0, migration: -0.5, redistribution: 82, bargaining: 82, capitalTax: 34, ubi: 12, employeeOwnership: 28, publicServices: 25 },
  boycott_exit: { capitalMobility: 92, energyConstraint: 82, lobbyingIntensity: 72, capitalTax: 34, aiGrowth: 7 },
  agi_concentrated: { aiGrowth: 16, robotics: 11, capitalTax: 12, bargaining: 18, redistribution: 14, employeeOwnership: 2, capitalMobility: 80, lobbyingIntensity: 82, institutionalLag: 20 },
  agi_shared: { aiGrowth: 16, robotics: 11, capitalTax: 34, bargaining: 82, redistribution: 84, employeeOwnership: 34, ubi: 12, publicServices: 26, capitalMobility: 25 },
  energy_constraints: { energyConstraint: 62, aiGrowth: 8, robotics: 4, publicServices: 16 },
  policy_capture: { lobbyingIntensity: 88, capitalMobility: 70, institutionalLag: 20, capitalTax: 18, bargaining: 28 },
  underconsumption: { consumptionPropensity: 56, ubi: 1, employeeOwnership: 3, bargaining: 25, redistribution: 18, demandFeedback: 130 },
  strong_demand: { consumptionPropensity: 92, ubi: 8, demandFeedback: 145 },
  weak_demand: { consumptionPropensity: 74, ubi: 4, demandFeedback: 35 }
};

export const SCENARIO_IDS = Object.freeze(Object.keys(SCENARIOS));

export function scenarioConfig(name) {
  return { ...DEFAULTS, ...(SCENARIOS[name] || {}), scenario: SCENARIOS[name] ? name : "baseline" };
}

const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
const sum = (items, selector = x => x) => items.reduce((total, item) => total + selector(item), 0);
const mean = (items, selector) => items.length ? sum(items, selector) / items.length : 0;
const weightedMean = (items, selector, weight = item => item.population) =>
  sum(items, item => selector(item) * weight(item)) / Math.max(1e-12, sum(items, weight));
const sumAge = age => age.children + age.working + age.older;
const safeRatio = (n, d, fallback = 0) => d > 0 ? n / d : fallback;

function weightedMedian(groups, valueKey, weightKey) {
  const ordered = [...groups].sort((a, b) => a[valueKey] - b[valueKey]);
  const halfWeight = sum(ordered, group => group[weightKey]) / 2;
  let accumulated = 0;
  for (const group of ordered) {
    accumulated += group[weightKey];
    if (accumulated >= halfWeight) return group[valueKey];
  }
  return ordered.at(-1)?.[valueKey] ?? 0;
}

function bottomShareAverage(groups, valueKey, weightKey, targetShare = 0.2) {
  const ordered = [...groups].sort((a, b) => a[valueKey] - b[valueKey]);
  let remaining = targetShare;
  let total = 0;
  for (const group of ordered) {
    const take = Math.min(remaining, group[weightKey]);
    total += take * group[valueKey];
    remaining -= take;
    if (remaining <= 1e-12) break;
  }
  return total / targetShare;
}

function stepDemography(region, fertilityAdjustment, migrationAdjustment) {
  if (Array.isArray(region.ageBands)) {
    return stepDetailedDemography(region, fertilityAdjustment, migrationAdjustment);
  }
  const age = region.age;
  const birthsPerThousand = Math.max(4, region.birthRate + fertilityAdjustment);
  const births = region.population * birthsPerThousand / 1000;
  const mortalityScale = Number.isFinite(region.mortalityScale) ? region.mortalityScale : 1;
  const childDeaths = age.children * 0.00035 * mortalityScale;
  const workingDeaths = age.working * 0.0017 * mortalityScale;
  const olderDeaths = age.older * 0.045 * mortalityScale;
  const childToWork = age.children / 15;
  const workToOlder = age.working / 50;
  const netMigration = region.population * (region.migrationRate + migrationAdjustment) / 1000;
  const nextAge = {
    children: Math.max(0, age.children + births - childDeaths - childToWork + netMigration * 0.18),
    working: Math.max(0, age.working + childToWork - workingDeaths - workToOlder + netMigration * 0.72),
    older: Math.max(0, age.older + workToOlder - olderDeaths + netMigration * 0.10)
  };
  return {
    age: nextAge,
    population: sumAge(nextAge),
    births,
    deaths: childDeaths + workingDeaths + olderDeaths,
    netMigration
  };
}

function createInitialRegions(config, regionSeeds = REGION_SEEDS) {
  return regionSeeds.map(seed => {
    const totalLaborWeight = sum(SECTORS, sector => sector.share * sector.labor);
    const sectors = SECTORS.map(def => {
      const baseOutput = seed.population * 100 * def.share;
      const initialCapital = baseOutput * 2.65;
      // Allocate the initial labor force across sectors so that baseline sectoral
      // staffing sums to the modeled employed labor supply, rather than creating
      // a structural unemployment shock at model initialization.
      const initialWorkers = seed.age.working * 0.62 * (def.share * def.labor) / totalLaborWeight;
      return {
        ...def,
        baseOutput,
        baseCapital: initialCapital,
        capitalStock: initialCapital,
        baseWorkers: initialWorkers,
        laborDemand: initialWorkers,
        output: baseOutput,
        adoption: clamp(seed.robots * (0.72 + def.robotExposure * 0.45)),
        technicalFeasibility: clamp(seed.aiAccess * def.aiExposure + seed.robots * def.robotExposure + 0.08, 0.02, 0.9),
        utilization: 0.82,
        energyUse: baseOutput * def.energy * (seed.energyUseScale ?? 1),
        energyScale: seed.energyUseScale ?? 1
      };
    });
    const region = {
      ...seed,
      age: { ...seed.age },
      ageBands: seed.ageBands?.map(band => ({ ...band })) ?? null,
      sectors,
      debt: seed.population * 100 * 0.58,
      capitalTaxEffective: config.capitalTax,
      unionDensity: config.bargaining / 100,
      publicServicesCoverage: config.publicServices / 30
    };
    region.agents = initializeRegionalAgents(region, sectors, HOUSEHOLD_GROUPS);
    return region;
  });
}

function accountHouseholds(region, config, accounts) {
  const householdAgents = region.agents?.households ?? [];
  const groupBalanceSheets = new Map(HOUSEHOLD_GROUPS.map(group => {
    const members = householdAgents.filter(household => household.groupId === group.id);
    const avg = (selector, fallback = 0) => members.length
      ? weightedMean(members, selector, household => household.populationWeight)
      : fallback;
    const liquidAssets = avg(household => household.liquidAssets ?? 0);
    const housingAssets = avg(household => household.housingAssets ?? 0);
    const housingDebt = avg(household => household.housingDebt ?? 0);
    const consumerDebt = avg(household => household.consumerDebt ?? 0);
    const totalAssets = liquidAssets + housingAssets;
    const totalDebt = housingDebt + consumerDebt;
    return [group.id, {
      liquidAssets, housingAssets, housingDebt, consumerDebt, totalAssets, totalDebt,
      netWorth: totalAssets - totalDebt,
      interestIncome: avg(household => (household.liquidAssets ?? 0) * (household.depositRate ?? 0.018)),
      interestExpense: avg(household =>
        (household.housingDebt ?? 0) * (household.mortgageRate ?? 0.052) +
        (household.consumerDebt ?? 0) * (household.consumerDebtRate ?? 0.082)
      )
    }];
  }));
  const wageShares = HOUSEHOLD_GROUPS.map(group => {
    const matchedShare = accounts.groupLaborIncomeShares?.[group.id];
    return Number.isFinite(matchedShare) ? matchedShare : group.wageShare;
  });
  const employeeShares = HOUSEHOLD_GROUPS.map(group => group.employeeShare);
  const totalWealthWeight = sum(HOUSEHOLD_GROUPS, group =>
    group.populationShare * Math.max(0.02, groupBalanceSheets.get(group.id).netWorth + 0.20)
  );
  const capitalShares = HOUSEHOLD_GROUPS.map(group => {
    const wealthWeight = group.populationShare *
      Math.max(0.02, groupBalanceSheets.get(group.id).netWorth + 0.20);
    return group.capitalShare * 0.80 + (wealthWeight / Math.max(0.001, totalWealthWeight)) * 0.20;
  });
  const population = Math.max(0.001, region.population);
  const publicFundIncome = accounts.publicFundIncome;
  const ubiBudget = accounts.gdp * config.ubi / 100;
  const ubiPerPerson = ubiBudget / population;
  const effectiveTax = clamp(region.capitalTaxEffective / 100, 0, 0.75);
  const laborTax = accounts.laborIncome * 0.12;
  const capitalTax = accounts.privateCapitalIncome * effectiveTax;
  const inheritanceTax = accounts.privateCapitalIncome * 0.018 * config.inheritanceTax / 100;
  const resourceTax = accounts.gdp * (0.006 + accounts.automation * 0.008);
  const otherTax = accounts.gdp * 0.075;
  const governmentRevenue = laborTax + capitalTax + inheritanceTax + resourceTax + otherTax + publicFundIncome;
  const pensionBudget = accounts.gdp * clamp(region.age.older / population * 0.24, 0.015, 0.12);
  const serviceBudget = accounts.gdp * config.publicServices / 100;
  const infrastructureBudget = accounts.gdp * 0.045;
  const debtService = region.debt * 0.028;
  const governmentExpenditure = ubiBudget + pensionBudget + serviceBudget + infrastructureBudget + debtService;
  const fiscalBalance = governmentRevenue - governmentExpenditure;

  const taxByGroup = HOUSEHOLD_GROUPS.map((_, i) =>
    laborTax * wageShares[i] + capitalTax * capitalShares[i] + inheritanceTax * capitalShares[i]
  );
  const households = HOUSEHOLD_GROUPS.map((group, i) => {
    const balance = groupBalanceSheets.get(group.id);
    const groupLabor = accounts.laborIncome * wageShares[i];
    const groupEmployee = accounts.employeeIncome * employeeShares[i];
    const groupPrivateCapital = accounts.privateCapitalIncome * capitalShares[i];
    const grossIncome = groupLabor + groupEmployee + groupPrivateCapital;
    const tax = taxByGroup[i];
    const groupPopulation = population * group.populationShare;
    const incomePerPerson = grossIncome / groupPopulation;
    const taxPerPerson = tax / groupPopulation;
    const interestIncome = balance.interestIncome;
    const interestExpense = balance.interestExpense;
    const disposableIncomeBeforeInterest = Math.max(0, incomePerPerson - taxPerPerson + ubiPerPerson);
    const disposableIncome = Math.max(0, disposableIncomeBeforeInterest + interestIncome - interestExpense);
    const debtToAssets = safeRatio(balance.totalDebt, balance.totalAssets, 0);
    const netWorthShare = safeRatio(balance.netWorth, balance.totalAssets, 0);
    const baseMpc = clamp(config.consumptionPropensity / 100 * (group.mpc / 0.78), 0.25, 0.99);
    const mpc = clamp(baseMpc + debtToAssets * 0.025 - Math.max(0, netWorthShare) * 0.01, 0.25, 0.99);
    const consumption = disposableIncome * mpc;
    return {
      id: group.id, name: group.name, populationShare: group.populationShare,
      incomeIndex: incomePerPerson + interestIncome, earnedIncomeIndex: incomePerPerson,
      disposableIncomeBeforeInterest, disposableIncomeIndex: disposableIncome,
      consumptionIndex: consumption, mpc, taxPerPerson, ubiPerPerson,
      interestIncome, interestExpense,
      liquidAssets: balance.liquidAssets, housingAssets: balance.housingAssets,
      totalAssets: balance.totalAssets, housingDebt: balance.housingDebt,
      consumerDebt: balance.consumerDebt, totalDebt: balance.totalDebt,
      netWorth: balance.netWorth, debtToAssets,
      employmentRate: accounts.groupEmploymentRates?.[group.id] ?? 1,
      laborIncomeShare: wageShares[i], capitalIncomeShare: capitalShares[i],
      wageIndex: accounts.groupWageIndices?.[group.id] ?? 0,
      serviceAccess: clamp(config.publicServices / 30 * (group.populationShare > 0.3 ? 1.12 : 0.9))
    };
  });

  const meanConsumption = sum(households, h => h.consumptionIndex * h.populationShare);
  const medianConsumption = weightedMedian(households, "consumptionIndex", "populationShare");
  const bottom20Consumption = bottomShareAverage(households, "consumptionIndex", "populationShare");
  const meanIncome = sum(households, h => h.incomeIndex * h.populationShare);
  const topIncome = households.find(h => h.id === "owners")?.incomeIndex || 0;
  const topIncomeShare = safeRatio(topIncome * 0.08, meanIncome, 0);
  const povertyThreshold = POVERTY_CONSUMPTION_THRESHOLD;
  const povertyRate = sum(households.filter(h => h.consumptionIndex < povertyThreshold), h => h.populationShare);
  // Headcount is threshold-based and can plateau with four representative groups.
  // Poverty gap captures the depth of shortfall continuously in each model year.
  const povertyGap = sum(households, household =>
    Math.max(0, povertyThreshold - household.consumptionIndex) /
    povertyThreshold * household.populationShare
  );
  const inequality = clamp(0.18 + topIncomeShare * 0.55 + safeRatio(topIncome, Math.max(1, meanIncome), 0) * 0.04, 0.1, 0.9);
  const serviceCoverage = clamp(config.publicServices / 30);
  const householdConsumption = meanConsumption * population;
  const governmentConsumption = serviceBudget;
  const demandMultiplier = clamp(config.demandFeedback / 100, 0.1, 2);
  const preInvestmentDemand = householdConsumption + governmentConsumption;
  const capacityUtilization = clamp(
    (preInvestmentDemand / Math.max(0.001, accounts.gdp)) * (0.82 + demandMultiplier * 0.18),
    0.38,
    1.12
  );
  const investmentRate = clamp(0.17 + (capacityUtilization - 0.82) * 0.18 * demandMultiplier, 0.06, 0.32);
  const investment = accounts.gdp * investmentRate;
  const aggregateDemand = preInvestmentDemand + investment;
  const debtNext = Math.max(0, region.debt - fiscalBalance);
  const debtToGDP = safeRatio(debtNext, Math.max(0.001, accounts.gdp), 0);
  const serviceSatisfaction = clamp(serviceCoverage * (0.74 + (1 - povertyRate) * 0.26));
  const welfareIndex = clamp(
    0.46 * medianConsumption / 70 + 0.23 * bottom20Consumption / 55 +
    0.18 * serviceSatisfaction + 0.13 * (1 - povertyRate), 0, 1
  );
  return {
    households, meanConsumption, medianConsumption, bottom20Consumption, meanIncome,
    topIncomeShare, povertyRate, povertyGap, povertyThreshold, inequality, serviceCoverage, serviceSatisfaction,
    capacityUtilization, investmentRate, investment, aggregateDemand,
    governmentRevenue, governmentExpenditure, fiscalBalance, debtNext, debtToGDP,
    welfareIndex, householdConsumption, governmentConsumption,
    householdInterestIncome: sum(households, household => household.interestIncome * household.populationShare),
    householdInterestExpense: sum(households, household => household.interestExpense * household.populationShare),
    householdSavings: sum(households, household =>
      (household.disposableIncomeIndex - household.consumptionIndex) * household.populationShare
    ),
    taxes: { labor: laborTax, capital: capitalTax, inheritance: inheritanceTax, resource: resourceTax, other: otherTax, publicFund: publicFundIncome },
    expenditure: { ubi: ubiBudget, pensions: pensionBudget, publicServices: serviceBudget, infrastructure: infrastructureBudget, debtService }
  };
}

function calculateRegion(region, config, annualFlows) {
  const population = Math.max(0.001, region.population);
  const workingAgeShare = region.age.working / population;
  const dependencyRatio = safeRatio(region.age.children + region.age.older, region.age.working, 0);
  const baseLaborSupply = region.age.working * (region.participationRate ?? 0.62);
  let laborSupply = baseLaborSupply;
  const capability = clamp((region.ai - 0.8) / 18, 0.02, 1);
  const aiAccessTarget = clamp(
    0.10 + capability * 0.46 + (config.redistribution / 100) * 0.14 -
    region.capitalConcentration * 0.13 + (config.publicServices / 100) * 0.12
  );
  const aiAccess = clamp(region.aiAccess + (aiAccessTarget - region.aiAccess) * 0.055);
  const sectorPotential = [];
  for (const sector of region.sectors) {
    const feasibility = clamp(
      0.10 + capability * sector.aiExposure * 0.72 +
      region.robots * sector.robotExposure * 0.36,
      0.02,
      0.96
    );
    const energyCostDrag = (1 - config.energyConstraint / 100) * sector.energy * 0.7;
    const wageSaving = sector.labor * (0.35 + region.productivity * 0.05);
    const automationEconomics = clamp(
      0.30 + wageSaving * 0.55 + feasibility * 0.38 -
      sector.capital * 0.17 - energyCostDrag,
      0.05,
      0.98
    );
    const adoptionTarget = clamp(feasibility * automationEconomics * (0.60 + aiAccess * 0.38));
    const diffusion = clamp(config.robotics / 100 * (0.55 + feasibility) + 0.008, 0.005, 0.22);
    const adoption = clamp(sector.adoption + (adoptionTarget - sector.adoption) * diffusion);
    sectorPotential.push({ sector, feasibility, adoption });
  }

  const agentStep = stepRegionalAgents(region.agents, {
    config,
    sectors: sectorPotential,
    aiAccess,
    energyAvailability: region.energyAvailability ?? 1,
    laborSupply: baseLaborSupply,
    capacityUtilization: region.capacityUtilization ?? 0.82,
    legitimacy: (region.legitimacy ?? 62) / 100,
    inequality: region.inequality ?? 0.5,
    unemploymentRate: region.unemploymentRate ?? 0,
    energyAvailability: region.energyAvailability ?? 1
  });
  const agentAggregates = agentStep.aggregates;
  for (const item of sectorPotential) {
    const sectorFirms = agentStep.state.firms.filter(firm => firm.sectorId === item.sector.id);
    const firmAdoption = weightedMean(sectorFirms, firm => firm.automation, firm => firm.marketShare);
    item.adoption = clamp(item.adoption * 0.72 + firmAdoption * 0.28);
    item.firmProductivity = weightedMean(sectorFirms, firm => firm.productivity, firm => firm.marketShare);
  }
  laborSupply *= 0.92 + agentAggregates.laborParticipation * 0.08;
  const automation = mean(sectorPotential, item => item.adoption * item.sector.share);
  const unionDensity = clamp(
    (region.unionDensity + (config.bargaining / 100 - region.unionDensity) / Math.max(2, config.institutionalLag)) * 0.82 +
    agentAggregates.bargainingPower * 0.18
  );
  const employeeOwnership = clamp(config.employeeOwnership / 100, 0, 0.55);
  const publicOwnership = clamp(0.04 + config.redistribution / 100 * 0.14, 0.02, 0.30);
  const privateOwnership = clamp(1 - employeeOwnership - publicOwnership, 0, 1);
  const laborShareTarget = clamp(
    0.56 - automation * config.taskSubstitution * (1 - unionDensity) * 0.42 -
    region.capitalConcentration * 0.045 +
    unionDensity * 0.12 + employeeOwnership * 0.12 +
    config.redistribution / 100 * 0.035,
    0.28,
    0.78
  );
  const laborShare = clamp(region.laborShare + (laborShareTarget - region.laborShare) * 0.10, 0.22, 0.82);
  const capitalConcentrationTarget = clamp(
    0.46 + automation * (1 - employeeOwnership - publicOwnership) * 0.35 +
    Math.max(config.lobbyingIntensity / 100, agentAggregates.lobbyingPressure) * 0.16 -
    agentAggregates.capitalExitPressure * 0.025 -
    config.redistribution / 100 * 0.18 -
    unionDensity * 0.07 -
    config.capitalTax / 100 * 0.08 -
    config.capitalMobility / 100 * 0.035,
    0.18,
    0.88
  );
  const capitalConcentration = clamp(region.capitalConcentration + (capitalConcentrationTarget - region.capitalConcentration) * 0.045);

  const expectedWorkers = sum(sectorPotential, item => {
    const sector = item.sector;
    const market = agentStep.laborMarket.sectors[sector.id];
    const demandRatio = clamp(market?.demandRatio ?? 0, 0, 1.12);
    sector.laborDemand = sector.baseWorkers * demandRatio;
    sector.employmentRatio = clamp(market?.employmentRate ?? 0);
    sector.laborFulfillmentRate = clamp(market?.fulfillmentRate ?? 1);
    sector.vacancyRate = clamp(market?.vacancyRate ?? 0);
    item.laborMarket = market;
    return sector.laborDemand;
  });
  const employed = Math.min(
    laborSupply,
    sum(sectorPotential, item => item.sector.baseWorkers * item.sector.employmentRatio)
  );
  const employmentRate = clamp(safeRatio(employed, laborSupply, 1));
  const wageIndexFactor = clamp(agentAggregates.workerWageIndex / 0.62, 0.85, 1.15);
  const effectiveLaborShare = clamp(laborShare * employmentRate * wageIndexFactor, 0.08, 0.82);
  const sectorOutput = [];
  let preliminaryEnergyDemand = 0;
  for (const item of sectorPotential) {
    const sector = item.sector;
    const laborRatio = clamp(sector.laborFulfillmentRate, 0.55, 1);
    const capitalRatio = Math.max(0.25, safeRatio(sector.capitalStock, sector.baseCapital, 1));
    const automationBoost = 1 + item.adoption * aiAccess * (0.08 + sector.complementarity * 0.18);
    const output = sector.baseOutput *
      Math.pow(Math.max(0.45, region.productivity), 0.62) *
      Math.pow(capitalRatio, 0.20) *
      Math.pow(laborRatio, 0.32) *
      Math.pow(Math.max(0.5, item.firmProductivity ?? 1), 0.15) *
      automationBoost;
    const energyUse = output * sector.energy * (sector.energyScale ?? 1) * (1 + item.adoption * 0.16);
    preliminaryEnergyDemand += energyUse;
    sectorOutput.push({
      sector, output, energyUse, adoption: item.adoption, feasibility: item.feasibility,
      employmentRate: sector.employmentRatio,
      laborFulfillmentRate: sector.laborFulfillmentRate,
      vacancyRate: sector.vacancyRate
    });
  }

  const baselineOutput = sum(region.sectors, sector => sector.baseOutput);
  const energySupply = baselineOutput * (0.62 * config.energyConstraint / 100) *
    (1 + Math.max(0, region.productivity - 1) * 0.12);
  const energyAvailability = clamp(energySupply / Math.max(0.001, preliminaryEnergyDemand), 0.48, 1.04);
  for (const item of sectorOutput) {
    item.output *= energyAvailability;
    item.energyUse *= energyAvailability;
    item.sector.output = item.output;
    item.sector.energyUse = item.energyUse;
    item.sector.adoption = item.adoption;
    item.sector.technicalFeasibility = item.feasibility;
    item.sector.utilization = clamp(safeRatio(item.output, item.sector.baseOutput * Math.pow(Math.max(0.45, region.productivity), 0.62), 0.8), 0.2, 1.2);
  }

  const gdp = sum(sectorOutput, item => item.output);
  const energyDemand = sum(sectorOutput, item => item.energyUse);
  const energyPressure = clamp(safeRatio(energyDemand, energySupply, 1), 0, 2) / 2;
  const automationSurplus = gdp * automation * 0.11;
  const employeeIncome = automationSurplus * employeeOwnership;
  const publicFundIncome = automationSurplus * publicOwnership;
  const privateCapitalIncome = automationSurplus * privateOwnership + gdp * Math.max(0, 1 - effectiveLaborShare) * 0.40;
  const laborIncome = gdp * effectiveLaborShare;
  const accounts = {
    gdp, automation, laborIncome, employeeIncome, publicFundIncome, privateCapitalIncome,
    groupLaborIncomeShares: agentStep.laborMarket.groupLaborIncomeShares,
    groupEmploymentRates: agentStep.laborMarket.groupEmploymentRates,
    groupWageIndices: agentStep.laborMarket.groupWageIndices
  };
  const agentConfig = { ...config, consumptionPropensity: clamp(config.consumptionPropensity * agentAggregates.householdMpc / 0.78, 20, 110) };
  const householdAccounts = accountHouseholds(region, agentConfig, accounts);
  const householdSettlement = settleHouseholdBalanceSheets(
    agentStep.state.households, householdAccounts.households,
    { creditCapacity: agentAggregates.creditCapacity }
  );
  householdAccounts.households = householdAccounts.households.map(group => ({
    ...group, ...(householdSettlement.groups[group.id] ?? {})
  }));
  const householdFinance = householdSettlement.summary;
  const settledFinancialInstitution = {
    ...agentStep.state.financialInstitution,
    householdLoanBook: householdFinance.averageDebt * population,
    householdLoanOriginations: householdFinance.averageMortgageOriginations * population,
    householdLoanRepayments: householdFinance.averagePrincipalRepayment * population
  };
  const settledAgents = {
    ...agentStep.state, households: householdSettlement.households,
    financialInstitution: settledFinancialInstitution
  };
  const outputPerCapita = safeRatio(gdp, population, 0);
  const productivityGrowth = clamp(
    0.006 +
    config.aiGrowth / 100 * aiAccess * 0.075 +
    automation * 0.009 +
    (householdAccounts.capacityUtilization - 0.82) * 0.006 +
    config.publicServices / 100 * 0.004 -
    (1 - energyAvailability) * 0.008,
    -0.008,
    0.045
  );
  const nextProductivity = region.productivity * (1 + productivityGrowth);
  const sectorInvestment = householdAccounts.investment * (0.75 + agentAggregates.creditCapacity * 0.25);
  for (const item of sectorOutput) {
    const allocation = item.output / Math.max(0.001, gdp);
    item.sector.capitalStock = Math.max(
      0.001,
      item.sector.capitalStock * (1 - item.sector.depreciation) + sectorInvestment * allocation
    );
  }

  const inequality = householdAccounts.inequality;
  const prosperity = clamp(householdAccounts.medianConsumption / 65 * 50, 0, 100);
  const outputIndex = safeRatio(gdp, population * 100, 0);
  return {
    ...region,
    agents: settledAgents,
    laborMarket: agentStep.laborMarket,
    firmFinance: agentStep.firmFinance,
    householdFinance,
    agentAggregates,
    age: { ...region.age },
    ageBands: region.ageBands?.map(band => ({ ...band })) ?? null,
    population,
    ai: region.ai,
    aiAccess,
    robots: automation,
    taskAutomation: automation,
    productivity: nextProductivity,
    laborDemand: expectedWorkers,
    laborSupply,
    employed,
    employmentRatio: employmentRate,
    unemploymentRate: 1 - employmentRate,
    dependencyRatio,
    workingAgeShare,
    outputIndex,
    perCapitaOutput: outputPerCapita,
    capitalConcentration,
    laborShare: effectiveLaborShare,
    laborShareTarget: laborShare,
    inequality,
    prosperity,
    energy: energyPressure,
    energyDemand,
    energySupply,
    energyAvailability: clamp(energyAvailability),
    gdp,
    gdpPerCapita: outputPerCapita,
    medianConsumption: householdAccounts.medianConsumption,
    medianConsumptionIndex: householdAccounts.medianConsumption / 65 * 100,
    meanConsumption: householdAccounts.meanConsumption,
    bottom20Consumption: householdAccounts.bottom20Consumption,
    povertyRate: householdAccounts.povertyRate,
    povertyGap: householdAccounts.povertyGap,
    povertyThreshold: householdAccounts.povertyThreshold,
    topIncomeShare: householdAccounts.topIncomeShare,
    capitalIncomeShare: safeRatio(privateCapitalIncome + employeeIncome + publicFundIncome, gdp, 0),
    profitShare: safeRatio(privateCapitalIncome + employeeIncome, gdp, 0),
    employeeOwnership: employeeOwnership * 100,
    publicOwnership: publicOwnership * 100,
    privateOwnership: privateOwnership * 100,
    investment: sectorInvestment,
    aggregateDemand: householdAccounts.aggregateDemand,
    capacityUtilization: householdAccounts.capacityUtilization,
    governmentRevenue: householdAccounts.governmentRevenue,
    governmentExpenditure: householdAccounts.governmentExpenditure,
    fiscalBalance: householdAccounts.fiscalBalance,
    debt: householdAccounts.debtNext,
    debtToGDP: householdAccounts.debtToGDP,
    redistribution: config.redistribution,
    bargaining: unionDensity * 100,
    unionDensity: unionDensity * 100,
    legitimacy: 0,
    demand: householdAccounts.capacityUtilization * 100,
    publicServicesCoverage: clamp(config.publicServices / 30),
    sectors: sectorOutput.map(item => ({
      // Carry sector definitions and state forward; dropping these fields would
      // make later-year adoption and production calculations undefined.
      ...item.sector,
      id: item.sector.id,
      name: item.sector.name,
      adoption: item.adoption,
      output: item.output,
      outputShare: safeRatio(item.output, gdp, 0),
      laborDemand: item.sector.laborDemand,
      employmentRate: item.employmentRate,
      laborFulfillmentRate: item.laborFulfillmentRate,
      vacancyRate: item.vacancyRate,
      automationAdoption: item.adoption,
      technicalFeasibility: item.feasibility,
      energyUse: item.energyUse,
      capitalStock: item.sector.capitalStock,
      utilization: item.sector.utilization
    })),
    households: householdAccounts.households,
    accounts: {
      laborIncome,
      employeeIncome,
      privateCapitalIncome,
      publicFundIncome,
      automationSurplus,
      taxes: householdAccounts.taxes,
      expenditure: householdAccounts.expenditure,
      householdInterestIncome: householdAccounts.householdInterestIncome,
      householdInterestExpense: householdAccounts.householdInterestExpense,
      householdSavings: householdAccounts.householdSavings,
      fiscalBalance: householdAccounts.fiscalBalance
    },
    annualBirths: annualFlows.births,
    annualDeaths: annualFlows.deaths,
    netMigration: annualFlows.netMigration,
    _next: { productivity: nextProductivity, investment: sectorInvestment }
  };
}

export function runSimulation(inputConfig = DEFAULTS, options = {}) {
  const config = { ...DEFAULTS, ...inputConfig };
  const rows = [];
  let regions = createInitialRegions(config, options.regionSeeds ?? REGION_SEEDS);
  let redistribution = config.redistribution / 100;
  let unionDensity = config.bargaining / 100;
  let legitimacy = 0.62;
  let demandIndex = 0.72;

  for (let year = BASE_YEAR; year <= END_YEAR; year++) {
    const annualFlows = { births: 0, deaths: 0, netMigration: 0 };
    if (year > BASE_YEAR) {
      const pressure = clamp(
        (mean(regions, r => r.inequality) - 0.42) * 0.76 +
        (mean(regions, r => r.robots) - 0.16) * 0.46 +
        (1 - legitimacy) * 0.32 +
        (0.58 - mean(regions, r => r.prosperity) / 100) * 0.25,
        0,
        1
      );
      const capture = clamp(config.lobbyingIntensity / 100 * 0.55 + config.capitalMobility / 100 * 0.25);
      const targetRedistribution = clamp(0.18 + pressure * 0.72 - capture * 0.30);
      const policyChangeProbability = weightedMean(
        regions,
        region => region.agentAggregates?.policyChangeProbability ?? 0.5
      );
      const policyImplementationProbability = weightedMean(
        regions,
        region => region.agentAggregates?.policyImplementationProbability ?? 0.55
      );
      const effectivePolicyResponse = policyChangeProbability * policyImplementationProbability;
      redistribution += (targetRedistribution - redistribution) /
        Math.max(3, config.institutionalLag) * effectivePolicyResponse;
      const targetUnion = clamp(config.bargaining / 100 + pressure * 0.16 - capture * 0.08);
      unionDensity += (targetUnion - unionDensity) /
        Math.max(3, config.institutionalLag * 1.2) * effectivePolicyResponse;
      const governmentLegitimacy = weightedMean(
        regions,
        region => region.agentAggregates?.governmentLegitimacy ?? 0.62
      );
      legitimacy = clamp(
        legitimacy +
        (mean(regions, r => r.prosperity) / 100 - mean(regions, r => r.inequality) * 0.42 - legitimacy) * 0.035 +
        (redistribution - 0.42) * 0.003 +
        (governmentLegitimacy - legitimacy) * 0.012
      );
      demandIndex = clamp(
        demandIndex +
        (mean(regions, r => r.medianConsumption || 45) / 65 - mean(regions, r => r.inequality) * 0.28 - demandIndex) *
        0.04 * config.demandFeedback / 100
      );

      regions = regions.map((region, index) => {
        const demographics = stepDemography(region, config.fertility, config.migration);
        annualFlows.births += demographics.births;
        annualFlows.deaths += demographics.deaths;
        annualFlows.netMigration += demographics.netMigration;
        const updated = {
          ...region,
          age: demographics.age,
          ageBands: demographics.ageBands ?? region.ageBands,
          population: demographics.population,
          ai: region.ai * (1 + config.aiGrowth / 100 * [1.0, 0.88, 1.12][index] * clamp(config.energyConstraint / 100, 0.45, 1.05)),
          unionDensity,
          capitalTaxEffective: clamp(
            region.capitalTaxEffective + (
              config.capitalTax + redistribution * 9 - config.capitalMobility * 0.025 - region.capitalTaxEffective
            ) / Math.max(2, config.institutionalLag) *
            (region.agentAggregates?.policyImplementationProbability ?? 0.55),
            0,
            65
          ),
          debt: region.debt,
          publicServicesCoverage: clamp(config.publicServices / 30)
        };
        const result = calculateRegion(updated, config, {
          births: demographics.births,
          deaths: demographics.deaths,
          netMigration: demographics.netMigration
        });
        result.legitimacy = legitimacy * 100;
        result.redistribution = redistribution * 100;
        result.bargaining = unionDensity * 100;
        result.demand = demandIndex * 100;
        result.birthRate = clamp(region.birthRate + (config.publicServices / 100 - 0.6) * 0.08, 5, 30);
        result.migrationRate = region.migrationRate;
        return result;
      });
    } else {
      regions = regions.map(region => {
        const initial = calculateRegion(region, config, annualFlows);
        initial.legitimacy = legitimacy * 100;
        initial.redistribution = redistribution * 100;
        initial.bargaining = unionDensity * 100;
        initial.demand = demandIndex * 100;
        return initial;
      });
    }

    const population = sum(regions, r => r.population);
    const gdp = sum(regions, r => r.gdp);
    const row = {
      year,
      population,
      gdp,
      gdpPerCapita: safeRatio(gdp, population, 0),
      medianConsumption: weightedMedian(
        regions.map(r => ({ value: r.medianConsumption, weight: r.population })),
        "value",
        "weight"
      ),
      medianConsumptionIndex: weightedMedian(
        regions.map(r => ({ value: r.medianConsumptionIndex, weight: r.population })),
        "value",
        "weight"
      ),
      bottom20Consumption: weightedMean(regions, r => r.bottom20Consumption),
      povertyRate: weightedMean(regions, r => r.povertyRate),
      povertyGap: weightedMean(regions, r => r.povertyGap),
      povertyThreshold: weightedMean(regions, r => r.povertyThreshold),
      employmentRate: weightedMean(regions, r => r.employmentRatio),
      unemploymentRate: weightedMean(regions, r => r.unemploymentRate),
      ai: weightedMean(regions, r => r.ai),
      aiAccess: weightedMean(regions, r => r.aiAccess),
      robots: weightedMean(regions, r => r.robots),
      taskAutomation: weightedMean(regions, r => r.taskAutomation),
      productivity: weightedMean(regions, r => r.productivity),
      prosperity: weightedMean(regions, r => r.prosperity),
      inequality: weightedMean(regions, r => r.inequality),
      laborShare: weightedMean(regions, r => r.laborShare),
      capitalIncomeShare: weightedMean(regions, r => r.capitalIncomeShare),
      profitShare: weightedMean(regions, r => r.profitShare),
      capitalConcentration: weightedMean(regions, r => r.capitalConcentration),
      dependencyRatio: weightedMean(regions, r => r.dependencyRatio),
      redistribution: redistribution * 100,
      bargaining: unionDensity * 100,
      legitimacy: legitimacy * 100,
      demand: demandIndex * 100,
      investment: sum(regions, r => r.investment),
      aggregateDemand: sum(regions, r => r.aggregateDemand),
      fiscalBalance: sum(regions, r => r.fiscalBalance),
      governmentRevenue: sum(regions, r => r.governmentRevenue),
      governmentExpenditure: sum(regions, r => r.governmentExpenditure),
      debtToGDP: safeRatio(sum(regions, r => r.debt), gdp, 0),
      energyDemand: sum(regions, r => r.energyDemand),
      energySupply: sum(regions, r => r.energySupply),
      energyPressure: weightedMean(regions, r => r.energy),
      flows: annualFlows,
      regions: regions.map(region => ({
        ...region,
        age: { ...region.age },
        sectors: region.sectors.map(sector => ({ ...sector })),
        households: region.households.map(group => ({ ...group })),
        laborMarket: region.laborMarket ? {
          ...region.laborMarket,
          sectors: { ...region.laborMarket.sectors },
          groupEmploymentRates: { ...region.laborMarket.groupEmploymentRates },
          groupLaborIncomeShares: { ...region.laborMarket.groupLaborIncomeShares },
          groupWageIndices: { ...region.laborMarket.groupWageIndices },
          groupJobToJobTransitionRates: { ...region.laborMarket.groupJobToJobTransitionRates },
          groupCrossSectorTransitionRates: { ...region.laborMarket.groupCrossSectorTransitionRates },
          crossSectorFlows: { ...region.laborMarket.crossSectorFlows }
        } : null,
        agentSummary: region.agentAggregates ? { ...region.agentAggregates } : null
      }))
    };
    rows.push(row);
    regions = regions.map(region => ({
      ...region,
      aiAccess: region.aiAccess,
      ai: region.ai,
      robots: region.robots,
      productivity: region.productivity,
      capitalTaxEffective: region.capitalTaxEffective,
      unionDensity,
      debt: region.debt,
      sectors: region.sectors.map(sector => ({ ...sector }))
    }));
  }
  return rows;
}

export function getLayerValue(region, layer) {
  return ({
    population: clamp(region.population / 5),
    ai: clamp((region.ai - 0.8) / 18),
    robotics: clamp(region.robots),
    prosperity: clamp(region.medianConsumptionIndex / 150),
    inequality: clamp(region.inequality),
    energy: clamp(region.energy),
    age: clamp(region.dependencyRatio / 1.2),
    productivity: clamp((region.productivity - 0.8) / 3.2)
  })[layer] ?? 0;
}
