import test from "node:test";
import assert from "node:assert/strict";
import {
  runSimulation, DEFAULTS, scenarioConfig, BASE_YEAR, END_YEAR,
  SECTORS, HOUSEHOLD_GROUPS, POVERTY_CONSUMPTION_THRESHOLD
} from "./simulation.js";

test("simulation returns one deterministic annual row per model year", () => {
  const rows = runSimulation(DEFAULTS);
  assert.equal(rows.length, END_YEAR - BASE_YEAR + 1);
  assert.equal(rows[0].year, BASE_YEAR);
  assert.equal(rows.at(-1).year, END_YEAR);
  assert.deepEqual(runSimulation(DEFAULTS), rows);
});

test("regional populations reconcile with cohort stocks and annual flows", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    const regionalTotal = row.regions.reduce((sum, region) => sum + region.population, 0);
    assert.ok(Math.abs(row.population - regionalTotal) < 1e-8);
    for (const region of row.regions) {
      const cohortTotal = region.age.children + region.age.working + region.age.older;
      assert.ok(Math.abs(region.population - cohortTotal) < 1e-8);
      assert.ok(region.age.children >= 0 && region.age.working >= 0 && region.age.older >= 0);
    }
  }
  for (let i = 1; i < rows.length; i++) {
    const prior = rows[i - 1];
    const row = rows[i];
    const expected = prior.population + row.flows.births - row.flows.deaths + row.flows.netMigration;
    assert.ok(Math.abs(row.population - expected) < 1e-7, "population accounting mismatch in " + row.year);
  }
});

test("MVP has five sectors and four representative household groups", () => {
  assert.equal(SECTORS.length, 5);
  assert.ok(Math.abs(SECTORS.reduce((n, sector) => n + sector.share, 0) - 1) < 1e-12);
  assert.equal(HOUSEHOLD_GROUPS.length, 4);
  assert.ok(Math.abs(HOUSEHOLD_GROUPS.reduce((n, group) => n + group.populationShare, 0) - 1) < 1e-12);
  for (const region of runSimulation(DEFAULTS)[0].regions) {
    assert.equal(region.sectors.length, 5);
    assert.equal(region.households.length, 4);
  }
});

test("sector state persists across annual transitions and baseline labor is not structurally under-staffed", () => {
  const rows = runSimulation(DEFAULTS);
  assert.ok(rows[0].employmentRate > 0.85, "baseline employment should not collapse from initialization arithmetic");
  for (const row of rows) {
    for (const region of row.regions) {
      assert.ok(region.sectors.every(sector =>
        Number.isFinite(sector.share) && sector.share > 0 &&
        Number.isFinite(sector.baseOutput) && sector.baseOutput > 0 &&
        Number.isFinite(sector.baseWorkers) && sector.baseWorkers > 0 &&
        Number.isFinite(sector.adoption) && sector.adoption >= 0 && sector.adoption <= 1
      ), "sector state was not carried forward in " + row.year);
    }
  }
});

test("regional aggregate median uses population weights", () => {
  for (const row of runSimulation(DEFAULTS)) {
    const ordered = [...row.regions].sort((a, b) => a.medianConsumption - b.medianConsumption);
    const halfPopulation = row.population / 2;
    let cumulative = 0;
    let expected = ordered.at(-1).medianConsumption;
    for (const region of ordered) {
      cumulative += region.population;
      if (cumulative >= halfPopulation) {
        expected = region.medianConsumption;
        break;
      }
    }
    assert.ok(Math.abs(row.medianConsumption - expected) < 1e-8, "population-weighted median mismatch in " + row.year);
  }
});

test("initial conditions respect user-selected capital tax and bargaining controls", () => {
  const rows = runSimulation({ ...DEFAULTS, capitalTax: 0, bargaining: 0 });
  for (const region of rows[0].regions) {
    assert.equal(region.capitalTaxEffective, 0);
    assert.equal(region.bargaining, 0);
  }
});

