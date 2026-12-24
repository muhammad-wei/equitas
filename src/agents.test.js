import test from "node:test";
import assert from "node:assert/strict";
import { initializeRegionalAgents, settleHouseholdBalanceSheets, stepRegionalAgents } from "./agents.js";
import { TASK_KEYS, TASK_FAMILIES } from "./task-model.js";

const sectors = [
  { id: "manufacturing", share: 0.5, labor: 0.54, capital: 0.68, aiExposure: 0.44, robotExposure: 0.72, energy: 0.92, adoption: 0.18, capitalStock: 100 },
  { id: "services", share: 0.5, labor: 0.66, capital: 0.48, aiExposure: 0.78, robotExposure: 0.18, energy: 0.42, adoption: 0.12, capitalStock: 100 }
];
const households = [
  { id: "lowWealth", populationShare: 0.5, wageShare: 0.2, mpc: 0.96 },
  { id: "owners", populationShare: 0.5, wageShare: 0.8, mpc: 0.48 }
];
const config = {
  capitalMobility: 25, capitalTax: 26, taskSubstitution: 0.55,
  lobbyingIntensity: 35, bargaining: 50, institutionalLag: 8
};
const context = {
  config, sectors: sectors.map(sector => ({ sector, feasibility: 0.6, adoption: sector.adoption })),
  aiAccess: 0.5, energyAvailability: 0.9, laborSupply: 100, capacityUtilization: 0.82
};

test("initializes all eight SPEC agent categories with stable identities", () => {
  const state = initializeRegionalAgents({ id: "test" }, sectors, households);
  for (const key of ["households", "workers", "firms", "capitalOwners", "government",
    "laborOrganization", "financialInstitution", "automation"]) {
    assert.ok(state[key], key + " agent category missing");
  }
  assert.equal(state.firms.length, sectors.length * 2);
  assert.equal(state.workers.length, sectors.length * households.length);
  assert.equal(state.households.length, households.length * 3);
  const workerMassByGroup = Object.fromEntries(households.map(group => [
    group.id,
    state.workers.filter(worker => worker.groupId === group.id)
      .reduce((total, worker) => total + worker.populationWeight, 0)
  ]));
  for (const group of households) {
    assert.ok(Math.abs(workerMassByGroup[group.id] - group.populationShare) < 1e-10,
      "regional worker mass should reconcile to each household group's population share");
  }
  assert.ok(Math.abs(state.workers.reduce((total, worker) => total + worker.populationWeight, 0) - 1) < 1e-10);

  assert.deepEqual(
    [...new Set(state.workers.map(worker => worker.groupId))].sort(),
    households.map(group => group.id).sort()
  );

  for (const worker of state.workers) {
    assert.ok(worker.occupationId);
    assert.ok(Math.abs(Object.values(worker.taskWeights).reduce((total, value) => total + value, 0) - 1) < 1e-10);
    assert.deepEqual(Object.keys(worker.skillProfile).sort(), [...TASK_KEYS].sort());
    assert.ok(Object.values(worker.skillProfile).every(value => value >= 0 && value <= 1));
    assert.ok(Number.isFinite(worker.aiTaskExposure) && worker.aiTaskExposure >= 0 && worker.aiTaskExposure <= 1);
    assert.ok(Number.isFinite(worker.robotTaskExposure) && worker.robotTaskExposure >= 0 && worker.robotTaskExposure <= 1);
  }
});

