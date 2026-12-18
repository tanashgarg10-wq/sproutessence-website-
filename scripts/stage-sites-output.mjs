import { cp, mkdir, rm, readFile } from "node:fs/promises";
import { resolve, relative, isAbsolute } from "node:path";

// Adapt this existing OpenNext build to the current Sites archive contract.
const project=resolve("."), destination=resolve("dist");
const rel=relative(project,destination);
if(rel!=="dist"||isAbsolute(rel))throw new Error("Unsafe build destination");
const hosting=JSON.parse(await readFile(resolve(".openai/hosting.json"),"utf8"));
if(!hosting.project_id||hosting.static)throw new Error("Expected the existing Worker-backed Site");
await rm(destination,{recursive:true,force:true});
await mkdir(resolve(destination,"server"),{recursive:true});
await mkdir(resolve(destination,".openai"),{recursive:true});
await cp(resolve(".open-next/worker.js"),resolve(destination,"server/index.js"));
await cp(resolve(".open-next/assets"),resolve(destination,"client"),{recursive:true});
await cp(resolve(".openai/hosting.json"),resolve(destination,".openai/hosting.json"));
await cp(resolve("drizzle"),resolve(destination,".openai/drizzle"),{recursive:true});
console.log("Sites Worker, public assets and schema migrations staged.");
