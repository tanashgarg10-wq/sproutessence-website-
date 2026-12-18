import { timingSafeEqual } from "node:crypto";
import { ApiError, database, iso, runtimeValue, safeText, sha256, type Database } from "./db";
import { mergedMessageStatus, messageError } from "./domain";
import { audit } from "./store";
import type { OwnerUser } from "./auth";
import type { StoredOrder } from "../orders";

export function whatsappConfiguration() {
  const template=runtimeValue("WHATSAPP_CONFIRMATION_TEMPLATE"),language=runtimeValue("WHATSAPP_TEMPLATE_LANGUAGE")||"en";
  const configured=["WHATSAPP_ACCESS_TOKEN","WHATSAPP_PHONE_NUMBER_ID","WHATSAPP_WABA_ID","WHATSAPP_APP_SECRET","WHATSAPP_VERIFY_TOKEN","WHATSAPP_GRAPH_VERSION"].every(k=>Boolean(runtimeValue(k)))&&Boolean(template);
  return {enabled:runtimeValue("WHATSAPP_ENABLED")==="true"&&configured,configured,template,language};
}
export async function applyMessageEvents(db:Database=database()) {
  const rows=await db.prepare("SELECT e.*,m.id AS message_id,m.status AS current_status FROM message_events e JOIN customer_messages m ON m.provider_id=e.provider_id WHERE e.applied_at IS NULL ORDER BY e.at ASC LIMIT 100").all<{id:string;message_id:string;status:string;current_status:string;error_code:number|null}>();
  for(const row of rows.results){
    const current=await db.prepare("SELECT status FROM customer_messages WHERE id=?").bind(row.message_id).first<{status:string}>();if(!current)continue;
    const next=mergedMessageStatus(current.status,row.status);
    await db.batch([
      db.prepare("UPDATE customer_messages SET status=?,updated_at=?,error_code=CASE WHEN ?='failed' THEN ? ELSE error_code END,error_text=CASE WHEN ?='failed' THEN ? ELSE error_text END WHERE id=? AND status=?").bind(next,iso(),next,row.error_code,next,messageError(row.error_code),row.message_id,current.status),
      db.prepare("UPDATE message_events SET applied_at=? WHERE id=? AND changes()=1").bind(iso(),row.id),
    ]);
  }
}
export async function sendQueuedWhatsApp(db:Database=database()) {
  const config=whatsappConfiguration();if(!config.enabled)return;
  // A crashed/ambiguous request may have reached Meta. Never automatically resend it.
  await db.prepare("UPDATE customer_messages SET status='unknown',error_text='The send result is uncertain. Check provider records before retrying.',updated_at=? WHERE status='submitting' AND updated_at<?").bind(iso(),new Date(Date.now()-120000).toISOString()).run();
  const rows=await db.prepare("SELECT m.*,o.order_json,p.whatsapp_consent FROM customer_messages m JOIN orders o ON o.order_number=m.order_number JOIN order_operations p ON p.order_number=m.order_number WHERE m.status='queued' AND m.due_at<=? ORDER BY m.created_at LIMIT 8").bind(iso()).all<{id:string;order_number:string;recipient:string;template:string;language:string;order_json:string;whatsapp_consent:number}>();
  for(const row of rows.results){
    if(!row.whatsapp_consent){await db.prepare("UPDATE customer_messages SET status='not_scheduled',updated_at=?,error_text='WhatsApp consent is not recorded for the current contact.' WHERE id=? AND status='queued'").bind(iso(),row.id).run();continue;}
    const claim=await db.prepare("UPDATE customer_messages SET status='submitting',updated_at=? WHERE id=? AND status='queued' AND EXISTS (SELECT 1 FROM order_operations p JOIN orders o ON o.order_number=p.order_number WHERE p.order_number=customer_messages.order_number AND p.whatsapp_consent=1 AND p.consent_at<=customer_messages.created_at AND (json_extract(o.order_json,'$.customer.phone')=customer_messages.recipient OR '91'||json_extract(o.order_json,'$.customer.phone')=customer_messages.recipient))").bind(iso(),row.id).run();if(!claim.meta.changes)continue;
    const order=JSON.parse(row.order_json) as StoredOrder;
    // Only approved template parameters are sent. Internal activity/notes are never included.
    const parameters=[order.customer.name,order.orderNumber,new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(order.finalTotal)].map(text=>({type:"text",text}));
    try{
      const response=await fetch(`https://graph.facebook.com/${runtimeValue("WHATSAPP_GRAPH_VERSION")}/${runtimeValue("WHATSAPP_PHONE_NUMBER_ID")}/messages`,{method:"POST",headers:{Authorization:`Bearer ${runtimeValue("WHATSAPP_ACCESS_TOKEN")}`,"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to:row.recipient,type:"template",template:{name:row.template,language:{code:row.language},components:[{type:"body",parameters}]}}),signal:AbortSignal.timeout(15000)});
      const result=await response.json() as {messages?:{id:string}[];error?:{code:number;message:string}};
      if(response.ok&&result.messages?.[0]?.id){await db.prepare("UPDATE customer_messages SET status='submitted',provider_id=?,updated_at=? WHERE id=?").bind(result.messages[0].id,iso(),row.id).run();}
      else if(!response.ok&&response.status<500&&result.error){await db.prepare("UPDATE customer_messages SET status='failed',error_code=?,error_text=?,updated_at=? WHERE id=?").bind(result.error.code,messageError(result.error.code),iso(),row.id).run();}
      else {await db.prepare("UPDATE customer_messages SET status='unknown',error_text='Provider acceptance could not be confirmed. Investigate before resending.',updated_at=? WHERE id=?").bind(iso(),row.id).run();}
    }catch{await db.prepare("UPDATE customer_messages SET status='unknown',error_text='The connection ended before a reliable result was received. The message may have been sent; investigate before resending.',updated_at=? WHERE id=?").bind(iso(),row.id).run();}
  }
  await applyMessageEvents(db);
}
export async function verifyWebhook(raw:string,signature:string|null){
  const secret=runtimeValue("WHATSAPP_APP_SECRET");if(!secret||!signature||!/^sha256=[a-f0-9]{64}$/.test(signature))return false;
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const expected=Buffer.from(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(raw))), actual=Buffer.from(signature.slice(7),"hex");
  return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
export async function receiveWebhook(body:unknown,db:Database=database()){
  const payload=body as {object?:string;entry?:{id:string;changes?:{value?:{metadata?:{phone_number_id:string};statuses?:{id:string;status:string;timestamp:string;errors?:{code:number;title?:string;message?:string}[]}[]}}[]}[]};
  if(payload.object!=="whatsapp_business_account")throw new ApiError(400,"Unexpected webhook object.");
  const statements=[];
  for(const entry of payload.entry??[]){if(entry.id!==runtimeValue("WHATSAPP_WABA_ID"))continue;for(const change of entry.changes??[]){const value=change.value;if(value?.metadata?.phone_number_id!==runtimeValue("WHATSAPP_PHONE_NUMBER_ID"))continue;for(const event of value.statuses??[]){if(!["sent","delivered","read","failed"].includes(event.status)||!event.id)continue;const timestamp=Number(event.timestamp)*1000;if(!Number.isFinite(timestamp)||timestamp<0||timestamp>Date.now()+86400000)continue;const id=await sha256(`${event.id}|${event.status}|${event.timestamp}`);statements.push(db.prepare("INSERT OR IGNORE INTO message_events (id,provider_id,status,at,received_at,error_code,detail_json) VALUES (?,?,?,?,?,?,?)").bind(id,safeText(event.id,256),event.status,new Date(timestamp).toISOString(),iso(),event.errors?.[0]?.code??null,JSON.stringify(event.errors??[]).slice(0,5000)));}}}
  for(let i=0;i<statements.length;i+=50)await db.batch(statements.slice(i,i+50));
  await applyMessageEvents(db);
}
export async function messageAction(orderNumber:string,body:Record<string,unknown>,user:OwnerUser,db:Database=database()){
  const action=safeText(body.action,40),id=safeText(body.messageId,80),actionId=safeText(body.actionId,80);
  if(!/^[\w-]{16,80}$/.test(actionId))throw new ApiError(400,"A unique action reference is required.");
  if(await db.prepare("SELECT id FROM order_activity WHERE action_id=?").bind(actionId).first())return;
  const prior=id?await db.prepare("SELECT * FROM customer_messages WHERE id=? AND order_number=?").bind(id,orderNumber).first<Record<string,unknown>>():null;
  if(action==="handled"){
    if(!prior||!["failed","unknown"].includes(prior.status as string))throw new ApiError(400,"Select an unresolved messaging issue.");
    await db.batch([db.prepare("UPDATE customer_messages SET handled_at=?,handled_by=? WHERE id=? AND handled_at IS NULL").bind(iso(),user.email,id),audit(db,orderNumber,actionId,user.email,"message-handled-manually",{messageId:id,statusUnchanged:prior.status},true)]);return;
  }
  const config=whatsappConfiguration();if(!config.enabled)throw new ApiError(409,"WhatsApp automation not connected — setup pending.");
  const row=await db.prepare("SELECT o.order_json,p.whatsapp_consent FROM orders o JOIN order_operations p ON p.order_number=o.order_number WHERE o.order_number=?").bind(orderNumber).first<{order_json:string;whatsapp_consent:number}>();
  if(!row||!row.whatsapp_consent)throw new ApiError(400,"Record the customer's permission for WhatsApp updates before sending.");
  if(body.confirm!==true)throw new ApiError(400,"Review the customer and message details, then confirm sending.");
  const order=JSON.parse(row.order_json) as StoredOrder,digits=order.customer.phone.replace(/\D/g,""),recipient=digits.length===10?`91${digits}`:digits;
  if(action==="retry"&&(!prior||prior.status!=="failed"||prior.handled_at))throw new ApiError(409,"Only an unhandled, confirmed failed attempt can be retried. Uncertain sends require investigation.");
  if(action!=="retry"&&action!=="historical-confirmation")throw new ApiError(400,"Unknown messaging action.");
  const newId=crypto.randomUUID(),now=iso(),guard=action==="retry"?"EXISTS (SELECT 1 FROM customer_messages WHERE id=? AND status='failed' AND handled_at IS NULL)":"NOT EXISTS (SELECT 1 FROM customer_messages WHERE order_number=? AND purpose='confirmation')";
  const statements=[db.prepare(`INSERT INTO customer_messages (id,order_number,purpose,attempt,recipient,template,language,status,created_at,updated_at,due_at,action_id) SELECT ?,?,'confirmation',?,?,?,?,'queued',?,?,?,? WHERE ${guard}`).bind(newId,orderNumber,prior?Number(prior.attempt)+1:1,recipient,config.template,config.language,now,now,now,actionId,action==="retry"?id:orderNumber),audit(db,orderNumber,actionId,user.email,action,{messageId:newId,recipient,template:config.template},true)];
  if(prior)statements.push(db.prepare("UPDATE customer_messages SET handled_at=?,handled_by=? WHERE id=? AND EXISTS (SELECT 1 FROM customer_messages WHERE id=?)").bind(now,"superseded-by-reviewed-retry",id,newId));
  const result=await db.batch(statements);if(!result[0].meta.changes)throw new ApiError(409,"This message has already been scheduled or handled. Refresh the order.");
}