test("production, ownership and sector adoption are explicitly represented", () => {
  const row = runSimulation(DEFAULTS).at(-1);
  for (const region of row.regions) {
    assert.ok(region.gdp > 0);
    assert.ok(region.sectors.every(sector => sector.output >= 0 && sector.automationAdoption >= 0 && sector.automationAdoption <= 1));
    assert.ok(Math.abs(region.employeeOwnership + region.publicOwnership + region.privateOwnership - 100) < 1e-8);
    assert.ok(region.accounts.automationSurplus >= 0);
  }
});

test("government budgets reconcile and debt stocks cannot become negative", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    assert.ok(Math.abs(row.fiscalBalance - (row.governmentRevenue - row.governmentExpenditure)) < 1e-7);
    for (const region of row.regions) {
      assert.ok(Math.abs(region.fiscalBalance - (region.governmentRevenue - region.governmentExpenditure)) < 1e-7);
      assert.ok(region.debt >= 0);
      assert.ok(region.governmentRevenue >= 0 && region.governmentExpenditure >= 0);
    }
  }
});

test("household distribution outputs are finite and population-weighted", () => {
  for (const row of runSimulation(DEFAULTS)) {
    for (const region of row.regions) {
      const shares = region.households.reduce((sum, group) => sum + group.populationShare, 0);
      assert.ok(Math.abs(shares - 1) < 1e-12);
      assert.ok(region.households.every(group =>
        Number.isFinite(group.incomeIndex) &&
        Number.isFinite(group.disposableIncomeIndex) &&
        Number.isFinite(group.consumptionIndex) &&
        group.consumptionIndex >= 0
      ));
      assert.ok(region.povertyRate >= 0 && region.povertyRate <= 1);
      assert.ok(region.medianConsumption >= 0 && region.bottom20Consumption >= 0);
    }
  }
});

test("technology, institution and resource indicators remain bounded", () => {
  const names = [
    "baseline", "redistribution", "socialized", "population_decline",
    "concentrated", "shared_decline", "boycott_exit", "agi_concentrated",
    "agi_shared", "energy_constraints", "policy_capture", "underconsumption",
    "strong_demand", "weak_demand"
  ];
  for (const name of names) {
    for (const row of runSimulation(scenarioConfig(name))) {
      for (const key of ["redistribution", "bargaining", "legitimacy", "demand"]) {
        assert.ok(row[key] >= 0 && row[key] <= 100, key + " out of bounds for " + name + " in " + row.year);
      }
      for (const key of ["employmentRate", "povertyRate", "unemploymentRate"]) {
        assert.ok(row[key] >= 0 && row[key] <= 1, key + " out of bounds for " + name + " in " + row.year);
      }
      for (const region of row.regions) {
        assert.ok(region.energy >= 0 && region.energy <= 1);
        assert.ok(region.aiAccess >= 0 && region.aiAccess <= 1);
        assert.ok(region.robots >= 0 && region.robots <= 1);
      }
    }
  }
});

test("demand assumptions affect investment and economic trajectories", () => {
  const strong = runSimulation(scenarioConfig("strong_demand"));
  const weak = runSimulation(scenarioConfig("weak_demand"));
  assert.notEqual(strong.at(-1).investment, weak.at(-1).investment);
});

test("identical configurations produce identical output", () => {
  assert.deepEqual(runSimulation(DEFAULTS), runSimulation(DEFAULTS));
});


