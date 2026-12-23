// Deterministic, bounded-rational agent layer for the Equitas hybrid SD-ABM prototype.
// Agent counts are representative computational actors, not observed population counts.
// All behavioral coefficients are explicit synthetic assumptions pending calibration.

const clamp = (value, min = 0, max = 1) =>
  Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const weightedMean = (items, value, weight) => {
  const totalWeight = items.reduce((total, item) => total + Math.max(0, weight(item)), 0);
  return totalWeight > 0 ? items.reduce((total, item) => total + value(item) * Math.max(0, weight(item)), 0) / totalWeight : 0;
};

export function initializeRegionalAgents(region, sectors, householdGroups) {
  const firms = sectors.flatMap(sector => [0, 1].map(index => ({
    id: `${region.id}:${sector.id}:firm-${index + 1}`,
    sectorId: sector.id,
    marketShare: index === 0 ? 0.62 : 0.38,
    productivity: 0.92 + index * 0.16,
    financialCapacity: 0.58 + index * 0.24,
    automation: clamp(sector.adoption * (0.92 + index * 0.08)),
    capital: sector.capitalStock * (index === 0 ? 0.62 : 0.38),
    retainedEarnings: 0.12 + index * 0.04,
    wageOffer: 0.92 + index * 0.12,
    relocated: 0
  })));

  const households = householdGroups.flatMap(group => [0, 1, 2].map(index => ({
    id: `${region.id}:${group.id}:household-${index + 1}`,
    groupId: group.id,
    populationWeight: group.populationShare / 3,
    wealth: [0.12, 0.42, 0.86][index] * (group.id === "owners" ? 2.4 : 1),
    skills: clamp(0.32 + index * 0.22 + group.wageShare * 0.35),
    mpc: clamp(group.mpc + (index - 1) * 0.035, 0.2, 0.99),
    employment: clamp(0.82 + index * 0.07),
    training: 0,
    savingsRate: 0.08 + index * 0.08
  })));

  const workers = sectors.flatMap(sector => [0, 1, 2].map(index => ({
    id: `${region.id}:${sector.id}:worker-${index + 1}`,
    sectorId: sector.id,
    skill: clamp(0.30 + index * 0.27),
    wage: 0.82 + index * 0.18,
    jobSecurity: 0.78 - sector.aiExposure * 0.25,
    automationExposure: sector.aiExposure * 0.65 + sector.robotExposure * 0.35,
    retrainingAccess: 0.35 + index * 0.2,
    bargainingCoverage: 0.5
  })));

  return {
    households,
    workers,
    firms,
    capitalOwners: [
      { id: `${region.id}:owner-domestic`, wealth: 0.55, riskTolerance: 0.48, mobility: 0.28, politicalInfluence: 0.35 },
      { id: `${region.id}:owner-institutional`, wealth: 0.95, riskTolerance: 0.62, mobility: 0.72, politicalInfluence: 0.72 },
      { id: `${region.id}:owner-employee-fund`, wealth: 0.32, riskTolerance: 0.38, mobility: 0.12, politicalInfluence: 0.22 }
    ],
    government: { legitimacy: 0.62, fiscalCapacity: 0.68, administrativeCapacity: 0.64, policyLag: 0 },
    laborOrganization: { density: 0.5, organizingCapacity: 0.48, bargainingPower: 0.5 },
    financialInstitution: { creditCapacity: 0.68, riskAppetite: 0.52, lendingStandard: 0.45 },
    automation: sectors.map(sector => ({
      sectorId: sector.id,
      capability: 0.2,
      utilization: 0.78,
      reliability: 0.94,
      maintenanceBurden: 0.06
    }))
  };
}

/**
 * Advance agents by one annual decision cycle.
 * Returns aggregate signals that feed the system-dynamics layer.
 * Inputs are normalized indices; no random draws are used, so runs are reproducible.
 */
