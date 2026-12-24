// Synthetic task and occupation archetypes for the Equitas MVP.
// These are explicit modeling assumptions, not measured occupational distributions.

export const TASK_FAMILIES = Object.freeze({
  routineCognitive: Object.freeze({ aiExposure: 0.92, roboticsExposure: 0.03, humanComplementarity: 0.12 }),
  nonRoutineCognitive: Object.freeze({ aiExposure: 0.72, roboticsExposure: 0.04, humanComplementarity: 0.64 }),
  interpersonal: Object.freeze({ aiExposure: 0.34, roboticsExposure: 0.07, humanComplementarity: 0.94 }),
  routineManual: Object.freeze({ aiExposure: 0.18, roboticsExposure: 0.90, humanComplementarity: 0.20 }),
  physicalMaintenance: Object.freeze({ aiExposure: 0.32, roboticsExposure: 0.74, humanComplementarity: 0.78 })
});
export const TASK_KEYS = Object.freeze(Object.keys(TASK_FAMILIES));

const profile = (id, label, taskWeights) => Object.freeze({
  id, label, taskWeights: Object.freeze(taskWeights)
});
const digitalServices = profile("digital-services", "Digital & market services", {
  routineCognitive: 0.38, nonRoutineCognitive: 0.32, interpersonal: 0.18,
  routineManual: 0.06, physicalMaintenance: 0.06
});
export const OCCUPATION_PROFILES = Object.freeze({
  primary: profile("field-operations", "Field operations", {
    routineCognitive: 0.08, nonRoutineCognitive: 0.10, interpersonal: 0.06,
    routineManual: 0.46, physicalMaintenance: 0.30
  }),
  manufacturing: profile("production-construction", "Production & construction", {
    routineCognitive: 0.12, nonRoutineCognitive: 0.12, interpersonal: 0.04,
    routineManual: 0.52, physicalMaintenance: 0.20
  }),
  energy: profile("infrastructure-technician", "Energy & infrastructure technician", {
    routineCognitive: 0.10, nonRoutineCognitive: 0.22, interpersonal: 0.06,
    routineManual: 0.20, physicalMaintenance: 0.42
  }),
  market: digitalServices,
  services: digitalServices,
  public: profile("care-education", "Care & education services", {
    routineCognitive: 0.10, nonRoutineCognitive: 0.18, interpersonal: 0.56,
    routineManual: 0.06, physicalMaintenance: 0.10
  })
});
export const DEFAULT_OCCUPATION_PROFILE = profile("generalist-services", "Generalist services", {
  routineCognitive: 0.20, nonRoutineCognitive: 0.20, interpersonal: 0.25,
  routineManual: 0.15, physicalMaintenance: 0.20
});

export function getOccupationProfile(sectorId) {
  return OCCUPATION_PROFILES[sectorId] ?? DEFAULT_OCCUPATION_PROFILE;
}

export function calculateTaskExposure(occupationProfile) {
  const weights = occupationProfile?.taskWeights;
  if (!weights || typeof weights !== "object") {
    throw new TypeError("An occupation profile with task weights is required.");
  }
  const unknownTasks = Object.keys(weights).filter(key => !TASK_FAMILIES[key]);
  if (unknownTasks.length) throw new Error("Unknown task family: " + unknownTasks.join(", "));
  const totalWeight = TASK_KEYS.reduce((total, key) => {
    const weight = weights[key] ?? 0;
    if (!Number.isFinite(weight) || weight < 0) {
      throw new Error("Task weights must be finite and nonnegative.");
    }
    return total + weight;
  }, 0);
  if (Math.abs(totalWeight - 1) > 1e-8) {
    throw new Error("Occupation task weights must sum to one.");
  }
  const weightedTaskMetric = selector => TASK_KEYS.reduce(
    (total, key) => total + (weights[key] ?? 0) * selector(TASK_FAMILIES[key]), 0
  );
  const aiTaskExposure = weightedTaskMetric(task => task.aiExposure);
  const robotTaskExposure = weightedTaskMetric(task => task.roboticsExposure);
  const humanComplementarity = weightedTaskMetric(task => task.humanComplementarity);
  return {
    aiTaskExposure, robotTaskExposure, humanComplementarity,
    automationExposure: 0.65 * aiTaskExposure + 0.35 * robotTaskExposure
  };
}