test("regional hybrid model advances household, worker, firm and institutional agents", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    for (const region of row.regions) {
      assert.ok(region.agentSummary, "regional agent aggregates should be exposed");
      assert.ok(Number.isFinite(region.agentSummary.householdMpc));
      assert.ok(Number.isFinite(region.agentSummary.firmAutomation));
      assert.ok(Number.isFinite(region.agentSummary.bargainingPower));
      assert.ok(Number.isFinite(region.agentSummary.governmentLegitimacy));
      assert.ok(region.agentSummary.governmentLegitimacy >= 0 && region.agentSummary.governmentLegitimacy <= 1);
      for (const key of ["householdTraining", "householdPoliticalParticipation", "firmProductivity",
        "firmLaborDemand", "firmResearchInvestment", "workerWageIndex", "ownerRelocation"]) {
        assert.ok(Number.isFinite(region.agentSummary[key]), key + " should be finite");
      }
      assert.ok(region.agentSummary.householdMpc >= 0 && region.agentSummary.householdMpc <= 1);
      assert.ok(region.agentSummary.firmAutomation >= 0 && region.agentSummary.firmAutomation <= 1);
      for (const key of ["workerEmploymentRate", "workerVacancyRate", "workerWageIndex",
        "workerSearchIntensity", "workerAverageTransitionCost", "workerAiTaskExposure", "workerRobotTaskExposure",
        "workerHumanComplementarity", "workerGrossTaskDisplacement", "workerEffectiveTaskDisplacement",
        "groupEmploymentLowWealth", "groupEmploymentWorkers",
        "groupEmploymentMiddle", "groupEmploymentOwners", "policyCrisis", "coalitionSupport",
        "implementationCost", "policyChangeProbability", "policyImplementationProbability",
        "announcedPolicy", "implementedPolicy", "implementationBacklog"]) {
        assert.ok(Number.isFinite(region.agentSummary[key]), key + " should be finite");
        assert.ok(region.agentSummary[key] >= 0 && region.agentSummary[key] <= 1);
      }
      assert.ok(region.laborMarket);
      assert.ok(region.laborMarket.employmentRate >= 0 && region.laborMarket.employmentRate <= 1);
      assert.ok(Number.isFinite(region.laborMarket.jobToJobTransitionRate));
      assert.ok(region.laborMarket.jobToJobTransitionRate >= 0 &&
        region.laborMarket.jobToJobTransitionRate <= 1);
      for (const key of ["averageAiTaskExposure", "averageRobotTaskExposure",
        "averageHumanComplementarity", "averageGrossTaskDisplacement", "averageTaskDisplacement"]) {
        assert.ok(Number.isFinite(region.laborMarket[key]) &&
          region.laborMarket[key] >= 0 && region.laborMarket[key] <= 1,
        key + " should be finite and bounded");
      }
      for (const sector of Object.values(region.laborMarket.sectors)) {
        assert.ok(sector.occupationId && sector.occupationLabel);
        assert.ok(Number.isFinite(sector.averageTaskDisplacement) &&
          sector.averageTaskDisplacement >= 0 && sector.averageTaskDisplacement <= 1);
      }
      assert.ok(Math.abs(
        Object.values(region.laborMarket.groupLaborIncomeShares).reduce((total, value) => total + value, 0) - 1
      ) < 1e-8);
      assert.ok(region.agents.households.length >= 4);
      assert.ok(region.agents.workers.length >= 5);
      assert.ok(region.agents.firms.length >= 5);
      assert.ok(region.agents.capitalOwners.length >= 2);
      assert.ok(region.agents.government);
      assert.ok(region.agents.laborOrganization);
      assert.ok(region.agents.financialInstitution);
      assert.ok(region.agents.automation.length === SECTORS.length);
    }
  }
});

test("agent-mediated household and firm decisions influence regional outcomes", () => {
  const baseline = runSimulation(DEFAULTS);
  const concentrated = runSimulation(scenarioConfig("agi_concentrated"));
  assert.notEqual(
    baseline.at(-1).regions[0].agentSummary.firmAutomation,
    concentrated.at(-1).regions[0].agentSummary.firmAutomation
  );
  assert.notEqual(
    baseline.at(-1).regions[0].medianConsumption,
    concentrated.at(-1).regions[0].medianConsumption
  );
});