export function stepRegionalAgents(previous, context) {
  if (!previous || !Array.isArray(previous.firms) || !Array.isArray(previous.workers) ||
      !Array.isArray(previous.households) || !Array.isArray(previous.capitalOwners)) {
    throw new Error("A complete initialized regional agent state is required.");
  }
  const { config, sectors, aiAccess, energyAvailability, laborSupply, capacityUtilization = 0.82 } = context;
  const sectorById = new Map(sectors.map(item => [item.sector.id, item]));
  const firms = previous.firms.map(firm => {
    const sector = sectorById.get(firm.sectorId);
    if (!sector) throw new Error(`Missing sector state for firm ${firm.id}.`);
    const wageSaving = sector.sector.labor * firm.wageOffer;
    const automationReturn = aiAccess * sector.feasibility * (0.32 + wageSaving * 0.42);
    const energyPenalty = (1 - energyAvailability) * sector.sector.energy * 0.38;
    const financingPenalty = (1 - firm.financialCapacity) * 0.16;
    const target = clamp(automationReturn - energyPenalty - financingPenalty, 0.02, 0.96);
    const investmentCapacity = clamp(firm.financialCapacity * (0.55 + capacityUtilization * 0.45));
    const adoption = clamp(firm.automation + (target - firm.automation) * 0.12 * investmentCapacity);
    const operatingMargin = clamp(
      0.34 + firm.productivity * 0.18 + adoption * 0.12 -
      sector.sector.energy * (1 - energyAvailability) * 0.2 -
      (1 - firm.financialCapacity) * 0.12
    );
    const relocationPressure = clamp(
      config.capitalMobility / 100 * (0.35 + config.capitalTax / 100 * 0.45) *
      (1 - firm.financialCapacity * 0.35)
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
    const wageOffer = clamp(
      firm.wageOffer + (sector.sector.labor * (1 - adoption) - 0.35) * 0.008,
      0.55,
      1.65
    );
    return { ...firm, automation: adoption, operatingMargin, retainedEarnings, researchInvestment, productivity, laborDemand, wageOffer, relocated };
  });

  const workers = previous.workers.map(worker => {
    const sector = sectorById.get(worker.sectorId);
    const displacement = sector ? sector.adoption * worker.automationExposure * config.taskSubstitution : 0;
    const training = clamp(worker.retrainingAccess * (0.035 + displacement * 0.12));
    const skill = clamp(worker.skill + training * (1 - worker.skill) - displacement * 0.012);
    const jobSecurity = clamp(worker.jobSecurity + skill * 0.018 - displacement * 0.055);
    const bargainingCoverage = clamp(
      previous.laborOrganization.density * (0.7 + worker.jobSecurity * 0.3)
    );
    return { ...worker, skill, jobSecurity, bargainingCoverage };
  });

  const households = previous.households.map(household => {
    const groupIncomeSecurity = household.employment * 0.58 + household.wealth * 0.22 +
      household.skills * 0.20;
    const precautionarySaving = clamp(0.18 - groupIncomeSecurity * 0.10 + (1 - household.employment) * 0.12, 0.03, 0.38);
    const mpc = clamp(household.mpc - precautionarySaving * 0.08 + household.wealth * 0.012, 0.2, 0.99);
    const training = clamp((household.training ?? 0) * 0.90 + (1 - household.skills) * 0.035);
    const skills = clamp(household.skills + training * 0.08);
    const laborParticipation = clamp(0.72 + skills * 0.18 + household.wealth * 0.04);
    const politicalParticipation = clamp(0.12 + (1 - groupIncomeSecurity) * 0.25);
    return { ...household, mpc, training, skills, savingsRate: precautionarySaving, laborParticipation, politicalParticipation };
  });

  const firmWeight = firm => {
    const sector = sectorById.get(firm.sectorId)?.sector;
    return (sector?.share ?? 0) * firm.marketShare;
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

  const displacement = weightedMean(workers, worker => 1 - worker.jobSecurity,
    worker => (sectorById.get(worker.sectorId)?.sector.share ?? 0) *
      (sectorById.get(worker.sectorId)?.sector.labor ?? 0));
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

  const government = {
    ...previous.government,
    legitimacy: clamp(previous.government.legitimacy +
      (context.legitimacy ?? previous.government.legitimacy) * 0.025 -
      displacement * 0.012),
    policyLag: Math.max(1, config.institutionalLag),
    fiscalCapacity: clamp(previous.government.fiscalCapacity + (capacityUtilization - 0.82) * 0.012)
  };
  const financialInstitution = {
    ...previous.financialInstitution,
    creditCapacity: clamp(previous.financialInstitution.creditCapacity +
      (averageProfit - 0.34) * 0.035 - (1 - capacityUtilization) * 0.025),
    riskAppetite: clamp(previous.financialInstitution.riskAppetite +
      (averageProfit - 0.34) * 0.02)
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
    financialInstitution, automation
  };
  const householdMpc = weightedMean(households, household => household.mpc, household => household.populationWeight);
  const laborParticipation = weightedMean(households, household => household.laborParticipation, household => household.populationWeight);
  const householdTraining = weightedMean(households, household => household.training, household => household.populationWeight);
  const householdPoliticalParticipation = weightedMean(households, household => household.politicalParticipation, household => household.populationWeight);
  const firmAutomation = weightedMean(firms, firm => firm.automation, firmWeight);
  const firmRetention = weightedMean(firms, firm => firm.retainedEarnings, firmWeight);
  const firmProductivity = weightedMean(firms, firm => firm.productivity, firmWeight);
  const firmLaborDemand = weightedMean(firms, firm => firm.laborDemand, firmWeight);
  const firmResearchInvestment = weightedMean(firms, firm => firm.researchInvestment, firmWeight);
  const workerWageIndex = weightedMean(workers, worker => worker.wage,
    worker => (sectorById.get(worker.sectorId)?.sector.share ?? 0) *
      (sectorById.get(worker.sectorId)?.sector.labor ?? 0));
  const capitalExitPressure = weightedMean(capitalOwners, owner => owner.exitIncentive, owner => owner.wealth);
  const lobbyingPressure = weightedMean(capitalOwners, owner => owner.politicalInfluence, owner => owner.wealth);
  return {
    state: next,
    aggregates: {
      householdMpc,
      laborParticipation,
      householdTraining,
      householdPoliticalParticipation,
      firmAutomation,
      firmRetention,
      firmProductivity,
      firmLaborDemand,
      firmResearchInvestment,
      workerWageIndex,
      capitalExitPressure,
      lobbyingPressure,
      bargainingPower: laborOrganization.bargainingPower,
      governmentLegitimacy: government.legitimacy,
      ownerRelocation: weightedMean(capitalOwners, owner => owner.relocatedCapital, owner => owner.wealth),
      creditCapacity: financialInstitution.creditCapacity,
      averageProfit,
      workerSkill: weightedMean(workers, worker => worker.skill,
        worker => (sectorById.get(worker.sectorId)?.sector.share ?? 0) *
          (sectorById.get(worker.sectorId)?.sector.labor ?? 0)),
      displacement
    }
  };
}
