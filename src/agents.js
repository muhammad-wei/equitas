// Deterministic, bounded-rational agent layer for the Equitas hybrid SD-ABM prototype.
// Agent counts are representative computational actors, not observed population counts.
// All behavioral coefficients are explicit synthetic assumptions pending calibration.

import {
  TASK_FAMILIES, TASK_KEYS, getOccupationProfile,
  calculateTaskExposure, calculateTaskDisplacement, evaluateOccupationTransition
} from "./task-model.js";

const clamp = (value, min = 0, max = 1) =>
  Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const safeRatio = (numerator, denominator, fallback = 0) =>
  denominator > 0 ? numerator / denominator : fallback;
const sum = (items, selector = item => item) =>
  items.reduce((total, item) => total + selector(item), 0);
const weightedMean = (items, value, weight) => {
  const totalWeight = items.reduce((total, item) => total + Math.max(0, weight(item)), 0);
  return totalWeight > 0
    ? items.reduce((total, item) => total + value(item) * Math.max(0, weight(item)), 0) / totalWeight
    : 0;
};



function buildSectorMobilitySignals(firms, sectors) {
  const signals = new Map();
  for (const sector of sectors) {
    const active = firms.filter(firm => firm.sectorId === sector.id && firm.active !== false);
    const demand = weightedMean(active, firm => firm.laborDemand ?? 0.92, firm => firm.marketShare);
    const vacancy = weightedMean(active, firm => firm.vacancyRate ?? 0, firm => firm.marketShare);
    const wage = weightedMean(active, firm => firm.wageOffer ?? 0.9, firm => firm.marketShare);
    signals.set(sector.id, {
      demand: clamp(0.70 * ((demand - 0.18) / (1.12 - 0.18)) + 0.30 * vacancy),
      wage: clamp((wage - 0.55) / (1.65 - 0.55)),
      rawLaborDemand: demand,
      vacancy
    });
  }
  return signals;
}

function applyCrossSectorMobility(workers, firms, sectors) {
  const sectorSignals = buildSectorMobilitySignals(firms, sectors);
  const workerByGroupSector = new Map(workers.map(worker => [
    `${worker.groupId}::${worker.sectorId}`, worker
  ]));
  const originalMass = new Map(workers.map(worker => [worker.id, Math.max(0, worker.populationWeight)]));
  const outflowByWorker = new Map();
  const inflowByWorker = new Map();
  const flowRecords = [];

  for (const worker of workers) {
    const mass = originalMass.get(worker.id) ?? 0;
    if (mass <= 1e-10 || sectors.length < 2) continue;
    const sourceProfile = getOccupationProfile(worker.sectorId);
    const sourceSignal = sectorSignals.get(worker.sectorId);
    if (!sourceSignal) continue;

    let best = null;
    for (const destinationSector of sectors) {
      if (destinationSector.id === worker.sectorId) continue;
      const destinationWorker = workerByGroupSector.get(
        `${worker.groupId}::${destinationSector.id}`
      );
      const destinationSignal = sectorSignals.get(destinationSector.id);
      if (!destinationWorker || !destinationSignal || destinationSignal.rawLaborDemand <= 0) continue;

      const destinationProfile = getOccupationProfile(destinationSector.id);
      const evaluation = evaluateOccupationTransition(sourceProfile, destinationProfile, {
        skillProfile: worker.skillProfile,
        retrainingAccess: worker.retrainingAccess,
        employment: worker.employment,
        automationPressure: worker.displacement ?? 0,
        sourceDemand: sourceSignal.demand,
        destinationDemand: destinationSignal.demand,
        sourceWage: sourceSignal.wage,
        destinationWage: destinationSignal.wage
      });
      if (!evaluation.eligible || evaluation.annualTransitionRate <= 0) continue;
      const rank = evaluation.netAdvantage + evaluation.readiness * 0.08;
      if (!best || rank > best.rank) best = { destinationSector, destinationWorker, evaluation, rank };
    }

    if (!best) continue;
    const movedMass = Math.min(mass * best.evaluation.annualTransitionRate, mass * 0.05);
    if (movedMass <= 1e-10) continue;
    outflowByWorker.set(worker.id, (outflowByWorker.get(worker.id) ?? 0) + movedMass);
    inflowByWorker.set(
      best.destinationWorker.id,
      (inflowByWorker.get(best.destinationWorker.id) ?? 0) + movedMass
    );
    flowRecords.push({
      sourceWorkerId: worker.id,
      destinationWorkerId: best.destinationWorker.id,
      groupId: worker.groupId,
      sourceSectorId: worker.sectorId,
      destinationSectorId: best.destinationSector.id,
      mass: movedMass,
      transitionCost: best.evaluation.transitionCost,
      transferableSkillFit: best.evaluation.transferableSkillFit
    });
  }

  const incomingSkills = new Map();
  const incomingSecurity = new Map();
  const incomingSearch = new Map();
  const incomingCosts = new Map();
  const flowsByDestination = new Map();
  for (const flow of flowRecords) {
    const source = workers.find(worker => worker.id === flow.sourceWorkerId);
    if (!source) continue;
    const skills = incomingSkills.get(flow.destinationWorkerId) ??
      Object.fromEntries(TASK_KEYS.map(key => [key, 0]));
    for (const key of TASK_KEYS) {
      const priorSkill = clamp(source.skillProfile?.[key] ?? source.skill ?? 0);
      const acquiredSkill = clamp(
        priorSkill * (1 - flow.transitionCost * 0.16) +
        source.retrainingAccess * flow.transitionCost * (1 - priorSkill) * 0.08
      );
      skills[key] += acquiredSkill * flow.mass;
    }
    incomingSkills.set(flow.destinationWorkerId, skills);
    incomingSecurity.set(flow.destinationWorkerId,
      (incomingSecurity.get(flow.destinationWorkerId) ?? 0) +
      clamp(source.jobSecurity * 0.72) * flow.mass);
    incomingSearch.set(flow.destinationWorkerId,
      (incomingSearch.get(flow.destinationWorkerId) ?? 0) +
      Math.max(0.62, source.searchIntensity ?? 0.62) * flow.mass);
    incomingCosts.set(flow.destinationWorkerId,
      (incomingCosts.get(flow.destinationWorkerId) ?? 0) + flow.transitionCost * flow.mass);
    const originFlows = flowsByDestination.get(flow.destinationWorkerId) ?? {};
    originFlows[flow.sourceSectorId] = (originFlows[flow.sourceSectorId] ?? 0) + flow.mass;
    flowsByDestination.set(flow.destinationWorkerId, originFlows);
  }

  const workersAfterMobility = workers.map(worker => {
    const residentMass = Math.max(0,
      (originalMass.get(worker.id) ?? 0) - (outflowByWorker.get(worker.id) ?? 0));
    const inflowMass = inflowByWorker.get(worker.id) ?? 0;
    const nextMass = residentMass + inflowMass;
    const priorEmployment = clamp(worker.employment ?? 0);
    const incomingSkillMass = incomingSkills.get(worker.id);
    let skillProfile = worker.skillProfile ?? Object.fromEntries(TASK_KEYS.map(key => [key, worker.skill ?? 0]));
    if (inflowMass > 0 && nextMass > 0) {
      skillProfile = Object.fromEntries(TASK_KEYS.map(key => [
        key,
        clamp((
          (skillProfile[key] ?? worker.skill ?? 0) * residentMass +
          (incomingSkillMass?.[key] ?? 0)
        ) / nextMass)
      ]));
    }
    const occupation = getOccupationProfile(worker.sectorId);
    const skill = weightedMean(
      TASK_KEYS,
      key => skillProfile[key] ?? worker.skill ?? 0,
      key => occupation.taskWeights[key]
    );
    const incomingJobSecurity = incomingSecurity.get(worker.id) ?? 0;
    const incomingSearchIntensity = incomingSearch.get(worker.id) ?? 0;
    const jobSecurity = nextMass > 0
      ? clamp((worker.jobSecurity * residentMass + incomingJobSecurity) / nextMass)
      : worker.jobSecurity;
    const searchIntensity = nextMass > 0
      ? clamp((worker.searchIntensity * residentMass + incomingSearchIntensity) / nextMass)
      : worker.searchIntensity;
    const incomingCost = incomingCosts.get(worker.id) ?? 0;
    const origins = flowsByDestination.get(worker.id) ?? {};
    return {
      ...worker,
      populationWeight: nextMass,
      continuingPopulationWeight: residentMass,
      continuingEmploymentRate: priorEmployment,
      employment: nextMass > 0 ? clamp(priorEmployment * residentMass / nextMass) : 0,
      skillProfile,
      skill,
      jobSecurity,
      searchIntensity,
      employerId: residentMass > 1e-10 ? worker.employerId : null,
      employerTenure: residentMass > 1e-10 ? worker.employerTenure : 0,
      employerIds: residentMass > 1e-10 ? (worker.employerIds ?? []) : [],
      crossSectorInflowMass: inflowMass,
      crossSectorOutflowMass: outflowByWorker.get(worker.id) ?? 0,
      crossSectorTransition: inflowMass > 1e-10 || (outflowByWorker.get(worker.id) ?? 0) > 1e-10,
      crossSectorInflowByOrigin: origins,
      averageTransitionCost: inflowMass > 0 ? incomingCost / inflowMass : 0
    };
  });

  const crossSectorFlows = {};
  for (const flow of flowRecords) {
    const key = `${flow.sourceSectorId}->${flow.destinationSectorId}`;
    crossSectorFlows[key] = (crossSectorFlows[key] ?? 0) + flow.mass;
  }
  const crossSectorTransitionMass = sum(flowRecords, flow => flow.mass);
  return { workers: workersAfterMobility, flowRecords, crossSectorFlows, crossSectorTransitionMass };
}