test("agent decisions are deterministic, finite and bounded", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const first = stepRegionalAgents(initial, context);
  const second = stepRegionalAgents(initial, context);
  assert.deepEqual(first, second);
  for (const value of Object.values(first.aggregates)) {
    assert.ok(Number.isFinite(value));
    assert.ok(value >= 0 && value <= 1);
  }
  for (const firm of first.state.firms) {
    assert.ok(firm.automation >= 0 && firm.automation <= 1);
    assert.ok(firm.retainedEarnings >= 0 && firm.retainedEarnings <= 1);
    assert.ok(firm.laborDemand >= 0.18 && firm.laborDemand <= 1.12);
    assert.ok(firm.researchInvestment >= 0 && firm.researchInvestment <= 1);
    assert.ok(firm.productivity >= 0.5 && firm.productivity <= 2);
  }
  for (const household of first.state.households) {
    assert.ok(household.training >= 0 && household.training <= 1);
    assert.ok(household.skills >= 0 && household.skills <= 1);
    assert.ok(household.politicalParticipation >= 0 && household.politicalParticipation <= 1);
  }
  for (const worker of first.state.workers) {
    assert.ok(worker.skill >= 0 && worker.skill <= 1);
    assert.ok(worker.jobSecurity >= 0 && worker.jobSecurity <= 1);
  }
});

test("energy scarcity and capital constraints reduce firm automation investment", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const abundant = stepRegionalAgents(initial, context).aggregates.firmAutomation;
  const constrained = stepRegionalAgents(initial, {
    ...context, energyAvailability: 0.45
  }).aggregates.firmAutomation;
  assert.ok(constrained < abundant);
});

test("higher displacement pressure strengthens organizing response", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const low = stepRegionalAgents(initial, {
    ...context, config: { ...config, taskSubstitution: 0.1 }
  }).aggregates.bargainingPower;
  const high = stepRegionalAgents(initial, {
    ...context, config: { ...config, taskSubstitution: 0.95 }
  }).aggregates.bargainingPower;
  assert.ok(high >= low);
});


test("labor market matches weighted workers to firm vacancies without over-allocating", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const result = stepRegionalAgents(initial, context);
  const market = result.laborMarket;
  assert.ok(market.employmentRate >= 0 && market.employmentRate <= 1);
  assert.ok(market.vacancyRate >= 0 && market.vacancyRate <= 1);
  assert.ok(market.wageIndex >= 0 && market.wageIndex <= 1);
  for (const sector of sectors) {
    const sectorMarket = market.sectors[sector.id];
    assert.ok(sectorMarket.employmentRate >= 0 && sectorMarket.employmentRate <= 1);
    assert.ok(sectorMarket.fulfillmentRate >= 0 && sectorMarket.fulfillmentRate <= 1);
    assert.ok(sectorMarket.vacancyRate >= 0 && sectorMarket.vacancyRate <= 1);
  }
  for (const worker of result.state.workers) {
    assert.ok(worker.employment >= 0 && worker.employment <= 1);
    assert.ok(worker.searchIntensity >= 0 && worker.searchIntensity <= 1);
    assert.ok(worker.wage >= 0 && worker.wage <= 1.8);
    assert.ok(worker.employerTenure >= 0);
    assert.ok(worker.cumulativeJobToJobMoves >= 0);
    assert.deepEqual(Object.keys(worker.skillProfile).sort(), [...TASK_KEYS].sort());
    assert.ok(Object.values(worker.skillProfile).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    assert.ok(worker.grossTaskDisplacement >= worker.displacement);
    assert.ok(worker.complementarityProtection >= 0 && worker.complementarityProtection <= 0.25);
    assert.ok(Math.abs(
      Object.values(worker.taskDisplacementByFamily).reduce((total, value) => total + value, 0) -
      worker.displacement
    ) < 1e-10);
  }
  assert.ok(result.laborMarket.jobToJobTransitionRate >= 0 &&
    result.laborMarket.jobToJobTransitionRate <= 1);
  for (const sector of sectors) {
    const firms = result.state.firms.filter(firm => firm.sectorId === sector.id);
    assert.ok(Math.abs(firms.reduce((total, firm) => total + firm.marketShare, 0) - 1) < 1e-10);
    assert.ok(firms.every(firm => firm.workersHired <= firm.marketShare * firm.laborDemand + 1e-9));
  }
});

