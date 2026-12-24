import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {ONET_TASK_SCHEMA_VERSION,normalizeOnetTaskEvidence,buildOnetTaskSnapshot,validateOnetTaskSnapshot} from "./onet-task-data.js";
const taskRows=[
 {"O*NET-SOC Code":"15-1252.00",Title:"Software Developers","Task ID":"123",Task:"Write code, test software","Task Type":"Core","Incumbents Responding":"27",Date:"2026/06","Domain Source":"Incumbent"},
 {"O*NET-SOC Code":"15-1252.00",Title:"Software Developers","Task ID":"124",Task:"Review documentation","Task Type":"Supplemental","Incumbents Responding":"",Date:"2026/06","Domain Source":"Incumbent"}
];
const ratingRows=[
 {"O*NET-SOC Code":"15-1252.00","Task ID":"123","Scale ID":"IM","Scale Name":"Importance",Category:"","Data Value":"4.2",N:"27","Standard Error":"0.2","Lower CI Bound":"3.8","Upper CI Bound":"4.6","Recommend Suppress":"N",Date:"2026/06","Domain Source":"Incumbent"},
 {"O*NET-SOC Code":"15-1252.00","Task ID":"123","Scale ID":"FT","Scale Name":"Frequency",Category:"5","Data Value":"4.0",N:"27","Standard Error":"0.1","Lower CI Bound":"3.8","Upper CI Bound":"4.2","Recommend Suppress":"N",Date:"2026/06","Domain Source":"Incumbent"}
];
test("O*NET task normalization joins source ratings without inventing task weights",()=>{
 const diagnostics={};const tasks=normalizeOnetTaskEvidence(taskRows,ratingRows,diagnostics);
 assert.equal(tasks.length,2);assert.equal(tasks[0].occupationCode,"15-1252.00");assert.equal(tasks[0].taskType,"Core");
 assert.deepEqual(tasks[0].ratings.map(r=>r.scaleId),["FT","IM"]);
 assert.equal(tasks[0].ratings.find(r=>r.scaleId==="IM").dataValue,4.2);
 assert.equal(tasks[0].ratings.find(r=>r.scaleId==="FT").category,5);
 assert.equal(tasks[1].ratings.length,0);assert.equal(diagnostics.occupationCount,1);assert.equal(diagnostics.ratingCount,2);
});
test("O*NET normalization rejects duplicate task and task-scale keys",()=>{
 assert.throws(()=>normalizeOnetTaskEvidence([...taskRows,taskRows[0]],[]),/Duplicate O\*NET occupation-task/);
 assert.throws(()=>normalizeOnetTaskEvidence(taskRows,[...ratingRows,ratingRows[0]]),/Duplicate O\*NET task rating/);
});
test("O*NET snapshot validation checks task keys and rating values",()=>{
 const diagnostics={};const tasks=normalizeOnetTaskEvidence(taskRows,ratingRows,diagnostics);
 const snapshot=buildOnetTaskSnapshot({tasks,diagnostics,fetchedAt:"2026-12-24T00:00:00.000Z",taskSourceSha256:"a".repeat(64),ratingSourceSha256:"b".repeat(64),taskSourceBytes:100,ratingSourceBytes:200,taskSourceUrl:"https://example.test/tasks.csv",ratingSourceUrl:"https://example.test/ratings.csv"});
 assert.equal(snapshot.schemaVersion,ONET_TASK_SCHEMA_VERSION);assert.equal(validateOnetTaskSnapshot(snapshot).taskCount,2);
 const invalid=structuredClone(snapshot);invalid.tasks[0].ratings.push({...invalid.tasks[0].ratings[0]});
 assert.throws(()=>validateOnetTaskSnapshot(invalid),/Duplicate O\*NET rating scale/);
});
test("O*NET CLI parses paired local files and imports CSV with quoted commas",async()=>{
 const {parseArgs,importOnetFiles}=await import("../scripts/fetch-onet-task-data.mjs");
 assert.throws(()=>parseArgs(["--input-tasks=tasks.csv"]),/both/);assert.equal(parseArgs(["--output=custom.json"]).output,"custom.json");
 const dir=await mkdtemp(join(tmpdir(),"equitas-onet-"));
 try{
  const tasksPath=join(dir,"tasks.csv"),ratingsPath=join(dir,"ratings.csv");
  await writeFile(tasksPath,["O*NET-SOC Code,Title,Task ID,Task,Task Type,Incumbents Responding,Date,Domain Source",'15-1252.00,Software Developers,123,"Write code, test software",Core,27,2026/06,Incumbent'].join("\r\n"));
  await writeFile(ratingsPath,["O*NET-SOC Code,Title,Task ID,Task,Scale ID,Scale Name,Category,Data Value,N,Standard Error,Lower CI Bound,Upper CI Bound,Recommend Suppress,Date,Domain Source",'15-1252.00,Software Developers,123,"Write code, test software",IM,Importance,,4.2,27,0.2,3.8,4.6,N,2026/06,Incumbent'].join("\r\n"));
  const result=await importOnetFiles(tasksPath,ratingsPath);assert.equal(result.tasks.length,1);assert.equal(result.tasks[0].ratings[0].dataValue,4.2);
 }finally{await rm(dir,{recursive:true,force:true});}
});