export function initializeRegionalAgents(region, sectors, householdGroups) {
  const totalLaborWeight = sum(sectors, sector => sector.share * sector.labor);
  const firms = sectors.flatMap(sector => [0, 1].map(index => {
    const marketShare = index === 0 ? 0.62 : 0.38;
    const capitalStock = sector.capitalStock * marketShare;
    const cash = capitalStock * 0.12;
    const debt = capitalStock * 0.30;
    return {
      id: `${region.id}:${sector.id}:firm-${index + 1}`,
      sectorId: sector.id,
      marketShare,
      productivity: 0.92 + index * 0.16,
      financialCapacity: 0.58 + index * 0.24,
      automation: clamp(sector.adoption * (0.92 + index * 0.08)),
      capital: capitalStock,
      capitalStock,
      cash,
      debt,
      equity: capitalStock + cash - debt,
      interestRate: 0.045,
      interestExpense: debt * 0.045,
      netIncome: 0,
      capex: 0,
      dividends: 0,
      leverage: debt / Math.max(0.001, capitalStock + cash),
      defaultRisk: 0.04,
      distressYears: 0,
      retainedEarnings: 0.12 + index * 0.04,
      wageOffer: 0.92 + index * 0.12,
      laborDemand: 1,
      relocated: 0,
      workersHired: 0,
      vacancies: 0,
      active: true,
      age: 0
    };
  }));

  const households = householdGroups.flatMap(group => [0, 1, 2].map(index => {
    const wealth = [0.12, 0.42, 0.86][index] * (group.id === "owners" ? 2.4 : 1);
    const housingDebtByGroup = { lowWealth: 0.11, workers: 0.20, middle: 0.34, owners: 0.23 };
    const consumerDebtByGroup = { lowWealth: 0.07, workers: 0.09, middle: 0.05, owners: 0.025 };
    const liquidAssets = 0.08 + wealth * 0.16;
    const housingAssets = 0.24 + wealth * 0.78;
    const housingDebt = housingDebtByGroup[group.id] ?? 0.12;
    const consumerDebt = consumerDebtByGroup[group.id] ?? 0.06;
    return {
      id: `${region.id}:${group.id}:household-${index + 1}`,
      groupId: group.id,
      populationWeight: group.populationShare / 3,
      wealth,
      liquidAssets,
      housingAssets,
      housingDebt,
      consumerDebt,
      depositRate: 0.018,
      mortgageRate: 0.052,
      consumerDebtRate: 0.082,
      totalAssets: liquidAssets + housingAssets,
      totalDebt: housingDebt + consumerDebt,
      netWorth: liquidAssets + housingAssets - housingDebt - consumerDebt,
      debtToAssets: (housingDebt + consumerDebt) / Math.max(0.001, liquidAssets + housingAssets),
      income: 0,
      disposableIncome: 0,
      consumption: 0,
      savingsFlow: 0,
      debtService: 0,
      mortgageOriginations: 0,
      principalRepayment: 0,
      skills: clamp(0.32 + index * 0.22 + group.wageShare * 0.35),
      mpc: clamp(group.mpc + (index - 1) * 0.035, 0.2, 0.99),
      employment: clamp(0.82 + index * 0.07),
      training: 0,
      savingsRate: 0.08 + index * 0.08
    };
  }));  // One worker representative per household income group and sector. The
  // population weights preserve the four-group composition in every sector.
  const workers = sectors.flatMap(sector => {
    const occupation = getOccupationProfile(sector.id);
    const exposure = calculateTaskExposure(occupation);
    return householdGroups.map(group => {
      const baseSkill = clamp(0.28 + group.wageShare * 0.38 + sector.labor * 0.10);
      const skillProfile = Object.fromEntries(TASK_KEYS.map(taskKey => [
        taskKey,
        clamp(baseSkill * (0.88 + TASK_FAMILIES[taskKey].humanComplementarity * 0.18) +
          group.wageShare * 0.02)
      ]));
      const skill = weightedMean(
        TASK_KEYS, taskKey => skillProfile[taskKey], taskKey => occupation.taskWeights[taskKey]
      );
      return {
        id: `${region.id}:${sector.id}:worker-${group.id}`,
        sectorId: sector.id,
        groupId: group.id,
        occupationId: occupation.id,
        occupationLabel: occupation.label,
        taskWeights: { ...occupation.taskWeights },
        skillProfile,
        aiTaskExposure: exposure.aiTaskExposure,
        robotTaskExposure: exposure.robotTaskExposure,
        humanComplementarity: exposure.humanComplementarity,
        populationWeight: group.populationShare *
          (sector.share * sector.labor / Math.max(1e-12, totalLaborWeight)),
        incomeShareWeight: group.wageShare / Math.max(1e-12, group.populationShare),
        sectorWeight: 1,
        skill,
        wage: 0.82 + group.wageShare * 0.18,
        reservationWage: 0.70 + group.wageShare * 0.12,
        employment: 0.92,
        jobSecurity: 0.78 - sector.aiExposure * 0.25,
        automationExposure: exposure.automationExposure,
        retrainingAccess: 0.35 + group.wageShare * 0.22,
        bargainingCoverage: 0.5,
        searchIntensity: 0.12,
        employerId: null,
        employerTenure: 0,
        cumulativeJobToJobMoves: 0,
        jobToJobTransition: false
      };
    });
  });

  return {
    households,
    workers,
    firms,
    capitalOwners: [
      { id: `${region.id}:owner-domestic`, wealth: 0.55, riskTolerance: 0.48, mobility: 0.28, politicalInfluence: 0.35 },
      { id: `${region.id}:owner-institutional`, wealth: 0.95, riskTolerance: 0.62, mobility: 0.72, politicalInfluence: 0.72 },
      { id: `${region.id}:owner-employee-fund`, wealth: 0.32, riskTolerance: 0.38, mobility: 0.12, politicalInfluence: 0.22 }
    ],
    government: {
      legitimacy: 0.62,
      fiscalCapacity: 0.68,
      administrativeCapacity: 0.64,
      policyLag: 0,
      announcedPolicy: 0.45,
      implementedPolicy: 0.45,
      policyChangeProbability: 0.5,
      policyImplementationProbability: 0.55,
      implementationBacklog: 0
    },
    laborOrganization: { density: 0.5, organizingCapacity: 0.48, bargainingPower: 0.5 },
    financialInstitution: {
      creditCapacity: 0.68, riskAppetite: 0.52, lendingStandard: 0.45,
      loanLossRate: 0, averageInterestRate: 0.045
    },
    firmLifecycle: {
      regionId: region.id,
      entries: 0,
      defaults: 0,
      lastYearEntries: 0,
      lastYearDefaults: 0,
      lastYearDefaultLoss: 0,
      nextIdBySector: Object.fromEntries(sectors.map(sector => [sector.id, 3]))
    },
    automation: sectors.map(sector => ({
      sectorId: sector.id,
      capability: 0.2,
      utilization: 0.78,
      reliability: 0.94,
      maintenanceBurden: 0.06
    })),
    laborMarket: null
  };
}