test("higher collective bargaining power raises matched wage offers", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const weak = stepRegionalAgents(initial, context).laborMarket.wageIndex;
  const strongState = {
    ...initial,
    laborOrganization: { ...initial.laborOrganization, density: 0.95, bargainingPower: 0.95 }
  };
  const strong = stepRegionalAgents(strongState, context).laborMarket.wageIndex;
  assert.ok(strong > weak);
});

test("household-group employment and labor-income shares reconcile to the matched worker pool", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const { laborMarket } = stepRegionalAgents(initial, context);
  const employment = Object.values(laborMarket.groupEmploymentRates);
  const incomeShares = Object.values(laborMarket.groupLaborIncomeShares);
  assert.equal(employment.length, households.length);
  assert.ok(employment.every(value => value >= 0 && value <= 1));
  assert.ok(Math.abs(incomeShares.reduce((total, value) => total + value, 0) - 1) < 1e-10);
});


test("political crisis and organized coalition pressure raise policy adoption probability", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const stable = stepRegionalAgents(initial, {
    ...context, legitimacy: 0.95, unemploymentRate: 0.02, inequality: 0.25, energyAvailability: 1
  }).aggregates.policyChangeProbability;
  const crisis = stepRegionalAgents(initial, {
    ...context, legitimacy: 0.15, unemploymentRate: 0.65, inequality: 0.80, energyAvailability: 0.55
  }).aggregates.policyChangeProbability;
  assert.ok(crisis > stable);
});

test("lobbying and capital exit pressure reduce policy adoption probability", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const open = stepRegionalAgents(initial, {
    ...context, config: { ...config, lobbyingIntensity: 5, capitalMobility: 5, capitalTax: 8 }
  }).aggregates.policyChangeProbability;
  const captured = stepRegionalAgents(initial, {
    ...context, config: { ...config, lobbyingIntensity: 95, capitalMobility: 95, capitalTax: 55 }
  }).aggregates.policyChangeProbability;
  assert.ok(open > captured);
});

test("administrative and fiscal capacity constrain policy implementation separately from adoption", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const strongCapacity = {
    ...initial,
    government: { ...initial.government, administrativeCapacity: 0.95, fiscalCapacity: 0.95 }
  };
  const weakCapacity = {
    ...initial,
    government: { ...initial.government, administrativeCapacity: 0.20, fiscalCapacity: 0.20 }
  };
  const strong = stepRegionalAgents(strongCapacity, context).aggregates.policyImplementationProbability;
  const weak = stepRegionalAgents(weakCapacity, context).aggregates.policyImplementationProbability;
  assert.ok(strong > weak);
});


test("firm balance sheets reconcile and financial indicators remain bounded", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  for (const firm of initial.firms) {
    assert.ok(firm.capitalStock > 0 && firm.cash >= 0 && firm.debt >= 0);
    assert.ok(Math.abs(firm.equity - (firm.capitalStock + firm.cash - firm.debt)) < 1e-9);
  }
  const result = stepRegionalAgents(initial, context);
  assert.ok(result.firmFinance.activeFirmCount >= sectors.length);
  assert.ok(result.firmFinance.debtToAssets >= 0);
  assert.ok(result.firmFinance.averageDefaultRisk >= 0 && result.firmFinance.averageDefaultRisk <= 1);
  assert.ok(result.firmFinance.creditCapacity >= 0 && result.firmFinance.creditCapacity <= 1);
  for (const firm of result.state.firms) {
    assert.ok(firm.capitalStock >= 0 && firm.cash >= 0 && firm.debt >= 0);
    assert.ok(Math.abs(firm.equity - (firm.capitalStock + firm.cash - firm.debt)) < 1e-8);
    assert.ok(firm.defaultRisk >= 0 && firm.defaultRisk <= 1);
    assert.ok(firm.financialCapacity >= 0 && firm.financialCapacity <= 1);
  }
});

