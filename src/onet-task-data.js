// O*NET task evidence normalization. Ratings remain source observations, not automation scores.
export const ONET_RELEASE = "31.1";
export const ONET_TASK_SCHEMA_VERSION = "equitas-onet-task-evidence-v1";
export const ONET_TASK_SOURCE = "https://www.onetcenter.org/database.html";
const numeric = value => {
  if (value == null || String(value).trim() === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error("O*NET numeric field is invalid: " + value);
  return number;
};
export function normalizeOnetTaskEvidence(taskRows, ratingRows, diagnostics = {}) {
  if (!Array.isArray(taskRows) || !Array.isArray(ratingRows)) throw new TypeError("O*NET task and rating rows must be arrays.");
  const tasks = new Map();
  for (const row of taskRows) {
    const occupationCode = String(row["O*NET-SOC Code"] ?? "").trim();
    const taskId = String(row["Task ID"] ?? "").trim();
    const task = String(row.Task ?? "").trim();
    if (!/^\d{2}-\d{4}\.\d{2}$/.test(occupationCode) || !/^\d+$/.test(taskId) || !task) {
      diagnostics.invalidTaskRows = (diagnostics.invalidTaskRows ?? 0) + 1; continue;
    }
    const key = occupationCode + "|" + taskId;
    if (tasks.has(key)) throw new Error("Duplicate O*NET occupation-task key: " + key);
    tasks.set(key, {
      occupationCode, occupationTitle: String(row.Title ?? "").trim(),
      taskId: Number(taskId), task,
      taskType: ["Core", "Supplemental"].includes(String(row["Task Type"] ?? "").trim()) ? String(row["Task Type"]).trim() : null,
      incumbentsResponding: numeric(row["Incumbents Responding"]),
      dateUpdated: String(row.Date ?? "").trim() || null,
      domainSource: String(row["Domain Source"] ?? "").trim() || null,
      ratings: []
    });
  }
  const ratingKeys = new Set();
  for (const row of ratingRows) {
    const occupationCode = String(row["O*NET-SOC Code"] ?? "").trim();
    const taskId = String(row["Task ID"] ?? "").trim();
    const scaleId = String(row["Scale ID"] ?? "").trim();
    const key = occupationCode + "|" + taskId;
    const task = tasks.get(key);
    if (!task) { diagnostics.unmatchedRatingRows = (diagnostics.unmatchedRatingRows ?? 0) + 1; continue; }
    if (!scaleId) { diagnostics.invalidRatingRows = (diagnostics.invalidRatingRows ?? 0) + 1; continue; }
    const ratingKey = key + "|" + scaleId;
    if (ratingKeys.has(ratingKey)) throw new Error("Duplicate O*NET task rating: " + ratingKey);
    ratingKeys.add(ratingKey);
    const dataValue = numeric(row["Data Value"]);
    if (dataValue === null) { diagnostics.missingRatingValues = (diagnostics.missingRatingValues ?? 0) + 1; continue; }
    task.ratings.push({
      scaleId, scaleName: String(row["Scale Name"] ?? "").trim() || null,
      category: numeric(row.Category), dataValue, sampleSize: numeric(row.N),
      standardError: numeric(row["Standard Error"]),
      lowerConfidenceBound: numeric(row["Lower CI Bound"]),
      upperConfidenceBound: numeric(row["Upper CI Bound"]),
      recommendSuppress: String(row["Recommend Suppress"] ?? "").trim().toUpperCase() === "Y",
      dateUpdated: String(row.Date ?? "").trim() || null,
      domainSource: String(row["Domain Source"] ?? "").trim() || null
    });
  }
  for (const task of tasks.values()) task.ratings.sort((a,b)=>a.scaleId.localeCompare(b.scaleId));
  const result=[...tasks.values()].sort((a,b)=>a.occupationCode.localeCompare(b.occupationCode)||a.taskId-b.taskId);
  diagnostics.taskCount=result.length;
  diagnostics.occupationCount=new Set(result.map(row=>row.occupationCode)).size;
  diagnostics.taskWithRatings=result.filter(row=>row.ratings.length).length;
  diagnostics.ratingCount=result.reduce((n,row)=>n+row.ratings.length,0);
  diagnostics.coreTaskCount=result.filter(row=>row.taskType==="Core").length;
  diagnostics.supplementalTaskCount=result.filter(row=>row.taskType==="Supplemental").length;
  diagnostics.scaleIds=[...new Set(result.flatMap(row=>row.ratings.map(r=>r.scaleId)))].sort();
  return result;
}
export function buildOnetTaskSnapshot({tasks,diagnostics,fetchedAt=new Date().toISOString(),taskSourceSha256,ratingSourceSha256,taskSourceBytes,ratingSourceBytes,taskSourceUrl,ratingSourceUrl}) {
  if (!Array.isArray(tasks)||!tasks.length) throw new Error("No valid O*NET occupation-task records were imported.");
  return {
    schemaVersion:ONET_TASK_SCHEMA_VERSION,
    metadata:{
      datasetId:"onet-"+ONET_RELEASE+"-task-evidence",
      source:"U.S. Department of Labor, Employment and Training Administration; O*NET 31.1 Database",
      sourceUrl:ONET_TASK_SOURCE,release:ONET_RELEASE,fetchedAt,
      occupationCount:diagnostics.occupationCount,taskCount:tasks.length,ratingCount:diagnostics.ratingCount,
      ratingScaleIds:diagnostics.scaleIds,
      ratingSemantics:"Original O*NET task rating scales and values; not normalized into AI exposure, robotics exposure, task time shares or automation probabilities.",
      geography:"United States occupational taxonomy; not a global occupation distribution.",
      classification:"O*NET-SOC taxonomy as supplied by O*NET release 31.1; no automatic ISCO-08 crosswalk applied.",
      sourceFiles:{
        taskStatements:{url:taskSourceUrl,sha256:taskSourceSha256,bytes:taskSourceBytes},
        taskRatings:{url:ratingSourceUrl,sha256:ratingSourceSha256,bytes:ratingSourceBytes}
      },
      license:"CC BY 4.0 for downloadable O*NET database files; attribution and change disclosure required.",
      diagnostics
    },tasks
  };
}
export function validateOnetTaskSnapshot(snapshot) {
  const errors=[];
  if(snapshot?.schemaVersion!==ONET_TASK_SCHEMA_VERSION) errors.push("Unsupported O*NET task snapshot schema.");
  if(!snapshot?.metadata?.release||!Array.isArray(snapshot?.tasks)||!snapshot.tasks.length) errors.push("O*NET snapshot requires release metadata and task records.");
  if(errors.length) throw new Error(errors.join(" "));
  const keys=new Set();
  for(const task of snapshot.tasks){
    if(!/^\d{2}-\d{4}\.\d{2}$/.test(task.occupationCode)||!Number.isInteger(task.taskId)||!task.task) errors.push("Invalid O*NET occupation-task record.");
    const key=task.occupationCode+"|"+task.taskId;
    if(keys.has(key)) errors.push("Duplicate O*NET occupation-task record: "+key);
    keys.add(key);
    const scales=new Set();
    for(const rating of task.ratings){
      if(!rating.scaleId||!Number.isFinite(rating.dataValue)) errors.push("Invalid O*NET task rating: "+key);
      if(scales.has(rating.scaleId)) errors.push("Duplicate O*NET rating scale: "+key+"|"+rating.scaleId);
      scales.add(rating.scaleId);
    }
  }
  if(errors.length) throw new Error(errors.slice(0,25).join(" "));
  return {occupationCount:new Set(snapshot.tasks.map(t=>t.occupationCode)).size,taskCount:snapshot.tasks.length,ratingCount:snapshot.tasks.reduce((n,t)=>n+t.ratings.length,0)};
}