export function settleHouseholdBalanceSheets(households, groupAccounts, options = {}) {
  if (!Array.isArray(households) || !Array.isArray(groupAccounts)) {
    throw new Error("Household agents and group accounts are required for balance-sheet settlement.");
  }
  const accountByGroup = new Map(groupAccounts.map(account => [account.id, account]));
  const creditCapacity = clamp(options.creditCapacity ?? 0.68);
  const housingAppreciationRate = clamp(options.housingAppreciationRate ?? 0.012, 0, 0.08);
  const downPaymentShare = { lowWealth: 0.025, workers: 0.055, middle: 0.085, owners: 0.075 };
  const nextHouseholds = households.map(household => {
    const account = accountByGroup.get(household.groupId);
    if (!account) throw new Error(`Missing household account for group ${household.groupId}.`);
    const liquidAssets = Math.max(0, household.liquidAssets ?? 0);
    const housingAssets = Math.max(0, household.housingAssets ?? 0);
    const housingDebt = Math.max(0, household.housingDebt ?? 0);
    const consumerDebt = Math.max(0, household.consumerDebt ?? 0);
    const openingDebt = housingDebt + consumerDebt;
    const openingNetWorth = liquidAssets + housingAssets - openingDebt;
    const disposableIncome = Math.max(0, account.disposableIncomeIndex ?? 0);
    const consumption = Math.max(0, account.consumptionIndex ?? 0);
    const savingsFlow = Math.max(0, disposableIncome - consumption);
    const downPayment = savingsFlow * (downPaymentShare[household.groupId] ?? 0.05);
    const mortgageOrigination = downPayment * 1.5 * creditCapacity;
    const repaymentBudget = Math.max(0, savingsFlow - downPayment) * 0.12;
    const principalRepayment = Math.min(openingDebt, repaymentBudget);
    const housingRepayment = openingDebt > 0 ? principalRepayment * housingDebt / openingDebt : 0;
    const consumerRepayment = principalRepayment - housingRepayment;
    const liquidDeposit = Math.max(0, savingsFlow - downPayment - principalRepayment);
    const housingCapitalGain = housingAssets * housingAppreciationRate;
    const liquidAssetsNext = liquidAssets + liquidDeposit;
    const housingAssetsNext = housingAssets + housingCapitalGain + downPayment + mortgageOrigination;
    const housingDebtNext = Math.max(0, housingDebt - housingRepayment) + mortgageOrigination;
    const consumerDebtNext = Math.max(0, consumerDebt - consumerRepayment);
    const totalAssets = liquidAssetsNext + housingAssetsNext;
    const totalDebt = housingDebtNext + consumerDebtNext;
    const netWorth = totalAssets - totalDebt;
    const interestIncome = liquidAssets * (household.depositRate ?? 0.018);
    const interestExpense =
      housingDebt * (household.mortgageRate ?? 0.052) +
      consumerDebt * (household.consumerDebtRate ?? 0.082);
    const debtService = interestExpense + principalRepayment;
    return {
      ...household,
      liquidAssets: liquidAssetsNext,
      housingAssets: housingAssetsNext,
      housingDebt: housingDebtNext,
      consumerDebt: consumerDebtNext,
      totalAssets,
      totalDebt,
      netWorth,
      debtToAssets: totalDebt / Math.max(0.001, totalAssets),
      income: account.incomeIndex ?? 0,
      disposableIncome,
      consumption,
      interestIncome,
      interestExpense,
      savingsFlow,
      liquidDeposit,
      housingDownPayment: downPayment,
      housingInvestment: downPayment + mortgageOrigination,
      mortgageOrigination,
      principalRepayment,
      debtService,
      housingCapitalGain,
      openingNetWorth,
      netWorthChange: netWorth - openingNetWorth,
      wealth: clamp(0.12 + Math.max(0, netWorth) * 0.85, 0, 2.4)
    };
  });
  const average = (groupId, selector) => {
    const members = nextHouseholds.filter(household => !groupId || household.groupId === groupId);
    return weightedMean(members, selector, household => household.populationWeight);
  };
  const groups = Object.fromEntries([...new Set(nextHouseholds.map(household => household.groupId))].map(groupId => {
    const metrics = {
      liquidAssets: average(groupId, household => household.liquidAssets),
      housingAssets: average(groupId, household => household.housingAssets),
      totalAssets: average(groupId, household => household.totalAssets),
      housingDebt: average(groupId, household => household.housingDebt),
      consumerDebt: average(groupId, household => household.consumerDebt),
      totalDebt: average(groupId, household => household.totalDebt),
      netWorth: average(groupId, household => household.netWorth),
      debtToAssets: average(groupId, household => household.debtToAssets),
      savingsFlow: average(groupId, household => household.savingsFlow),
      mortgageOriginations: average(groupId, household => household.mortgageOrigination),
      housingInvestment: average(groupId, household => household.housingInvestment),
      principalRepayment: average(groupId, household => household.principalRepayment),
      interestIncome: average(groupId, household => household.interestIncome),
      interestExpense: average(groupId, household => household.interestExpense),
      debtService: average(groupId, household => household.debtService),
      debtServiceRatio: average(groupId, household => household.debtService / Math.max(0.001, household.income))
    };
    return [groupId, metrics];
  }));
  const summary = {
    representativeHouseholds: nextHouseholds.length,
    averageLiquidAssets: average(null, household => household.liquidAssets),
    averageHousingAssets: average(null, household => household.housingAssets),
    averageAssets: average(null, household => household.totalAssets),
    averageHousingDebt: average(null, household => household.housingDebt),
    averageConsumerDebt: average(null, household => household.consumerDebt),
    averageDebt: average(null, household => household.totalDebt),
    averageNetWorth: average(null, household => household.netWorth),
    debtToAssets: average(null, household => household.totalDebt) / Math.max(0.001, average(null, household => household.totalAssets)),
    averageSavingsFlow: average(null, household => household.savingsFlow),
    averageMortgageOriginations: average(null, household => household.mortgageOrigination),
    averageHousingInvestment: average(null, household => household.housingInvestment),
    averagePrincipalRepayment: average(null, household => household.principalRepayment),
    averageInterestIncome: average(null, household => household.interestIncome),
    averageInterestExpense: average(null, household => household.interestExpense),
    averageDebtService: average(null, household => household.debtService),
    debtServiceRatio: average(null, household => household.debtService / Math.max(0.001, household.income)),
    housingAppreciationRate
  };
  return { households: nextHouseholds, groups, summary };
}