test("insolvent firms exit and viable credit conditions permit replacement entry", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const targetId = initial.firms.find(firm => firm.sectorId === "manufacturing").id;
  let state = {
    ...initial,
    firms: initial.firms.map(firm => firm.id === targetId
      ? {
          ...firm,
          cash: 0,
          debt: firm.capitalStock * 5,
          equity: firm.capitalStock - firm.capitalStock * 5,
          financialCapacity: 0.02,
          distressYears: 0
        }
      : firm)
  };
  for (let year = 0; year < 5; year++) {
    state = stepRegionalAgents(state, {
      ...context,
      capacityUtilization: 0.48,
      energyAvailability: 0.50,
      config: { ...config, capitalTax: 55 }
    }).state;
  }
  assert.ok(state.firmLifecycle.defaults >= 1, "the distressed incumbent should default");
  assert.ok(state.firmLifecycle.entries >= 1, "a viable sector should admit a replacement firm");
  for (const sector of sectors) {
    const active = state.firms.filter(firm => firm.sectorId === sector.id);
    assert.ok(active.length <= 2, "representative firm count should remain bounded");
    if (active.length) {
      assert.ok(Math.abs(active.reduce((total, firm) => total + firm.marketShare, 0) - 1) < 1e-8);
    }
  }
});

test("firm credit constraints feed back into financial capacity and automation decisions", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const constrained = {
    ...initial,
    firms: initial.firms.map(firm => ({
      ...firm,
      debt: firm.capitalStock * 1.25,
      cash: firm.capitalStock * 0.005,
      financialCapacity: 0.08
    })),
    financialInstitution: { ...initial.financialInstitution, creditCapacity: 0.18 }
  };
  const healthyResult = stepRegionalAgents(initial, context);
  const constrainedResult = stepRegionalAgents(constrained, context);
  const healthyCapex = healthyResult.state.firms.reduce((total, firm) => total + firm.capex, 0);
  const constrainedCapex = constrainedResult.state.firms.reduce((total, firm) => total + firm.capex, 0);
  assert.ok(constrainedCapex < healthyCapex, "tight finance should constrain realized capex");
  assert.ok(
    constrainedResult.firmFinance.averageFinancialCapacity < healthyResult.firmFinance.averageFinancialCapacity
  );
});


test("household settlement reconciles saving, housing purchases, mortgage debt and net worth", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const groupAccounts = households.map(group => ({
    id: group.id, incomeIndex: 100, disposableIncomeIndex: 100, consumptionIndex: 72
  }));
  const settled = settleHouseholdBalanceSheets(initial.households, groupAccounts, { creditCapacity: 0.68 });
  assert.ok(settled.summary.averageAssets > 0);
  assert.ok(settled.summary.averageDebt >= 0);
  assert.ok(settled.summary.averageNetWorth > 0);
  assert.ok(settled.summary.averageMortgageOriginations > 0);
  for (const household of settled.households) {
    assert.ok(household.liquidAssets >= 0 && household.housingAssets >= 0);
    assert.ok(household.housingDebt >= 0 && household.consumerDebt >= 0);
    assert.ok(Math.abs(household.netWorth -
      (household.liquidAssets + household.housingAssets - household.housingDebt - household.consumerDebt)) < 1e-10);
    assert.ok(Math.abs(household.netWorthChange -
      (household.savingsFlow + household.housingCapitalGain)) < 1e-9);
  }
});

test("household mortgage originations respond to credit availability", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const groupAccounts = households.map(group => ({
    id: group.id, incomeIndex: 100, disposableIncomeIndex: 100, consumptionIndex: 70
  }));
  const constrained = settleHouseholdBalanceSheets(initial.households, groupAccounts, { creditCapacity: 0.15 });
  const available = settleHouseholdBalanceSheets(initial.households, groupAccounts, { creditCapacity: 0.90 });
  assert.ok(available.summary.averageMortgageOriginations > constrained.summary.averageMortgageOriginations);
});


