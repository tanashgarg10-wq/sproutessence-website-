import { timingSafeEqual } from "node:crypto";
import { runtimeValue } from "@/lib/owner/db";
import { runJobs } from "@/lib/owner/jobs";
export async function POST(request:Request){const expected=runtimeValue("CRON_SECRET"),actual=request.headers.get("authorization")?.replace(/^Bearer /,"")??"";if(!expected||actual.length!==expected.length||!timingSafeEqual(Buffer.from(actual),Buffer.from(expected)))return Response.json({error:"Not authorised"},{status:401});try{return Response.json(await runJobs(true));}catch{return Response.json({error:"Background processing needs attention."},{status:503});}}