function matchWorkersToFirms(workers, firms, sectors, bargainingPower, mobilityDiagnostics = {}) {
  const sectorMarkets = {};
  const firmUpdates = new Map();
  const workerUpdates = new Map();
  const groupStats = new Map();
  // Keep every represented household group in the output, including groups
  // that receive no match or wage bill in a particular sector/year.
  for (const worker of workers) {
    if (!groupStats.has(worker.groupId)) {
      groupStats.set(worker.groupId, {
        supply: 0,
        employed: 0,
        wageBill: 0,
        continuingEmploymentMass: 0,
        jobToJobTransitionMass: 0,
        crossSectorTransitionMass: 0,
        incomeShareWeight: Number.isFinite(worker.incomeShareWeight)
          ? Math.max(0, worker.incomeShareWeight)
          : 1
      });
    }
  }
  let totalSupply = 0;
  let totalEmployment = 0;
  let totalWageBill = 0;
  let totalDemand = 0;
  let totalContinuingEmploymentMass = 0;
  let totalJobToJobTransitionMass = 0;

  for (const sector of sectors) {
    const pool = workers.filter(worker => worker.sectorId === sector.id);
    const sectorFirms = firms.filter(firm => firm.sectorId === sector.id);
    const supply = sum(pool, worker => worker.populationWeight);
    const capacities = new Map(sectorFirms.map(firm => [
      firm.id,
      Math.max(0, firm.marketShare * firm.laborDemand * supply)
    ]));
    const initialDemand = sum([...capacities.values()]);
    const remaining = new Map(capacities);
    const filledByFirm = new Map(sectorFirms.map(firm => [firm.id, 0]));
    const wageBillByFirm = new Map(sectorFirms.map(firm => [firm.id, 0]));
    let employedMass = 0;
    let wageBill = 0;
    let continuingEmploymentMass = 0;
    let jobToJobTransitionMass = 0;

    const rankedWorkers = [...pool].sort((a, b) =>
      (b.skill * 0.58 + b.searchIntensity * 0.30 + b.jobSecurity * 0.12) -
      (a.skill * 0.58 + a.searchIntensity * 0.30 + a.jobSecurity * 0.12)
    );

    for (const worker of rankedWorkers) {
      let unmatchedMass = worker.populationWeight;
      let workerWageBill = 0;
      let workerEmployedMass = 0;
      const employerMass = new Map();

      while (unmatchedMass > 1e-9) {
        let best = null;
        for (const firm of sectorFirms) {
          const capacity = remaining.get(firm.id) ?? 0;
          if (capacity <= 1e-9) continue;
          const offeredWage = clamp(
            firm.wageOffer * (0.94 + worker.skill * 0.12) *
            (1 + bargainingPower * 0.035),
            0.35,
            1.8
          );
          const reservation = worker.reservationWage * (1 - worker.searchIntensity * 0.08);
          // Incumbency creates a modest switching cost; active search weakens it.
          const incumbentMassShare = clamp(
            (worker.continuingPopulationWeight ?? worker.populationWeight) /
            Math.max(1e-12, worker.populationWeight)
          );
          const incumbentRetention = firm.id === worker.employerId && worker.employment > 0.05
            ? 0.06 * clamp(worker.jobSecurity) * (1 - clamp(worker.searchIntensity) * 0.65) *
              incumbentMassShare
            : 0;
          const score = offeredWage - reservation +
            firm.productivity * 0.025 + firm.financialCapacity * 0.012 + incumbentRetention;
          if (!best || score > best.score) best = { firm, score, offeredWage };
        }
        if (!best || best.score < -0.04) break;

        const matchedMass = Math.min(unmatchedMass, remaining.get(best.firm.id));
        remaining.set(best.firm.id, remaining.get(best.firm.id) - matchedMass);
        filledByFirm.set(best.firm.id, filledByFirm.get(best.firm.id) + matchedMass);
        wageBillByFirm.set(best.firm.id, wageBillByFirm.get(best.firm.id) + matchedMass * best.offeredWage);
        employerMass.set(best.firm.id, (employerMass.get(best.firm.id) ?? 0) + matchedMass);
        workerEmployedMass += matchedMass;
        workerWageBill += matchedMass * best.offeredWage;
        employedMass += matchedMass;
        wageBill += matchedMass * best.offeredWage;
        unmatchedMass -= matchedMass;
      }

      const employment = clamp(workerEmployedMass / Math.max(1e-12, worker.populationWeight));
      const wage = workerEmployedMass > 0 ? workerWageBill / workerEmployedMass : 0;
      const jobSecurity = clamp(
        worker.jobSecurity * 0.78 + employment * 0.20 +
        (employment > 0 ? 0.02 : 0) - worker.displacement * 0.025
      );
      const employerId = [...employerMass.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const priorEmployment = clamp(worker.continuingEmploymentRate ?? worker.employment ?? 0);
      const priorEmployerActive = Boolean(
        worker.employerId && sectorFirms.some(firm => firm.id === worker.employerId)
      );
      const continuingMass = priorEmployerActive
        ? Math.min(
            workerEmployedMass,
            (worker.continuingPopulationWeight ?? worker.populationWeight) * priorEmployment
          )
        : 0;
      const jobToJobTransition = priorEmployerActive && employerId !== null &&
        employerId !== worker.employerId && continuingMass > 1e-9;
      const jobToJobMovedMass = jobToJobTransition ? continuingMass : 0;
      const employerTenure = employerId
        ? (worker.employerId === employerId ? (worker.employerTenure ?? 0) + 1 : 1)
        : 0;
      const searchIntensity = clamp(0.12 + (1 - employment) * 0.72 + (1 - jobSecurity) * 0.12);
      const reservationWage = clamp(
        worker.reservationWage * 0.992 + (wage > 0 ? wage * 0.008 : 0) -
        (1 - employment) * 0.002,
        0.45,
        1.35
      );
      workerUpdates.set(worker.id, {
        ...worker,
        employment,
        wage,
        jobSecurity,
        employerId,
        employerTenure,
        cumulativeJobToJobMoves: (worker.cumulativeJobToJobMoves ?? 0) + (jobToJobTransition ? 1 : 0),
        jobToJobTransition,
        searchIntensity,
        reservationWage,
        continuingPopulationWeight: worker.populationWeight,
        continuingEmploymentRate: employment,
        employerIds: [...employerMass.entries()].filter(([, mass]) => mass > 1e-9).map(([id]) => id)
      });

      const group = groupStats.get(worker.groupId) ?? {
        supply: 0,
        employed: 0,
        wageBill: 0,
        continuingEmploymentMass: 0,
        jobToJobTransitionMass: 0,
        incomeShareWeight: Number.isFinite(worker.incomeShareWeight)
          ? Math.max(0, worker.incomeShareWeight)
          : 1
      };
      const weight = worker.sectorWeight * worker.populationWeight;
      group.supply += weight;
      group.employed += weight * employment;
      group.wageBill += weight * employment * wage;
      group.continuingEmploymentMass += worker.sectorWeight * continuingMass;
      group.jobToJobTransitionMass += worker.sectorWeight * jobToJobMovedMass;
      group.crossSectorTransitionMass += worker.crossSectorInflowMass ?? 0;
      groupStats.set(worker.groupId, group);

      const sectorWeight = worker.sectorWeight;
      continuingEmploymentMass += continuingMass;
      jobToJobTransitionMass += jobToJobMovedMass;
      totalContinuingEmploymentMass += sectorWeight * continuingMass;
      totalJobToJobTransitionMass += sectorWeight * jobToJobMovedMass;
      totalSupply += sectorWeight * worker.populationWeight;
      totalEmployment += sectorWeight * workerEmployedMass;
      totalWageBill += sectorWeight * workerWageBill;
    }

    for (const firm of sectorFirms) {
      const capacity = capacities.get(firm.id) ?? 0;
      const filled = filledByFirm.get(firm.id) ?? 0;
      const vacancy = Math.max(0, capacity - filled);
      firmUpdates.set(firm.id, {
        ...firm,
        workersHired: filled,
        wageBill: wageBillByFirm.get(firm.id) ?? 0,
        vacancyRate: capacity > 0 ? clamp(vacancy / capacity) : 0
      });
    }

    sectorMarkets[sector.id] = {
      occupationId: pool[0]?.occupationId ?? "",
      occupationLabel: pool[0]?.occupationLabel ?? "Unspecified occupation proxy",
      averageAiTaskExposure: weightedMean(pool, worker => worker.aiTaskExposure, worker => worker.populationWeight),
      averageRobotTaskExposure: weightedMean(pool, worker => worker.robotTaskExposure, worker => worker.populationWeight),
      averageHumanComplementarity: weightedMean(pool, worker => worker.humanComplementarity, worker => worker.populationWeight),
      averageGrossTaskDisplacement: weightedMean(pool, worker => worker.grossTaskDisplacement ?? 0, worker => worker.populationWeight),
      averageTaskDisplacement: weightedMean(pool, worker => worker.displacement ?? 0, worker => worker.populationWeight),
      averageTransitionCost: weightedMean(
        pool, worker => worker.averageTransitionCost ?? 0, worker => worker.crossSectorInflowMass ?? 0
      ),
      crossSectorInflowMass: sum(pool, worker => worker.crossSectorInflowMass ?? 0),
      crossSectorOutflowMass: sum(pool, worker => worker.crossSectorOutflowMass ?? 0),
      demandRatio: supply > 0 ? initialDemand / supply : 0,
      employmentRate: supply > 0 ? employedMass / supply : 0,
      fulfillmentRate: initialDemand > 0 ? clamp(employedMass / initialDemand) : 1,
      vacancyRate: initialDemand > 0 ? clamp(Math.max(0, initialDemand - employedMass) / initialDemand) : 0,
      averageWage: employedMass > 0 ? wageBill / employedMass : 0,
      jobToJobTransitionRate: continuingEmploymentMass > 0
        ? clamp(jobToJobTransitionMass / continuingEmploymentMass)
        : 0,
      supply,
      demand: initialDemand,
      employed: employedMass
    };
    totalDemand += sectorMarkets[sector.id].demandRatio * (sum(pool, worker => worker.populationWeight));
  }

  const groupEmploymentRates = {};
  const groupLaborIncomeShares = {};
  const groupWageIndices = {};
  const groupJobToJobTransitionRates = {};
  const groupCrossSectorTransitionRates = {};
  const distributionAdjustedWageBill = sum(
    [...groupStats.values()],
    stats => stats.wageBill * stats.incomeShareWeight
  );
  for (const [groupId, stats] of groupStats) {
    groupEmploymentRates[groupId] = stats.supply > 0 ? clamp(stats.employed / stats.supply) : 0;
    groupWageIndices[groupId] = stats.employed > 0 ? stats.wageBill / stats.employed : 0;
    groupJobToJobTransitionRates[groupId] = stats.continuingEmploymentMass > 0
      ? clamp(stats.jobToJobTransitionMass / stats.continuingEmploymentMass)
      : 0;
    groupCrossSectorTransitionRates[groupId] = stats.supply > 0
      ? clamp(stats.crossSectorTransitionMass / stats.supply)
      : 0;
    groupLaborIncomeShares[groupId] = distributionAdjustedWageBill > 0
      ? stats.wageBill * stats.incomeShareWeight / distributionAdjustedWageBill
      : 0;
  }

  const laborMarket = {
    sectors: sectorMarkets,
    groupEmploymentRates,
    groupLaborIncomeShares,
    groupWageIndices,
    groupJobToJobTransitionRates,
    groupCrossSectorTransitionRates,
    crossSectorTransitionRate: totalSupply > 0
      ? clamp(sum(workers, worker => worker.crossSectorInflowMass ?? 0) / totalSupply)
      : 0,
    crossSectorTransitionMass: sum(workers, worker => worker.crossSectorInflowMass ?? 0),
    crossSectorFlows: { ...(mobilityDiagnostics.crossSectorFlows ?? {}) },
    employmentRate: totalSupply > 0 ? clamp(totalEmployment / totalSupply) : 0,
    jobToJobTransitionRate: totalContinuingEmploymentMass > 0
      ? clamp(totalJobToJobTransitionMass / totalContinuingEmploymentMass)
      : 0,
    jobToJobTransitionMass: totalJobToJobTransitionMass,
    continuingEmploymentMass: totalContinuingEmploymentMass,
    averageAiTaskExposure: weightedMean(workers, worker => worker.aiTaskExposure ?? 0, worker => worker.populationWeight),
    averageRobotTaskExposure: weightedMean(workers, worker => worker.robotTaskExposure ?? 0, worker => worker.populationWeight),
    averageHumanComplementarity: weightedMean(workers, worker => worker.humanComplementarity ?? 0, worker => worker.populationWeight),
    averageGrossTaskDisplacement: weightedMean(workers, worker => worker.grossTaskDisplacement ?? 0, worker => worker.populationWeight),
    averageTaskDisplacement: weightedMean(workers, worker => worker.displacement ?? 0, worker => worker.populationWeight),
    averageTransitionCost: weightedMean(
      workers, worker => worker.averageTransitionCost ?? 0, worker => worker.crossSectorInflowMass ?? 0
    ),
    wageIndex: clamp((totalEmployment > 0 ? totalWageBill / totalEmployment : 0) / 1.5),
    vacancyRate: totalDemand > 0 ? clamp(Math.max(0, totalDemand - totalEmployment) / totalDemand) : 0,
    totalSupply,
    totalEmployment,
    totalWageBill,
    totalDemand
  };
  return {
    workers: workers.map(worker => workerUpdates.get(worker.id) ?? worker),
    firms: firms.map(firm => firmUpdates.get(firm.id) ?? firm),
    laborMarket
  };
}

/**
 * Advance agents by one annual decision cycle.
 * Returns agent state, an explicit labor-market clearing result, and normalized
 * aggregate signals for the system-dynamics layer. No random draws are used.
 */
export function stepRegionalAgents(previous, context) {
  if (!previous || !Array.isArray(previous.firms) || !Array.isArray(previous.workers) ||
      !Array.isArray(previous.households) || !Array.isArray(previous.capitalOwners)) {
    throw new Error("A complete initialized regional agent state is required.");
  }
  const { config, sectors, aiAccess, energyAvailability, laborSupply, capacityUtilization = 0.82 } = context;
  const sectorById = new Map(sectors.map(item => [item.sector.id, item]));

  const priorCreditCapacity = clamp(previous.financialInstitution?.creditCapacity ?? 0.5);
  let firms = previous.firms.filter(firm => firm.active !== false).map(firm => {
    const sector = sectorById.get(firm.sectorId);
    if (!sector) throw new Error(`Missing sector state for firm ${firm.id}.`);
    const capitalStock = Math.max(0.001, firm.capitalStock ?? firm.capital ?? 0.001);
    const cash = Math.max(0, firm.cash ?? capitalStock * 0.12);
    const debt = Math.max(0, firm.debt ?? capitalStock * 0.30);
    const priorAssets = Math.max(0.001, capitalStock + cash);
    const priorLeverage = debt / priorAssets;
    const creditAccess = clamp(
      priorCreditCapacity * (0.72 + (firm.financialCapacity ?? 0.5) * 0.28) *
      (1 - clamp(Math.max(0, priorLeverage - 0.35) * 0.34, 0, 0.62))
    );
    const wageSaving = sector.sector.labor * firm.wageOffer;
    const automationReturn = aiAccess * sector.feasibility * (0.32 + wageSaving * 0.42);
    const energyPenalty = (1 - energyAvailability) * sector.sector.energy * 0.38;
    const financingPenalty = (1 - creditAccess) * 0.16 + clamp(priorLeverage / 2) * 0.08;
    const target = clamp(automationReturn - energyPenalty - financingPenalty, 0.02, 0.96);
    const investmentCapacity = clamp(
      (firm.financialCapacity ?? 0.5) * creditAccess * (0.55 + capacityUtilization * 0.45)
    );
    const adoption = clamp(firm.automation + (target - firm.automation) * 0.12 * investmentCapacity);
    const demandAdjustment = clamp((capacityUtilization - 0.72) * 0.24, -0.10, 0.08);
    const operatingMargin = clamp(
      0.34 + firm.productivity * 0.18 + adoption * 0.12 -
      sector.sector.energy * (1 - energyAvailability) * 0.2 -
      (1 - creditAccess) * 0.12 + demandAdjustment,
      0.06,
      0.68
    );
    const relocationPressure = clamp(
      config.capitalMobility / 100 * (0.35 + config.capitalTax / 100 * 0.45) *
      (1 - creditAccess * 0.35)
    );
    const relocated = clamp(firm.relocated + Math.max(0, relocationPressure - operatingMargin * 0.25) * 0.025);
    const retainedEarnings = clamp(0.10 + operatingMargin * 0.28 - config.capitalTax / 100 * 0.06, 0.02, 0.42);
    const researchInvestment = retainedEarnings * (0.08 + aiAccess * 0.06);
    const productivity = clamp(firm.productivity * (1 + researchInvestment * 0.015), 0.5, 2);
    const laborDemand = clamp(
      1 - adoption * config.taskSubstitution * sector.sector.aiExposure * 0.52 +
      adoption * sector.sector.complementarity * 0.22 + adoption * 0.055,
      0.18,
      1.12
    );
    const previousVacancy = previous.laborMarket?.sectors?.[firm.sectorId]?.vacancyRate ?? 0.05;
    const wageOffer = clamp(
      firm.wageOffer +
      (sector.sector.labor * (1 - adoption) - 0.35) * 0.008 +
      (previousVacancy - 0.05) * 0.025 +
      ((previous.laborOrganization?.bargainingPower ?? 0.5) - 0.5) * 0.006,
      0.55,
      1.65
    );

    const revenue = Math.max(0, (sector.sector.baseOutput ?? capitalStock / 2.65) *
      firm.marketShare * clamp(capacityUtilization, 0.35, 1.12) * productivity);
    const operatingProfit = revenue * operatingMargin;
    const interestRate = clamp(
      0.035 + Math.max(0, priorLeverage - 0.35) * 0.045 + (1 - priorCreditCapacity) * 0.02,
      0.025,
      0.18
    );
    const interestExpense = debt * interestRate;
    const researchCost = revenue * researchInvestment * 0.05;
    const taxableProfit = Math.max(0, operatingProfit - interestExpense - researchCost);
    const taxExpense = taxableProfit * clamp(config.capitalTax / 100, 0, 0.65);
    const netIncome = operatingProfit - interestExpense - researchCost - taxExpense;
    const dividends = Math.max(0, netIncome) * (1 - retainedEarnings) * 0.25;
    const plannedCapex = capitalStock *
      (0.018 + adoption * 0.012 + researchInvestment * 0.025) *
      clamp(capacityUtilization, 0.40, 1.10);
    const creditLimit = capitalStock * (0.10 + priorCreditCapacity * 0.34) *
      (1 - clamp(priorLeverage * 0.24, 0, 0.55));
    const availableCredit = Math.max(0, creditLimit - debt);
    const fundingNeed = Math.max(0, plannedCapex + dividends - cash - netIncome);
    const debtDraw = Math.min(availableCredit, fundingNeed);
    const cashBeforeCapex = Math.max(0, cash + netIncome - dividends + debtDraw);
    const capex = Math.min(plannedCapex, cashBeforeCapex);
    const cashBeforeRepayment = Math.max(0, cashBeforeCapex - capex);
    const debtRepayment = Math.min(
      debt + debtDraw,
      Math.max(0, cashBeforeRepayment - capitalStock * 0.08) * 0.08
    );
    const cashNext = Math.max(0, cashBeforeRepayment - debtRepayment);
    const capitalNext = Math.max(
      0.001,
      capitalStock * (1 - (sector.sector.depreciation ?? 0.05)) + capex
    );
    const debtNext = Math.max(0, debt + debtDraw - debtRepayment);
    const assetsNext = Math.max(0.001, capitalNext + cashNext);
    const equityNext = assetsNext - debtNext;
    const leverage = debtNext / assetsNext;
    const liquidity = cashNext / assetsNext;
    const defaultRisk = clamp(
      0.025 + Math.max(0, leverage - 0.45) * 0.30 +
      Math.max(0, 0.05 - liquidity) * 1.8 +
      Math.max(0, -netIncome) / Math.max(1, revenue) * 0.60 +
      (1 - priorCreditCapacity) * 0.04,
      0,
      0.98
    );
    const distressed = equityNext <= assetsNext * 0.02 || leverage > 1.15 ||
      (cashNext < capitalStock * 0.005 && netIncome < 0);
    const distressYears = distressed
      ? (firm.distressYears ?? 0) + 1
      : Math.max(0, (firm.distressYears ?? 0) - 1);
    const defaulted = distressYears >= 2 &&
      (equityNext <= 0 || leverage > 1.50 || defaultRisk > 0.90);
    const financialCapacity = clamp(
      0.28 * clamp(liquidity / 0.16) +
      0.42 * (1 - clamp(leverage / 1.50)) +
      0.30 * priorCreditCapacity
    );
    return {
      ...firm,
      automation: adoption,
      operatingMargin,
      retainedEarnings,
      researchInvestment,
      productivity,
      laborDemand,
      wageOffer,
      relocated,
      revenue,
      operatingProfit,
      interestRate,
      interestExpense,
      researchCost,
      taxExpense,
      netIncome,
      dividends,
      capex,
      capital: capitalNext,
      capitalStock: capitalNext,
      cash: cashNext,
      debt: debtNext,
      equity: equityNext,
      leverage,
      liquidity,
      defaultRisk,
      distressYears,
      financialCapacity,
      age: (firm.age ?? 0) + 1,
      active: !defaulted,
      defaultedThisYear: defaulted,
      defaultLoss: defaulted ? debtNext : 0,
      marketShare: defaulted ? 0 : firm.marketShare,
      workersHired: defaulted ? 0 : firm.workersHired
    };
  });

  const exitedFirms = firms.filter(firm => firm.defaultedThisYear);
  const defaultsThisYear = exitedFirms.length;
  const defaultLossThisYear = sum(exitedFirms, firm => firm.defaultLoss);
  firms = firms.filter(firm => firm.active);

  // Active firms compete for demand; shares are re-normalized after exits.
  for (const item of sectors) {
    const sectorFirms = firms.filter(firm => firm.sectorId === item.sector.id);
    if (!sectorFirms.length) continue;
    const scores = sectorFirms.map(firm => Math.max(
      0.05,
      firm.productivity * 0.34 + firm.operatingMargin * 0.28 +
      firm.financialCapacity * 0.22 - firm.wageOffer * 0.10 -
      firm.defaultRisk * 0.18
    ));
    const scoreTotal = sum(scores);
    const adjustedShares = sectorFirms.map((firm, index) =>
      firm.marketShare + (scores[index] / scoreTotal - firm.marketShare) * 0.06
    );
    const shareTotal = sum(adjustedShares);
    firms = firms.map(firm => {
      const index = sectorFirms.findIndex(item => item.id === firm.id);
      return index < 0 ? firm : { ...firm, marketShare: adjustedShares[index] / shareTotal };
    });
  }

  // Entry is conditional on demand viability and credit availability.
  let entriesThisYear = 0;
  const nextIdBySector = { ...(previous.firmLifecycle?.nextIdBySector ?? {}) };
  const regionId = previous.firmLifecycle?.regionId ??
    previous.firms[0]?.id.split(":")[0] ?? "region";
  for (const item of sectors) {
    const sectorFirms = firms.filter(firm => firm.sectorId === item.sector.id);
    if (sectorFirms.length >= 2) continue;
    const averageMargin = weightedMean(
      sectorFirms, firm => firm.operatingMargin, firm => firm.marketShare
    );
    const entryViability = priorCreditCapacity * 0.45 +
      averageMargin * 0.35 + clamp(capacityUtilization) * 0.20;
    if (entryViability < 0.32) continue;

    const entryShare = sectorFirms.length === 0 ? 1 : 0.08;
    const incumbentCapital = sum(sectorFirms, firm => firm.capitalStock);
    const incumbentCash = sum(sectorFirms, firm => firm.cash);
    const incumbentDebt = sum(sectorFirms, firm => firm.debt);
    const incumbentInterestRate = weightedMean(
      sectorFirms, firm => firm.interestRate, firm => firm.capitalStock
    );
    firms = firms.map(firm => {
      if (firm.sectorId !== item.sector.id) return firm;
      const capitalStock = firm.capitalStock * (1 - entryShare);
      const cash = firm.cash * (1 - entryShare);
      const debt = firm.debt * (1 - entryShare);
      const assets = capitalStock + cash;
      return {
        ...firm,
        marketShare: firm.marketShare * (1 - entryShare),
        capital: capitalStock,
        capitalStock,
        cash,
        debt,
        equity: assets - debt,
        leverage: debt / Math.max(0.001, assets),
        liquidity: cash / Math.max(0.001, assets)
      };
    });
    const nextId = nextIdBySector[item.sector.id] ?? 3;
    const capitalStock = Math.max(
      0.001,
      (incumbentCapital > 0
        ? incumbentCapital
        : item.sector.capitalStock ?? item.sector.baseCapital ?? 0.001) * entryShare
    );
    const cash = sectorFirms.length ? incumbentCash * entryShare : capitalStock * 0.12;
    const debt = sectorFirms.length ? incumbentDebt * entryShare : capitalStock * 0.30;
    firms.push({
      id: `${regionId}:${item.sector.id}:firm-${nextId}`,
      sectorId: item.sector.id,
      marketShare: entryShare,
      productivity: 0.82,
      financialCapacity: clamp(priorCreditCapacity * 0.78),
      automation: clamp(item.adoption ?? item.sector.adoption ?? 0),
      capital: capitalStock,
      capitalStock,
      cash,
      debt,
      equity: capitalStock + cash - debt,
      interestRate: sectorFirms.length ? incumbentInterestRate : 0.055,
      interestExpense: debt * (sectorFirms.length ? incumbentInterestRate : 0.055),
      netIncome: 0,
      capex: 0,
      dividends: 0,
      leverage: debt / Math.max(0.001, capitalStock + cash),
      liquidity: cash / Math.max(0.001, capitalStock + cash),
      defaultRisk: 0.08,
      distressYears: 0,
      retainedEarnings: 0.12,
      wageOffer: sectorFirms.length
        ? clamp(weightedMean(sectorFirms, firm => firm.wageOffer, firm => firm.marketShare) * 0.98, 0.55, 1.65)
        : 0.90,
      laborDemand: 0.92,
      relocated: 0,
      workersHired: 0,
      vacancies: 0,
      active: true,
      age: 0,
      enteredThisYear: true
    });
    nextIdBySector[item.sector.id] = nextId + 1;
    entriesThisYear++;
  }

  const preparedWorkers = previous.workers.map(worker => {
    const sector = sectorById.get(worker.sectorId);
    const occupation = getOccupationProfile(worker.sectorId);
    const taskDisplacement = sector
      ? calculateTaskDisplacement(occupation, {
          adoption: sector.adoption,
          taskSubstitution: config.taskSubstitution,
          sectorComplementarity: sector.sector.complementarity ?? 0
        })
      : {
          grossDisplacement: 0, effectiveDisplacement: 0, complementarityProtection: 0,
          taskDisplacementByFamily: Object.fromEntries(TASK_KEYS.map(key => [key, 0]))
        };
    const displacement = taskDisplacement.effectiveDisplacement;
    const priorEmployment = Number.isFinite(worker.employment) ? worker.employment : 0.92;
    const training = clamp(
      worker.retrainingAccess * (0.025 + taskDisplacement.grossDisplacement * 0.12 +
        (1 - priorEmployment) * 0.045)
    );
    const priorSkillProfile = worker.skillProfile ?? Object.fromEntries(
      TASK_KEYS.map(key => [key, worker.skill])
    );
    const skillProfile = Object.fromEntries(TASK_KEYS.map(taskKey => {
      const priorSkill = clamp(priorSkillProfile[taskKey] ?? worker.skill);
      const trainingGain = training * (1 - priorSkill) *
        (0.80 + TASK_FAMILIES[taskKey].humanComplementarity * 0.20);
      const displacementLoss = taskDisplacement.taskDisplacementByFamily[taskKey] * 0.012;
      return [taskKey, clamp(priorSkill + trainingGain - displacementLoss)];
    }));
    const skill = weightedMean(
      TASK_KEYS,
      taskKey => skillProfile[taskKey],
      taskKey => worker.taskWeights?.[taskKey] ?? 1 / TASK_KEYS.length
    );
    const searchIntensity = clamp(
      0.12 + (1 - priorEmployment) * 0.72 + (1 - worker.jobSecurity) * 0.12
    );
    return {
      ...worker,
      skillProfile,
      skill,
      training,
      displacement,
      grossTaskDisplacement: taskDisplacement.grossDisplacement,
      complementarityProtection: taskDisplacement.complementarityProtection,
      taskDisplacementByFamily: taskDisplacement.taskDisplacementByFamily,
      searchIntensity
    };
  });

  const mobility = applyCrossSectorMobility(
    preparedWorkers,
    firms,
    sectors.map(item => item.sector)
  );
  const bargainingPowerBeforeMatching = clamp(previous.laborOrganization.bargainingPower);
  const matching = matchWorkersToFirms(
    mobility.workers,
    firms,
    sectors.map(item => item.sector),
    bargainingPowerBeforeMatching,
    mobility
  );
  firms = matching.firms;
  const workers = matching.workers;
  const laborMarket = matching.laborMarket;

  const groupSkill = weightedMean(
    workers,
    worker => worker.skill,
    worker => worker.populationWeight
  );
  const households = previous.households.map(household => {
    const employmentTarget = clamp(
      (laborMarket.groupEmploymentRates[household.groupId] ?? household.employment) +
      (household.skills - groupSkill) * 0.035 + household.wealth * 0.012
    );
    const employment = clamp(household.employment + (employmentTarget - household.employment) * 0.48);
    const groupIncomeSecurity = employment * 0.58 + household.wealth * 0.22 +
      household.skills * 0.20;
    const precautionarySaving = clamp(
      0.18 - groupIncomeSecurity * 0.10 + (1 - employment) * 0.12,
      0.03,
      0.38
    );
    const mpc = clamp(
      household.mpc - precautionarySaving * 0.08 + household.wealth * 0.012,
      0.2,
      0.99
    );
    const training = clamp(
      (household.training ?? 0) * 0.90 +
      (1 - household.skills) * 0.025 + (1 - employment) * 0.025
    );
    const skills = clamp(household.skills + training * 0.08);
    const laborParticipation = clamp(0.72 + skills * 0.18 + household.wealth * 0.04);
    const politicalParticipation = clamp(0.12 + (1 - groupIncomeSecurity) * 0.25);
    return {
      ...household, employment, mpc, training, skills,
      savingsRate: precautionarySaving, laborParticipation, politicalParticipation
    };
  });

  const firmWeight = firm => {
    const sector = sectorById.get(firm.sectorId)?.sector;
    return firm.active === false ? 0 : (sector?.share ?? 0) * firm.marketShare;
  };
  const averageProfit = weightedMean(firms, firm => firm.operatingMargin, firmWeight);
  const capitalOwners = previous.capitalOwners.map(owner => {
    const exitIncentive = clamp(
      owner.mobility * (config.capitalTax / 100 * 0.45 + config.lobbyingIntensity / 100 * 0.12) -
      averageProfit * 0.08
    );
    return {
      ...owner,
      relocatedCapital: clamp((owner.relocatedCapital ?? 0) + exitIncentive * 0.035 - 0.002),
      politicalInfluence: clamp(owner.politicalInfluence + config.lobbyingIntensity / 100 * 0.004),
      exitIncentive
    };
  });

  const sectorWeight = sector => (sector?.share ?? 0) * (sector?.labor ?? 0);
  const displacement = weightedMean(
    workers,
    worker => 1 - worker.jobSecurity,
    worker => worker.populationWeight
  );
  const organizingPressure = clamp(displacement * 0.42 + (1 - averageProfit) * 0.08);
  const laborOrganization = {
    ...previous.laborOrganization,
    density: clamp(previous.laborOrganization.density +
      (config.bargaining / 100 - previous.laborOrganization.density) * 0.08 +
      organizingPressure * previous.laborOrganization.organizingCapacity * 0.025),
    organizingCapacity: clamp(previous.laborOrganization.organizingCapacity + organizingPressure * 0.008)
  };
  laborOrganization.bargainingPower = clamp(
    laborOrganization.density * (0.65 + laborOrganization.organizingCapacity * 0.35)
  );

  const householdPoliticalParticipation = weightedMean(
    households,
    household => household.politicalParticipation,
    household => household.populationWeight
  );
  const capitalExitPressure = weightedMean(
    capitalOwners, owner => owner.exitIncentive, owner => owner.wealth
  );
  const lobbyingPressure = weightedMean(
    capitalOwners, owner => owner.politicalInfluence, owner => owner.wealth
  );
  const unemploymentPressure = clamp(
    context.unemploymentRate ?? (1 - laborMarket.employmentRate)
  );
  const policyCrisis = clamp(
    unemploymentPressure * 0.50 +
    (context.inequality ?? 0.5) * 0.30 +
    (1 - (context.energyAvailability ?? 1)) * 0.20
  );
  const organizationPower = clamp(
    laborOrganization.bargainingPower * 0.55 +
    householdPoliticalParticipation * 0.45
  );
  const legitimacyLoss = clamp(1 - (context.legitimacy ?? previous.government.legitimacy));
  const coalitionSupport = clamp(
    laborOrganization.density * 0.35 +
    householdPoliticalParticipation * 0.35 +
    config.redistribution / 100 * 0.30
  );
  const implementationCost = clamp(
    config.institutionalLag / 25 * 0.18 +
    (1 - previous.government.administrativeCapacity) * 0.42 +
    (1 - previous.government.fiscalCapacity) * 0.40
  );
  const policyLogit =
    -0.60 +
    policyCrisis * 1.10 +
    organizationPower * 0.80 +
    legitimacyLoss * 0.75 +
    coalitionSupport * 0.90 -
    lobbyingPressure * 0.80 -
    capitalExitPressure * 0.65 -
    implementationCost * 0.70;
  const policyChangeProbability = clamp(1 / (1 + Math.exp(-policyLogit)));
  const policyImplementationProbability = clamp(
    previous.government.administrativeCapacity *
    (0.55 + previous.government.fiscalCapacity * 0.45) *
    (1 - implementationCost * 0.35)
  );
  const policyTarget = clamp(config.redistribution / 100);
  const priorAnnouncement = previous.government.announcedPolicy ?? 0.45;
  const priorImplementation = previous.government.implementedPolicy ?? 0.45;
  const announcedPolicy = clamp(
    priorAnnouncement + (policyTarget - priorAnnouncement) * policyChangeProbability * 0.08
  );
  const implementedPolicy = clamp(
    priorImplementation +
    (announcedPolicy - priorImplementation) *
    policyImplementationProbability / Math.max(2, config.institutionalLag)
  );
  const government = {
    ...previous.government,
    legitimacy: clamp(previous.government.legitimacy +
      (context.legitimacy ?? previous.government.legitimacy) * 0.025 -
      displacement * 0.012),
    policyLag: Math.max(1, config.institutionalLag),
    policyCrisis,
    coalitionSupport,
    implementationCost,
    policyChangeProbability,
    policyImplementationProbability,
    announcedPolicy,
    implementedPolicy,
    implementationBacklog: Math.max(0, announcedPolicy - implementedPolicy),
    fiscalCapacity: clamp(previous.government.fiscalCapacity + (capacityUtilization - 0.82) * 0.012)
  };
  const activeFirmAssets = sum(firms, firm => firm.capitalStock + firm.cash);
  const defaultLossRate = clamp(defaultLossThisYear / Math.max(1, activeFirmAssets + defaultLossThisYear));
  const averageInterestRate = weightedMean(
    firms, firm => firm.interestRate, firm => firm.capitalStock
  );
  const financialInstitution = {
    ...previous.financialInstitution,
    creditCapacity: clamp(previous.financialInstitution.creditCapacity +
      (averageProfit - 0.34) * 0.035 -
      (1 - capacityUtilization) * 0.025 -
      defaultLossRate * 0.42),
    riskAppetite: clamp(previous.financialInstitution.riskAppetite +
      (averageProfit - 0.34) * 0.02 - defaultLossRate * 0.24),
    loanLossRate: clamp((previous.financialInstitution.loanLossRate ?? 0) * 0.82 +
      defaultLossRate * 0.18),
    averageInterestRate
  };
  const firmLifecycle = {
    regionId,
    entries: (previous.firmLifecycle?.entries ?? 0) + entriesThisYear,
    defaults: (previous.firmLifecycle?.defaults ?? 0) + defaultsThisYear,
    lastYearEntries: entriesThisYear,
    lastYearDefaults: defaultsThisYear,
    lastYearDefaultLoss: defaultLossThisYear,
    nextIdBySector
  };
  const automation = previous.automation.map(item => {
    const firmsInSector = firms.filter(firm => firm.sectorId === item.sectorId);
    return {
      ...item,
      capability: clamp(aiAccess),
      utilization: clamp(mean(firmsInSector.map(firm => firm.automation)) * (0.88 + item.reliability * 0.12)),
      maintenanceBurden: clamp(0.04 + mean(firmsInSector.map(firm => firm.automation)) * 0.08)
    };
  });

  const next = {
    households, workers, firms, capitalOwners, government, laborOrganization,
    financialInstitution, firmLifecycle, automation, laborMarket
  };
  const householdMpc = weightedMean(households, household => household.mpc, household => household.populationWeight);
  const laborParticipation = weightedMean(households, household => household.laborParticipation, household => household.populationWeight);
  const householdTraining = weightedMean(households, household => household.training, household => household.populationWeight);
  const firmAutomation = weightedMean(firms, firm => firm.automation, firmWeight);
  const firmRetention = weightedMean(firms, firm => firm.retainedEarnings, firmWeight);
  const firmProductivity = weightedMean(firms, firm => firm.productivity, firmWeight);
  const firmLaborDemand = weightedMean(firms, firm => firm.laborDemand, firmWeight);
  const firmResearchInvestment = weightedMean(firms, firm => firm.researchInvestment, firmWeight);
  const workerWageIndex = laborMarket.wageIndex;
  const ownerRelocation = weightedMean(capitalOwners, owner => owner.relocatedCapital, owner => owner.wealth);
  const workerSkill = weightedMean(
    workers,
    worker => worker.skill,
    worker => worker.populationWeight
  );
  const workerSearchIntensity = weightedMean(
    workers,
    worker => worker.searchIntensity,
    worker => worker.populationWeight
  );
  const totalFirmCapital = sum(firms, firm => firm.capitalStock);
  const totalFirmCash = sum(firms, firm => firm.cash);
  const totalFirmDebt = sum(firms, firm => firm.debt);
  const totalFirmAssets = totalFirmCapital + totalFirmCash;
  const firmFinance = {
    activeFirmCount: firms.length,
    entriesThisYear,
    defaultsThisYear,
    cumulativeEntries: firmLifecycle.entries,
    cumulativeDefaults: firmLifecycle.defaults,
    averageLeverage: weightedMean(firms, firm => firm.leverage, firm => firm.capitalStock),
    debtToAssets: safeRatio(totalFirmDebt, totalFirmAssets),
    cashToAssets: safeRatio(totalFirmCash, totalFirmAssets),
    averageDefaultRisk: weightedMean(firms, firm => firm.defaultRisk, firm => firm.capitalStock),
    averageFinancialCapacity: weightedMean(firms, firm => firm.financialCapacity, firm => firm.capitalStock),
    creditCapacity: financialInstitution.creditCapacity,
    loanLossRate: financialInstitution.loanLossRate,
    averageInterestRate: financialInstitution.averageInterestRate,
    defaultLoss: defaultLossThisYear
  };

  return {
    state: next,
    laborMarket,
    firmFinance,
    aggregates: {
      householdMpc,
      laborParticipation,
      householdTraining,
      householdPoliticalParticipation,
      firmAutomation,
      firmRetention,
      firmProductivity: clamp(firmProductivity / 2),
      firmLaborDemand: clamp(firmLaborDemand / 1.12),
      firmResearchInvestment: clamp(firmResearchInvestment / 0.5),
      firmFinancialCapacity: firmFinance.averageFinancialCapacity,
      firmLeverage: clamp(firmFinance.averageLeverage / 2),
      firmDebtToAssets: clamp(firmFinance.debtToAssets),
      firmDefaultRisk: firmFinance.averageDefaultRisk,
      firmLiquidity: clamp(firmFinance.cashToAssets),
      firmInterestBurden: clamp(safeRatio(
        sum(firms, firm => firm.interestExpense),
        sum(firms, firm => firm.revenue),
        0
      )),
      workerWageIndex,
      workerEmploymentRate: laborMarket.employmentRate,
      workerVacancyRate: laborMarket.vacancyRate,
      workerJobToJobTransitionRate: laborMarket.jobToJobTransitionRate,
      workerCrossSectorTransitionRate: laborMarket.crossSectorTransitionRate,
      workerCrossSectorTransitionMass: laborMarket.crossSectorTransitionMass,
      workerAverageTransitionCost: laborMarket.averageTransitionCost,
      workerAiTaskExposure: laborMarket.averageAiTaskExposure,
      workerRobotTaskExposure: laborMarket.averageRobotTaskExposure,
      workerHumanComplementarity: laborMarket.averageHumanComplementarity,
      workerGrossTaskDisplacement: laborMarket.averageGrossTaskDisplacement,
      workerEffectiveTaskDisplacement: laborMarket.averageTaskDisplacement,
      workerSearchIntensity,
      groupEmploymentLowWealth: laborMarket.groupEmploymentRates.lowWealth ?? 0,
      groupEmploymentWorkers: laborMarket.groupEmploymentRates.workers ?? 0,
      groupEmploymentMiddle: laborMarket.groupEmploymentRates.middle ?? 0,
      groupEmploymentOwners: laborMarket.groupEmploymentRates.owners ?? 0,
      capitalExitPressure,
      lobbyingPressure,
      bargainingPower: laborOrganization.bargainingPower,
      governmentLegitimacy: government.legitimacy,
      policyCrisis: government.policyCrisis,
      coalitionSupport: government.coalitionSupport,
      implementationCost: government.implementationCost,
      policyChangeProbability: government.policyChangeProbability,
      policyImplementationProbability: government.policyImplementationProbability,
      announcedPolicy: government.announcedPolicy,
      implementedPolicy: government.implementedPolicy,
      implementationBacklog: government.implementationBacklog,
      ownerRelocation,
      creditCapacity: financialInstitution.creditCapacity,
      averageProfit,
      workerSkill
    }
  };
}