test("workers switch active employers when a competing firm materially improves its offer", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const manufacturingFirms = initial.firms.filter(firm => firm.sectorId === "manufacturing");
  const incumbent = manufacturingFirms[0];
  const challenger = manufacturingFirms[1];
  const worker = {
    ...initial.workers.find(item => item.sectorId === "manufacturing"),
    populationWeight: 1,
    sectorWeight: 1,
    employment: 1,
    employerId: incumbent.id,
    employerTenure: 4,
    cumulativeJobToJobMoves: 0,
    searchIntensity: 0.95,
    jobSecurity: 0.35
  };
  const state = {
    ...initial,
    workers: [worker],
    firms: initial.firms.map(firm => {
      if (firm.id === incumbent.id) {
        return { ...firm, marketShare: 0.02, wageOffer: 0.55, productivity: 0.55 };
      }
      if (firm.id === challenger.id) {
        return { ...firm, marketShare: 0.98, wageOffer: 1.65, productivity: 1.9 };
      }
      return firm;
    })
  };
  const result = stepRegionalAgents(state, context);
  const movedWorker = result.state.workers[0];

  assert.equal(movedWorker.jobToJobTransition, true);
  assert.notEqual(movedWorker.employerId, incumbent.id);
  assert.equal(movedWorker.employerId, challenger.id);
  assert.equal(movedWorker.employerTenure, 1);
  assert.equal(movedWorker.cumulativeJobToJobMoves, 1);
  assert.ok(result.laborMarket.jobToJobTransitionRate > 0);
  assert.ok(result.laborMarket.jobToJobTransitionRate <= 1);
  assert.equal(result.laborMarket.groupJobToJobTransitionRates[worker.groupId], 1);
});


test("re-employment after an incumbent firm exits is not counted as a job-to-job transition", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const manufacturingFirms = initial.firms.filter(firm => firm.sectorId === "manufacturing");
  const exitedEmployer = manufacturingFirms[0];
  const survivingFirm = manufacturingFirms[1];
  const worker = {
    ...initial.workers.find(item => item.sectorId === "manufacturing"),
    populationWeight: 1,
    sectorWeight: 1,
    employment: 1,
    employerId: exitedEmployer.id,
    employerTenure: 4,
    cumulativeJobToJobMoves: 0
  };
  const state = {
    ...initial,
    workers: [worker],
    firms: initial.firms.filter(firm => firm.id !== exitedEmployer.id).map(firm =>
      firm.id === survivingFirm.id
        ? { ...firm, marketShare: 1, wageOffer: 1.45, productivity: 1.5 }
        : firm
    )
  };
  const result = stepRegionalAgents(state, context);
  const rehiredWorker = result.state.workers[0];

  assert.ok(rehiredWorker.employerId);
  assert.notEqual(rehiredWorker.employerId, exitedEmployer.id);
  assert.equal(rehiredWorker.jobToJobTransition, false);
  assert.equal(rehiredWorker.cumulativeJobToJobMoves, 0);
  assert.equal(result.laborMarket.jobToJobTransitionRate, 0);
  assert.equal(result.laborMarket.groupJobToJobTransitionRates[worker.groupId], 0);
});