test("regional labor matching reconciles employment, wages, firm vacancies and household income shares", () => {
  for (const row of runSimulation(DEFAULTS)) {
    for (const region of row.regions) {
      const labor = region.laborMarket;
      assert.ok(region.employed <= region.laborDemand + 1e-8);
      assert.ok(region.employmentRatio >= 0 && region.employmentRatio <= 1);
      assert.ok(region.unemploymentRate >= 0 && region.unemploymentRate <= 1);
      assert.ok(Math.abs(region.employmentRatio + region.unemploymentRate - 1) < 1e-10);
      assert.ok(labor.totalEmployment <= labor.totalSupply + 1e-9);
      assert.ok(labor.totalWageBill >= 0);
      assert.ok(Number.isFinite(labor.crossSectorTransitionRate) &&
        labor.crossSectorTransitionRate >= 0 && labor.crossSectorTransitionRate <= 0.05);
      assert.ok(labor.crossSectorTransitionMass >= 0);
      assert.ok(Number.isFinite(labor.averageTransitionCost) &&
        labor.averageTransitionCost >= 0 && labor.averageTransitionCost <= 1);
      for (const sector of region.sectors) {
        assert.ok(sector.employmentRate >= 0 && sector.employmentRate <= 1);
        assert.ok(sector.laborFulfillmentRate >= 0 && sector.laborFulfillmentRate <= 1);
        assert.ok(sector.vacancyRate >= 0 && sector.vacancyRate <= 1);
      }
      for (const group of region.households) {
        assert.ok(group.employmentRate >= 0 && group.employmentRate <= 1);
        assert.ok(group.laborIncomeShare >= 0 && group.laborIncomeShare <= 1);
        const transitionRate = labor.groupJobToJobTransitionRates[group.id];
        assert.ok(Number.isFinite(transitionRate) && transitionRate >= 0 && transitionRate <= 1,
          "group-level job-to-job transition rate must be finite and bounded");
        const crossSectorRate = labor.groupCrossSectorTransitionRates[group.id];
        assert.ok(Number.isFinite(crossSectorRate) && crossSectorRate >= 0 && crossSectorRate <= 0.05,
          "group-level cross-sector transition rate must be finite and bounded");
      }
    }
  }
});

test("labor scarcity and bargaining affect labor income distribution and realized labor share", () => {
  const baseline = runSimulation(DEFAULTS);
  const lowBargaining = runSimulation({ ...DEFAULTS, bargaining: 0 });
  const highBargaining = runSimulation({ ...DEFAULTS, bargaining: 95 });
  assert.notEqual(
    lowBargaining.at(-1).regions[0].laborMarket.wageIndex,
    highBargaining.at(-1).regions[0].laborMarket.wageIndex
  );
  assert.notEqual(
    baseline.at(-1).regions[0].laborShare,
    lowBargaining.at(-1).regions[0].laborShare
  );
});


test("government keeps policy adoption, announcement and implementation as separate states", () => {
  for (const row of runSimulation(DEFAULTS)) {
    for (const region of row.regions) {
      const government = region.agents.government;
      assert.ok(government.policyChangeProbability >= 0 && government.policyChangeProbability <= 1);
      assert.ok(government.policyImplementationProbability >= 0 && government.policyImplementationProbability <= 1);
      assert.ok(government.announcedPolicy >= 0 && government.announcedPolicy <= 1);
      assert.ok(government.implementedPolicy >= 0 && government.implementedPolicy <= 1);
      assert.ok(government.implementationBacklog >= 0 && government.implementationBacklog <= 1);
      assert.ok(government.implementedPolicy <= government.announcedPolicy + 1e-10);
    }
  }
});


