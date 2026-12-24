#!/usr/bin/env node
import {createHash} from "node:crypto";
import {createReadStream,createWriteStream} from "node:fs";
import {access,mkdir,rm,stat,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {Readable} from "node:stream";
import {pipeline} from "node:stream/promises";
import {parseIlostatCsvStream} from "../src/labor-calibration.js";
import {buildOnetTaskSnapshot,normalizeOnetTaskEvidence,validateOnetTaskSnapshot} from "../src/onet-task-data.js";
const RELEASE="31.1";
const BASE="https://www.onetcenter.org/dl_files/database/db_"+RELEASE.replace(".","_")+"_csv/";
export const ONET_FILES=Object.freeze({tasks:BASE+"task_statements.csv",ratings:BASE+"task_ratings.csv"});
export function parseArgs(argv){
 const args={tasksInput:null,ratingsInput:null,output:"data/raw/onet-"+RELEASE+"-task-evidence.json",refresh:false,help:false};
 for(const arg of argv){
  if(arg==="--help"||arg==="-h") args.help=true;
  else if(arg==="--refresh") args.refresh=true;
  else if(arg.startsWith("--input-tasks=")) args.tasksInput=arg.slice(14);
  else if(arg.startsWith("--input-ratings=")) args.ratingsInput=arg.slice(16);
  else if(arg.startsWith("--output=")) args.output=arg.slice(9);
  else throw new Error("Unknown argument: "+arg);
 }
 if(Boolean(args.tasksInput)!==Boolean(args.ratingsInput)) throw new Error("Specify both --input-tasks and --input-ratings when using local files.");
 if(args.refresh&&args.tasksInput) throw new Error("--refresh cannot be combined with local input files.");
 return args;
}
async function download(url,output){
 let lastError;
 for(let attempt=1;attempt<=4;attempt++){
  try{
   const response=await fetch(url,{headers:{"User-Agent":"Equitas research data importer","Accept":"text/csv,*/*"},signal:AbortSignal.timeout(180000)});
   if(!response.ok||!response.body) throw new Error("O*NET returned HTTP "+response.status);
   await mkdir(dirname(output),{recursive:true});
   await pipeline(Readable.fromWeb(response.body),createWriteStream(output));
   const size=(await stat(output)).size;
   if(size<100) throw new Error("Downloaded O*NET file is unexpectedly small.");
   return size;
  }catch(error){lastError=error;await rm(output,{force:true}).catch(()=>{});if(attempt<4) await new Promise(r=>setTimeout(r,attempt*2000));}
 }
 throw new Error("O*NET download failed after retries: "+(lastError?.message??lastError));
}
async function hashFile(path){const hash=createHash("sha256");for await(const chunk of createReadStream(path))hash.update(chunk);return hash.digest("hex");}
async function readCsv(path){
 const rows=[];let headers=null;
 for await(const values of parseIlostatCsvStream(createReadStream(path))){
  if(!headers){headers=values.map(v=>String(v).replace(/^\uFEFF/,"").trim());continue;}
  if(values.length===1&&values[0]==="")continue;
  const row={};for(let i=0;i<headers.length;i++)row[headers[i]]=values[i]??"";rows.push(row);
 }
 if(!headers)throw new Error("O*NET CSV is empty: "+path);
 return rows;
}
export async function importOnetFiles(tasksPath,ratingsPath){
 const [taskRows,ratingRows]=await Promise.all([readCsv(tasksPath),readCsv(ratingsPath)]);
 const diagnostics={taskSourceRows:taskRows.length,ratingSourceRows:ratingRows.length};
 return {tasks:normalizeOnetTaskEvidence(taskRows,ratingRows,diagnostics),diagnostics};
}
async function main(argv=process.argv.slice(2)){
 const args=parseArgs(argv);
 if(args.help){process.stdout.write("Equitas O*NET task evidence importer\nUsage: npm run data:fetch:onet -- [--input-tasks=tasks.csv --input-ratings=ratings.csv] [--output=path.json] [--refresh]\nImports O*NET 31.1 task statements and original ratings; it does not estimate automation exposure.\n");return;}
 const tasksPath=resolve(process.cwd(),args.tasksInput??"data/raw/onet-"+RELEASE+"-task_statements.csv");
 const ratingsPath=resolve(process.cwd(),args.ratingsInput??"data/raw/onet-"+RELEASE+"-task_ratings.csv");
 const output=resolve(process.cwd(),args.output);
 if(args.tasksInput){
  for(const path of [tasksPath,ratingsPath])try{await access(path);}catch{throw new Error("Specified O*NET input file does not exist: "+path);}
 }else{
  for(const [path,url] of [[tasksPath,ONET_FILES.tasks],[ratingsPath,ONET_FILES.ratings]]){
   let exists=false;try{await access(path);exists=true;}catch{}
   if(!exists||args.refresh){process.stdout.write("Downloading "+url+"\n");await download(url,path);}
  }
 }
 process.stdout.write("Parsing O*NET "+RELEASE+" task statements and ratings...\n");
 const imported=await importOnetFiles(tasksPath,ratingsPath);
 const [taskStat,ratingStat]=await Promise.all([stat(tasksPath),stat(ratingsPath)]);
 const [taskHash,ratingHash]=await Promise.all([hashFile(tasksPath),hashFile(ratingsPath)]);
 const snapshot=buildOnetTaskSnapshot({...imported,taskSourceSha256:taskHash,ratingSourceSha256:ratingHash,taskSourceBytes:taskStat.size,ratingSourceBytes:ratingStat.size,taskSourceUrl:ONET_FILES.tasks,ratingSourceUrl:ONET_FILES.ratings});
 const validation=validateOnetTaskSnapshot(snapshot);
 snapshot.metadata.snapshotSha256=createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
 await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(snapshot)+"\n","utf8");
 process.stdout.write("Saved "+validation.taskCount+" tasks across "+validation.occupationCount+" occupations with "+validation.ratingCount+" ratings to "+output+"\n");
 process.stdout.write(JSON.stringify(snapshot.metadata.diagnostics,null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{process.stderr.write("O*NET import failed: "+(error?.stack||error)+"\n");process.exitCode=1;});