export function calculateTaskDisplacement(occupationProfile, {
  adoption = 0, taskSubstitution = 0, sectorComplementarity = 0
} = {}) {
  for (const [name, value] of Object.entries({ adoption, taskSubstitution, sectorComplementarity })) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(name + " must be a finite value between zero and one.");
    }
  }
  const exposure = calculateTaskExposure(occupationProfile);
  const grossDisplacement = adoption * exposure.automationExposure * taskSubstitution;
  const complementarityProtection = Math.min(
    0.25, sectorComplementarity * exposure.humanComplementarity * 0.35
  );
  const taskDisplacementByFamily = Object.fromEntries(TASK_KEYS.map(key => {
    const task = TASK_FAMILIES[key];
    const taskExposure = 0.65 * task.aiExposure + 0.35 * task.roboticsExposure;
    const taskProtection = Math.min(0.25, sectorComplementarity * task.humanComplementarity * 0.35);
    return [key, (occupationProfile.taskWeights[key] ?? 0) * adoption *
      taskExposure * taskSubstitution * (1 - taskProtection)];
  }));
  const effectiveDisplacement = TASK_KEYS.reduce(
    (total, key) => total + taskDisplacementByFamily[key], 0
  );
  return {
    ...exposure, grossDisplacement, complementarityProtection,
    effectiveDisplacement, taskDisplacementByFamily
  };
}


export function evaluateOccupationTransition(currentProfile, destinationProfile, {
  skillProfile = {},
  retrainingAccess = 0.5,
  employment = 1,
  automationPressure = 0,
  sourceDemand = 0.5,
  destinationDemand = 0.5,
  sourceWage = 0.5,
  destinationWage = 0.5,
  maxAnnualRate = 0.05
} = {}) {
  const boundedInputs = {
    retrainingAccess, employment, automationPressure,
    sourceDemand, destinationDemand, sourceWage, destinationWage, maxAnnualRate
  };
  for (const [name, value] of Object.entries(boundedInputs)) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(name + " must be a finite value between zero and one.");
    }
  }
  const currentExposure = calculateTaskExposure(currentProfile);
  const destinationExposure = calculateTaskExposure(destinationProfile);
  const skill = Object.fromEntries(TASK_KEYS.map(key => [key, clampSkill(skillProfile[key] ?? 0)]));
  const profileFit = profile => TASK_KEYS.reduce(
    (total, key) => total + (profile.taskWeights[key] ?? 0) * skill[key], 0
  );
  const currentSkillFit = profileFit(currentProfile);
  const destinationSkillFit = profileFit(destinationProfile);
  const taskDistance = 0.5 * TASK_KEYS.reduce(
    (total, key) => total + Math.abs(
      (currentProfile.taskWeights[key] ?? 0) - (destinationProfile.taskWeights[key] ?? 0)
    ), 0
  );
  const currentAttractiveness =
    currentSkillFit * 0.42 + sourceDemand * 0.28 + sourceWage * 0.15 +
    currentExposure.humanComplementarity * 0.15;
  const destinationAttractiveness =
    destinationSkillFit * 0.42 + destinationDemand * 0.28 + destinationWage * 0.15 +
    destinationExposure.humanComplementarity * 0.15;
  const rawAdvantage = destinationAttractiveness - currentAttractiveness;
  const transitionCost = taskDistance * (0.18 + (1 - retrainingAccess) * 0.52);
  const netAdvantage = rawAdvantage - transitionCost * 0.12;
  const readiness = clampSkill(
    automationPressure * 0.48 + (1 - employment) * 0.38 +
    Math.max(0, rawAdvantage) * 0.55 - transitionCost * 0.20 - 0.06
  );
  const eligible = destinationAttractiveness >
    currentAttractiveness + 0.015 + transitionCost * 0.08 &&
    destinationDemand > 0.18 && readiness > 0;
  const annualTransitionRate = eligible
    ? Math.min(maxAnnualRate,
      (0.004 + readiness * 0.06) * (0.30 + retrainingAccess * 0.70))
    : 0;

  return {
    currentSkillFit,
    destinationSkillFit,
    taskDistance,
    transferableSkillFit: destinationSkillFit,
    transitionCost,
    currentAttractiveness,
    destinationAttractiveness,
    netAdvantage,
    readiness,
    annualTransitionRate,
    eligible
  };
}

function clampSkill(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}