test("firm finance diagnostics expose reconciled representative balance sheets", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    for (const region of row.regions) {
      assert.ok(region.firmFinance, "firm finance summary should be exposed");
      assert.equal(region.firmFinance.activeFirmCount, region.agents.firms.length);
      assert.ok(region.firmFinance.debtToAssets >= 0);
      assert.ok(region.firmFinance.averageDefaultRisk >= 0 && region.firmFinance.averageDefaultRisk <= 1);
      assert.ok(region.firmFinance.creditCapacity >= 0 && region.firmFinance.creditCapacity <= 1);
      for (const firm of region.agents.firms) {
        assert.ok(firm.capitalStock >= 0 && firm.cash >= 0 && firm.debt >= 0);
        assert.ok(Math.abs(firm.equity - (firm.capitalStock + firm.cash - firm.debt)) < 1e-7);
      }
      for (const sector of region.sectors) {
        const active = region.agents.firms.filter(firm => firm.sectorId === sector.id);
        assert.ok(active.length <= 2, "firm representatives must remain bounded per sector");
        if (active.length) {
          assert.ok(Math.abs(active.reduce((total, firm) => total + firm.marketShare, 0) - 1) < 1e-8);
        }
      }
    }
  }
});


test("household balance sheets reconcile assets, liabilities and annual saving over the full horizon", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    for (const region of row.regions) {
      assert.ok(region.householdFinance);
      assert.ok(region.householdFinance.averageAssets >= 0);
      assert.ok(region.householdFinance.averageDebt >= 0);
      assert.ok(Number.isFinite(region.householdFinance.averageNetWorth));
      assert.ok(region.householdFinance.debtToAssets >= 0 && region.householdFinance.debtToAssets <= 1.5);
      assert.equal(region.agents.households.length, HOUSEHOLD_GROUPS.length * 3);
      for (const household of region.agents.households) {
        assert.ok(household.liquidAssets >= 0 && household.housingAssets >= 0);
        assert.ok(household.housingDebt >= 0 && household.consumerDebt >= 0);
        assert.ok(Math.abs(household.netWorth -
          (household.liquidAssets + household.housingAssets - household.housingDebt - household.consumerDebt)) < 1e-7);
        assert.ok(Math.abs(household.netWorthChange -
          (household.savingsFlow + household.housingCapitalGain)) < 1e-7);
      }
      for (const group of region.households) {
        assert.ok(Number.isFinite(group.netWorth));
        assert.ok(group.totalAssets >= 0 && group.totalDebt >= 0 && group.debtToAssets >= 0);
      }
    }
  }
  assert.notEqual(rows.at(-1).regions[0].householdFinance.averageNetWorth,
    rows[0].regions[0].householdFinance.averageNetWorth);
});


test("2025 poverty proxy reflects the explicit household wage distribution", () => {
  const baseline = runSimulation(DEFAULTS)[0];
  assert.equal(baseline.povertyThreshold, POVERTY_CONSUMPTION_THRESHOLD);
  assert.ok(baseline.povertyGap >= 0 && baseline.povertyGap <= 1);
  assert.equal(POVERTY_CONSUMPTION_THRESHOLD, 30);
  assert.ok(baseline.povertyRate > 0,
    "the initial baseline should not erase the low-wealth group from the poverty measure");

  const lowWealthGroups = baseline.regions.map(region => {
    const lowWealth = region.households.find(group => group.id === "lowWealth");
    const incomeShares = region.laborMarket.groupLaborIncomeShares;
    const shareTotal = Object.values(incomeShares).reduce((total, value) => total + value, 0);
    assert.ok(Math.abs(shareTotal - 1) < 1e-8,
      "distribution-adjusted labor income shares must reconcile");
    assert.ok(incomeShares.lowWealth < 0.25,
      "low-wealth households must not receive a population-proportional wage share");
    return lowWealth.consumptionIndex < region.povertyThreshold;
  });
  assert.ok(lowWealthGroups.some(Boolean),
    "at least one baseline archetype should identify low-wealth consumption below the synthetic threshold");
});