test("task-aware displacement responds to sector complementarity and decomposes by task", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const makeRun = sectorComplementarity => stepRegionalAgents(initial, {
    ...context,
    sectors: context.sectors.map(item => ({
      ...item, adoption: 0.82, sector: { ...item.sector, complementarity: sectorComplementarity }
    }))
  });
  const low = makeRun(0);
  const high = makeRun(0.9);
  const workerId = initial.workers.find(worker => worker.sectorId === "manufacturing")?.id;
  const lowWorker = low.state.workers.find(worker => worker.id === workerId);
  const highWorker = high.state.workers.find(worker => worker.id === workerId);
  assert.ok(highWorker.displacement < lowWorker.displacement);
  assert.ok(highWorker.complementarityProtection > lowWorker.complementarityProtection);
  for (const worker of high.state.workers) {
    assert.equal(Object.keys(worker.taskDisplacementByFamily).length, TASK_KEYS.length);
    assert.ok(TASK_KEYS.every(key => Number.isFinite(worker.skillProfile[key])));
    assert.ok(Math.abs(Object.values(worker.taskDisplacementByFamily)
      .reduce((total, value) => total + value, 0) - worker.displacement) < 1e-10);
  }
});


test("cross-sector mobility conserves household-group labor mass and responds to labor demand", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const source = {
    ...initial.workers.find(worker => worker.sectorId === "manufacturing" && worker.groupId === "lowWealth"),
    employment: 0.15,
    retrainingAccess: 1,
    jobSecurity: 0.20,
    searchIntensity: 0.90,
    skillProfile: {
      routineCognitive: 0.78,
      nonRoutineCognitive: 0.82,
      interpersonal: 0.80,
      routineManual: 0.68,
      physicalMaintenance: 0.88
    }
  };
  const destination = {
    ...initial.workers.find(worker => worker.sectorId === "services" && worker.groupId === "lowWealth"),
    employment: 0.82
  };
  const state = { ...initial, workers: [source, destination] };
  const mobilityContext = {
    ...context,
    config: { ...config, taskSubstitution: 1 },
    sectors: [
      {
        sector: { ...sectors[0], aiExposure: 0.98, complementarity: 0.04 },
        feasibility: 0.8, adoption: 0.95
      },
      {
        sector: { ...sectors[1], aiExposure: 0.05, complementarity: 0.92 },
        feasibility: 0.8, adoption: 0.95
      }
    ]
  };
  const result = stepRegionalAgents(state, mobilityContext);
  const movedSource = result.state.workers.find(worker => worker.sectorId === "manufacturing");
  const movedDestination = result.state.workers.find(worker => worker.sectorId === "services");

  assert.ok(result.laborMarket.crossSectorTransitionMass > 0,
    "a highly exposed, unemployed cohort should move toward stronger destination demand");
  assert.ok(movedSource.populationWeight < source.populationWeight);
  assert.ok(movedDestination.populationWeight > destination.populationWeight);
  assert.ok(movedSource.populationWeight >= 0 && movedDestination.populationWeight >= 0);
  assert.ok(Math.abs(
    movedSource.populationWeight + movedDestination.populationWeight -
    source.populationWeight - destination.populationWeight
  ) < 1e-10);
  assert.ok(result.laborMarket.crossSectorTransitionRate > 0 &&
    result.laborMarket.crossSectorTransitionRate <= 0.05);
  assert.ok(result.laborMarket.groupCrossSectorTransitionRates.lowWealth > 0);
  assert.ok(result.laborMarket.crossSectorFlows["manufacturing->services"] > 0);
  assert.ok(movedDestination.crossSectorInflowMass > 0);
  assert.ok(movedDestination.averageTransitionCost >= 0 &&
    movedDestination.averageTransitionCost <= 1);
});

test("cross-sector mobility does not manufacture mass when the destination cohort is unavailable", () => {
  const initial = initializeRegionalAgents({ id: "test" }, sectors, households);
  const onlySource = {
    ...initial.workers.find(worker => worker.sectorId === "manufacturing"),
    populationWeight: 0.4,
    employment: 0.1,
    retrainingAccess: 1,
    displacement: 0.9
  };
  const result = stepRegionalAgents({ ...initial, workers: [onlySource] }, context);
  assert.equal(result.laborMarket.crossSectorTransitionMass, 0);
  assert.equal(result.state.workers.length, 1);
  assert.ok(result.state.workers[0].populationWeight >= 0);
});
