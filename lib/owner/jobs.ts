import { database, iso, runtimeValue, type Database } from "./db";
import { audit, dashboard, preferences, settings, type Operation } from "./store";
import { allowedTime, inQuietHours, isFinal, istParts, nextReminder } from "./domain";
import { pushConfiguration, sendPush } from "./push";
import { sendQueuedWhatsApp } from "./whatsapp";
import type { StoredOrder } from "../orders";

async function scheduleReminders(db:Database){
  const config=(await settings(db)).value,now=iso();
  // Preserve historical records. Adopt them for fulfilment only; never enqueue old customer confirmations.
  const historical=await db.prepare("SELECT o.order_number,o.created_at FROM orders o LEFT JOIN order_operations p ON p.order_number=o.order_number WHERE p.order_number IS NULL AND o.fulfilment_state NOT IN ('Delivered','Completed','Cancelled') LIMIT 100").all<{order_number:string;created_at:string}>();
  if(historical.results.length)await db.batch(historical.results.map(o=>db.prepare("INSERT OR IGNORE INTO order_operations (order_number,updated_at,next_reminder_at) VALUES (?,?,?)").bind(o.order_number,now,allowedTime(Date.now()+config.firstMinutes*60000,config))));
  if(inQuietHours(Date.now(),config))return;
  const due=await db.prepare("SELECT p.*,o.fulfilment_state,o.created_at FROM order_operations p JOIN orders o ON o.order_number=p.order_number WHERE p.next_reminder_at<=? AND p.is_test=0 AND o.fulfilment_state NOT IN ('Delivered','Completed','Cancelled') AND (p.snoozed_until IS NULL OR p.snoozed_until<=?) ORDER BY p.next_reminder_at LIMIT 100").bind(now,now).all<Operation&{fulfilment_state:string;created_at:string}>();
  const selected:{orderNumber:string;generation:number;kind:string;actionId:string;marker:string}[]=[],statements=[];
  for(const op of due.results){
    const count=op.reminder_count+1,next=nextReminder({state:op.fulfilment_state,createdAt:op.created_at,acknowledgedAt:op.acknowledged_at,deliveryAt:op.delivery_at,count,frequency:op.reminder_minutes,snoozedUntil:op.snoozed_until},config,Date.now(),true),actionId=`reminder:${op.order_number}:${op.reminder_generation}:${op.reminder_count}`;
    const marker=crypto.randomUUID();
    statements.push(db.prepare("UPDATE order_operations SET version=version+1,next_reminder_at=?,reminder_count=reminder_count+1 WHERE order_number=? AND version=? AND reminder_count=? AND next_reminder_at=?").bind(next,op.order_number,op.version,op.reminder_count,op.next_reminder_at),audit(db,op.order_number,actionId,"system","reminder-scheduled",{kind:op.acknowledged_at?"fulfilment":"unacknowledged"},true,marker));
    selected.push({orderNumber:op.order_number,generation:op.reminder_generation,kind:op.acknowledged_at?"fulfilment":"unacknowledged",actionId,marker});
  }
  if(selected.length){statements.push(db.prepare(`INSERT INTO owner_events (id,order_number,kind,created_at,payload_json,available_at) SELECT ?,?,'reminder',?,?,? WHERE EXISTS (SELECT 1 FROM order_activity WHERE id IN (${selected.map(()=>"?").join(",")}))`).bind(crypto.randomUUID(),selected.length===1?selected[0].orderNumber:null,now,JSON.stringify({orders:selected,orderNumbers:selected.map(o=>o.orderNumber)}),now,...selected.map(o=>o.marker)));await db.batch(statements);}
  const local=istParts();
  if(config.dailySummary&&local.time>=config.dailyTime){const counts=await dashboard(db) as {active:number};if(counts.active)await db.prepare("INSERT OR IGNORE INTO owner_events (id,kind,created_at,payload_json,available_at) VALUES (?,'summary',?,'{}',?)").bind(`summary:${local.day}`,now,now).run();}
}
async function expandEvents(db:Database){
  const events=await db.prepare("SELECT * FROM owner_events WHERE expanded_at IS NULL AND available_at<=? ORDER BY created_at LIMIT 30").bind(iso()).all<{id:string;kind:string;payload_json:string;created_at:string}>();
  for(const event of events.results){
    const devices=await db.prepare("SELECT d.id,d.user_id FROM owner_devices d JOIN owner_members m ON m.user_id=d.user_id JOIN owner_sessions s ON s.id=d.session_id WHERE d.revoked_at IS NULL AND m.status='active' AND s.revoked_at IS NULL AND s.expires_at>?").bind(iso()).all<{id:string;user_id:string}>();
    const body=JSON.parse(event.payload_json),statements=[];
    for(const device of devices.results){if(event.kind==="test"&&body.deviceId!==device.id)continue;const p=(await preferences(device.user_id,db)).value;if(event.kind==="new"&&!p.newOrders||["reminder","summary"].includes(event.kind)&&!p.reminders)continue;statements.push(db.prepare("INSERT OR IGNORE INTO notification_jobs (id,event_id,device_id,status,due_at) VALUES (?,?,?,'queued',?)").bind(`${event.id}:${device.id}`,event.id,device.id,iso()));}
    statements.push(db.prepare("UPDATE owner_events SET expanded_at=? WHERE id=? AND expanded_at IS NULL").bind(iso(),event.id));await db.batch(statements);
  }
}
async function pushPayload(event:{id:string;kind:string;payload_json:string;order_number:string|null},userId:string,db:Database){
  const config=(await settings(db)).value,prefs=(await preferences(userId,db)).value,body=JSON.parse(event.payload_json);
  if(event.kind==="new"&&!prefs.newOrders||["reminder","summary"].includes(event.kind)&&!prefs.reminders)return {cancel:true};
  if(event.kind!=="test"&&inQuietHours(Date.now(),config)&&(event.kind!=="new"||!config.initialDuringQuiet))return {defer:allowedTime(Date.now(),config)};
  let title="SproutEssence Orders",text="Tap to review your orders.",url="/owner";
  if(event.kind==="test"){title="Notifications are connected";text="This is your SproutEssence test notification.";}
  else if(event.kind==="new"){
    const row=await db.prepare("SELECT o.order_json,o.fulfilment_state,p.acknowledged_at FROM orders o LEFT JOIN order_operations p ON p.order_number=o.order_number WHERE o.order_number=?").bind(event.order_number).first<{order_json:string;fulfilment_state:string;acknowledged_at:string|null}>();
    if(!row||isFinal(row.fulfilment_state)||row.acknowledged_at)return {cancel:true};
    const order=JSON.parse(row.order_json) as StoredOrder;title="New SproutEssence order";text=`Order #${order.orderNumber} has been placed. Tap to review.`;
    if(prefs.previews)text=`${order.customer.name} · ₹${order.finalTotal.toLocaleString("en-IN")} · ${order.orderNumber}`;
    url=`/owner?order=${encodeURIComponent(order.orderNumber)}`;
  }else if(event.kind==="reminder"){
    const remaining:string[]=[];let overdue=0;
    for(const candidate of body.orders??[]){const op=await db.prepare("SELECT p.*,o.fulfilment_state FROM order_operations p JOIN orders o ON o.order_number=p.order_number WHERE p.order_number=? AND EXISTS (SELECT 1 FROM order_activity WHERE id=?)").bind(candidate.orderNumber,candidate.marker??"").first<Operation&{fulfilment_state:string}>();if(!op||isFinal(op.fulfilment_state)||op.reminder_generation!==candidate.generation||op.snoozed_until&&op.snoozed_until>iso()||candidate.kind==="unacknowledged"&&op.acknowledged_at)continue;remaining.push(candidate.orderNumber);if(op.delivery_at&&op.delivery_at<iso())overdue++;}
    if(!remaining.length)return {cancel:true};title="Pending orders need attention";text=`You have ${remaining.length} pending order${remaining.length===1?"":"s"}${overdue?`, including ${overdue} overdue`:""}.`;
    if(remaining.length===1)url=`/owner?order=${encodeURIComponent(remaining[0])}`;
  }else if(event.kind==="summary"){const counts=await dashboard(db) as {active:number;overdue:number};if(!counts.active)return {cancel:true};title="Your daily order summary";text=`${counts.active} pending · ${counts.overdue} overdue. Tap to plan your day.`;}
  return {payload:{id:event.id,title,body:text,url,tag:event.id,icon:"/owner/icon-192.png"}};
}
async function deliverPushJobs(db:Database){
  if(!pushConfiguration().enabled)return;
  await db.prepare("UPDATE notification_jobs SET status='unknown',last_error='Delivery acceptance is uncertain after an interrupted send. Check the inbox.' WHERE status='sending' AND claimed_at<?").bind(new Date(Date.now()-120000).toISOString()).run();
  const jobs=await db.prepare("SELECT j.*,e.kind,e.payload_json,e.order_number FROM notification_jobs j JOIN owner_events e ON e.id=j.event_id WHERE j.status='queued' AND j.due_at<=? ORDER BY j.due_at LIMIT 20").bind(iso()).all<{id:string;event_id:string;device_id:string;attempts:number;kind:string;payload_json:string;order_number:string|null}>();
  for(const job of jobs.results){
    const device=await db.prepare("SELECT d.subscription_json,d.user_id FROM owner_devices d JOIN owner_members m ON m.user_id=d.user_id JOIN owner_sessions s ON s.id=d.session_id WHERE d.id=? AND d.revoked_at IS NULL AND m.status='active' AND s.revoked_at IS NULL AND s.expires_at>?").bind(job.device_id,iso()).first<{subscription_json:string;user_id:string}>();
    if(!device){await db.prepare("UPDATE notification_jobs SET status='cancelled' WHERE id=? AND status='queued'").bind(job.id).run();continue;}
    const prepared=await pushPayload({...job,id:job.event_id},device.user_id,db);
    if(prepared.cancel){await db.prepare("UPDATE notification_jobs SET status='cancelled' WHERE id=? AND status='queued'").bind(job.id).run();continue;}
    if(prepared.defer){await db.prepare("UPDATE notification_jobs SET due_at=? WHERE id=? AND status='queued'").bind(prepared.defer,job.id).run();continue;}
    const lock=crypto.randomUUID(),claimed=await db.prepare("UPDATE notification_jobs SET status='sending',claimed_at=?,lock_token=?,attempts=attempts+1 WHERE id=? AND status='queued'").bind(iso(),lock,job.id).run();if(!claimed.meta.changes)continue;
    const result=await sendPush(device.subscription_json,{...prepared.payload,deviceId:job.device_id}),retry=result.status==="retry"&&job.attempts<3;
    const status=retry?"queued":result.status==="retry"?"failed":result.status;
    await db.batch([
      db.prepare("UPDATE notification_jobs SET status=?,last_error=?,accepted_at=?,due_at=? WHERE id=? AND lock_token=?").bind(status,result.error,result.status==="accepted"?iso():null,new Date(Date.now()+Math.max(result.retrySeconds??60,60*2**job.attempts)*1000).toISOString(),job.id,lock),
      db.prepare("UPDATE owner_devices SET last_status=?,last_error=?,revoked_at=CASE WHEN ?='expired' THEN ? ELSE revoked_at END WHERE id=?").bind(result.status,result.error,result.status,iso(),job.device_id),
    ]);
  }
}
export async function runJobs(scheduled:boolean,db:Database=database()){
  const lock=crypto.randomUUID(),now=iso();
  await db.prepare("INSERT OR IGNORE INTO job_health (id) VALUES ('dispatcher')").run();
  const claimed=await db.prepare("UPDATE job_health SET lease_until=?,lock_token=?,last_started=? WHERE id='dispatcher' AND (lease_until IS NULL OR lease_until<?)").bind(new Date(Date.now()+55000).toISOString(),lock,now,now).run();
  if(!claimed.meta.changes)return {busy:true};
  try{
    if(scheduled)await scheduleReminders(db);
    await expandEvents(db);await deliverPushJobs(db);await sendQueuedWhatsApp(db);
    await db.prepare("UPDATE job_health SET last_success=?,last_error=NULL,lease_until=NULL WHERE id='dispatcher' AND lock_token=?").bind(iso(),lock).run();
    if(scheduled)await db.prepare("INSERT INTO job_health (id,last_success) VALUES ('scheduler',?) ON CONFLICT(id) DO UPDATE SET last_success=excluded.last_success,last_error=NULL").bind(iso()).run();
    return {ok:true};
  }catch(error){await db.prepare("UPDATE job_health SET last_error='Background processing failed. Inspect server diagnostics.',lease_until=NULL WHERE id='dispatcher' AND lock_token=?").bind(lock).run();throw error;}
}
export async function connectionHealth(db:Database=database()){
  const scheduler=await db.prepare("SELECT last_success,last_error FROM job_health WHERE id='scheduler'").first<{last_success:string|null;last_error:string|null}>();
  const failures=await db.prepare("SELECT COUNT(*) AS count FROM notification_jobs WHERE status IN ('failed','unknown')").first<{count:number}>();
  return {orders:"connected",scheduler:{configured:Boolean(runtimeValue("CRON_SECRET")),lastSuccess:scheduler?.last_success??null,healthy:Boolean(scheduler?.last_success&&Date.now()-Date.parse(scheduler.last_success)<5*60000)},jobsNeedingAttention:failures?.count??0};
}