test("poverty gap evolves continuously even when threshold headcount plateaus", () => {
  const rows = runSimulation(DEFAULTS);
  assert.ok(rows.every(row => Number.isFinite(row.povertyGap) && row.povertyGap >= 0 && row.povertyGap <= 1));
  assert.ok(rows.some((row, index) => index > 0 &&
    Math.abs(row.povertyGap - rows[index - 1].povertyGap) > 1e-8),
  "poverty gap should respond to changing household consumption across simulation years");
  for (const row of rows) {
    const regionalGap = row.regions.reduce((total, region) => total + region.povertyGap * region.population, 0) / row.population;
    assert.ok(Math.abs(regionalGap - row.povertyGap) < 1e-8,
      "global poverty gap must reconcile with population-weighted regional gaps");
  }
});

test("poverty gap responds to different distribution policy paths", () => {
  const concentrated = runSimulation(scenarioConfig("concentrated")).at(-1);
  const redistribution = runSimulation(scenarioConfig("redistribution")).at(-1);
  assert.ok(Math.abs(concentrated.povertyGap - redistribution.povertyGap) > 1e-6,
    "different distribution policy paths should produce different poverty-gap outcomes");
  assert.ok(Math.abs(concentrated.povertyRate - redistribution.povertyRate) > 1e-6 ||
    Math.abs(concentrated.povertyGap - redistribution.povertyGap) > 1e-6);
});


test("household distribution exposes each group's poverty shortfall against the regional threshold", () => {
  const rows = runSimulation(DEFAULTS);
  for (const row of rows) {
    for (const region of row.regions) {
      const weightedGap = region.households.reduce((total, group) => {
        const shortfall = Math.max(0, region.povertyThreshold - group.consumptionIndex) /
          region.povertyThreshold;
        assert.ok(Number.isFinite(shortfall) && shortfall >= 0 && shortfall <= 1);
        return total + shortfall * group.populationShare;
      }, 0);
      assert.ok(Math.abs(weightedGap - region.povertyGap) < 1e-8,
        "group-level shortfalls must reconcile to the regional poverty gap");
    }
  }
});


