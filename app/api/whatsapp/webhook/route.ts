import { NextResponse } from "next/server";
import { runtimeValue } from "@/lib/owner/db";
import { receiveWebhook, verifyWebhook } from "@/lib/owner/whatsapp";
export async function GET(request:Request){const q=new URL(request.url).searchParams,token=runtimeValue("WHATSAPP_VERIFY_TOKEN");if(token&&q.get("hub.mode")==="subscribe"&&q.get("hub.verify_token")===token)return new Response(q.get("hub.challenge")||"",{status:200});return new Response("Verification failed",{status:403});}
export async function POST(request:Request){const raw=await request.text();if(raw.length>1000000)return new Response("Payload too large",{status:413});if(!await verifyWebhook(raw,request.headers.get("x-hub-signature-256")))return new Response("Invalid signature",{status:401});try{await receiveWebhook(JSON.parse(raw));return NextResponse.json({ok:true});}catch{return NextResponse.json({error:"Webhook could not be stored. Retry later."},{status:503});}}