test("extreme but UI-valid control bundles preserve regional, fiscal and household invariants", () => {
  const configurations = [
    {
      name: "high automation, scarce energy and concentrated ownership",
      config: {
        ...DEFAULTS,
        aiGrowth: 18, robotics: 15, redistribution: 0, bargaining: 0,
        fertility: -1.2, migration: -3, taskSubstitution: 1,
        capitalTax: 0, inheritanceTax: 0, ubi: 0, consumptionPropensity: 30,
        publicServices: 0, employeeOwnership: 0, capitalMobility: 100,
        institutionalLag: 2, energyConstraint: 40, lobbyingIntensity: 100,
        demandFeedback: 25
      }
    },
    {
      name: "shared automation gains, strong services and high demand",
      config: {
        ...DEFAULTS,
        aiGrowth: 18, robotics: 15, redistribution: 100, bargaining: 100,
        fertility: 1, migration: 3, taskSubstitution: 0.1,
        capitalTax: 60, inheritanceTax: 60, ubi: 30, consumptionPropensity: 100,
        publicServices: 40, employeeOwnership: 50, capitalMobility: 0,
        institutionalLag: 25, energyConstraint: 120, lobbyingIntensity: 0,
        demandFeedback: 175
      }
    }
  ];

  for (const { name, config } of configurations) {
    const rows = runSimulation(config);
    assert.equal(rows.length, END_YEAR - BASE_YEAR + 1, name);
    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      assert.ok(Number.isFinite(row.population) && row.population > 0, name + " global population");
      assert.ok(Number.isFinite(row.gdp) && row.gdp > 0, name + " global output");
      assert.ok(Number.isFinite(row.povertyGap) && row.povertyGap >= 0 && row.povertyGap <= 1,
        name + " global poverty gap");
      assert.ok(Number.isFinite(row.employmentRate) && row.employmentRate >= 0 && row.employmentRate <= 1,
        name + " global employment");
      const regionalPopulation = row.regions.reduce((total, region) => total + region.population, 0);
      assert.ok(Math.abs(regionalPopulation - row.population) < 1e-7, name + " regional population reconciliation");

      for (const region of row.regions) {
        assert.ok(region.population > 0 && Number.isFinite(region.gdp) && region.gdp > 0,
          name + " regional stocks and output");
        assert.ok(Number.isFinite(region.debt) && region.debt >= 0, name + " public debt");
        assert.ok(Math.abs(region.fiscalBalance -
          (region.governmentRevenue - region.governmentExpenditure)) < 1e-7,
        name + " fiscal identity");
        assert.ok(Math.abs(region.employeeOwnership + region.publicOwnership +
          region.privateOwnership - 100) < 1e-7, name + " ownership shares");

        const populationShare = region.households.reduce((total, group) => total + group.populationShare, 0);
        const laborIncomeShare = Object.values(region.laborMarket.groupLaborIncomeShares)
          .reduce((total, share) => total + share, 0);
        assert.ok(Math.abs(populationShare - 1) < 1e-10, name + " household population shares");
        assert.ok(Math.abs(laborIncomeShare - 1) < 1e-8, name + " household labor-income shares");

        for (const group of region.households) {
          for (const key of ["incomeIndex", "disposableIncomeIndex", "consumptionIndex",
            "netWorth", "totalAssets", "totalDebt", "debtToAssets", "employmentRate"]) {
            assert.ok(Number.isFinite(group[key]), name + " household " + group.id + " " + key);
          }
          assert.ok(group.consumptionIndex >= 0 && group.totalAssets >= 0 && group.totalDebt >= 0,
            name + " nonnegative household values");
          assert.ok(group.employmentRate >= 0 && group.employmentRate <= 1,
            name + " household employment bounds");
        }

        for (const household of region.agents.households) {
          assert.ok(household.liquidAssets >= 0 && household.housingAssets >= 0 &&
            household.housingDebt >= 0 && household.consumerDebt >= 0,
          name + " nonnegative household balance-sheet components");
          assert.ok(Math.abs(household.netWorth -
            (household.liquidAssets + household.housingAssets -
              household.housingDebt - household.consumerDebt)) < 1e-7,
          name + " household balance-sheet identity");
          assert.ok(Math.abs(household.netWorthChange -
            (household.savingsFlow + household.housingCapitalGain)) < 1e-7,
          name + " household net-worth flow identity");
        }

        for (const firm of region.agents.firms) {
          assert.ok(firm.capitalStock >= 0 && firm.cash >= 0 && firm.debt >= 0,
            name + " nonnegative firm balance-sheet components");
          assert.ok(Math.abs(firm.equity -
            (firm.capitalStock + firm.cash - firm.debt)) < 1e-7,
          name + " firm balance-sheet identity");
        }
      }

      if (index > 0) {
        const prior = rows[index - 1];
        const expectedPopulation = prior.population + row.flows.births -
          row.flows.deaths + row.flows.netMigration;
        assert.ok(Math.abs(row.population - expectedPopulation) < 1e-6,
          name + " population stock-flow identity in " + row.year);
      }
    }
  }
});

test("automation ownership contrasts remain visible in each economic archetype", () => {
  const concentrated = runSimulation(scenarioConfig("agi_concentrated")).at(-1);
  const shared = runSimulation(scenarioConfig("agi_shared")).at(-1);
  assert.equal(concentrated.regions.length, 3);
  assert.equal(shared.regions.length, 3);

  for (let index = 0; index < concentrated.regions.length; index++) {
    const concentratedRegion = concentrated.regions[index];
    const sharedRegion = shared.regions[index];
    const differences = concentratedRegion.households.map(group => {
      const comparison = sharedRegion.households.find(item => item.id === group.id);
      assert.ok(comparison, "matching household group should exist in the shared-gains path");
      return Math.abs(group.consumptionIndex - comparison.consumptionIndex);
    });
    assert.ok(differences.filter(delta => delta > 1e-6).length >= 2,
      "ownership regime should produce group-level consumption differences in " +
        concentratedRegion.id);
  }
});
