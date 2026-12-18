import type { StoredOrder } from "../orders";
import { ApiError, database, iso, safeText, type Database } from "./db";
import { defaultPreferences, defaultReminders, fulfilmentStates, isFinal, istDayBounds, nextReminder, normaliseState, type Preferences, type ReminderSettings } from "./domain";
import type { OwnerUser } from "./auth";

export type Operation = { order_number: string; version: number; acknowledged_at: string | null; acknowledged_by: string | null; delivery_at: string | null; completed_at: string | null; completed_by: string | null; updated_at: string; next_reminder_at: string | null; reminder_count: number; reminder_generation: number; reminder_minutes: number | null; snoozed_until: string | null; whatsapp_consent: number; consent_at: string | null; consent_version: string | null; is_test: number };
export type OwnerOrder = StoredOrder & { operations: Operation; messagingIssues: number };
export function operationDefaults(order: StoredOrder): Operation { return { order_number: order.orderNumber, version: 0, acknowledged_at: null, acknowledged_by: null, delivery_at: null, completed_at: null, completed_by: null, updated_at: order.createdAt, next_reminder_at: null, reminder_count: 0, reminder_generation: 0, reminder_minutes: null, snoozed_until: null, whatsapp_consent: 0, consent_at: null, consent_version: null, is_test: 0 }; }
export async function settings(db = database()) { const row = await db.prepare("SELECT json,version FROM owner_settings WHERE id='reminders'").first<{ json: string; version: number }>(); return { value: { ...defaultReminders, ...JSON.parse(row?.json ?? "{}") } as ReminderSettings, version: row?.version ?? 0 }; }
export async function preferences(userId: string, db = database()) { const row = await db.prepare("SELECT json,version FROM owner_preferences WHERE user_id=?").bind(userId).first<{ json: string; version: number }>(); return { value: { ...defaultPreferences, ...JSON.parse(row?.json ?? "{}") } as Preferences, version: row?.version ?? 0 }; }
const issueSql = "(SELECT COUNT(*) FROM customer_messages m WHERE m.order_number=o.order_number AND m.status IN ('failed','unknown') AND m.handled_at IS NULL)";
const activeSql = "o.fulfilment_state NOT IN ('Completed','Delivered','Cancelled')";
export async function listOrders(params: URLSearchParams, db = database()) {
  const filter = params.get("filter") || "active", search = safeText(params.get("q"), 120), date = params.get("date"), now = iso();
  const limit = 30, page = Math.max(0, Math.min(100000, Number(params.get("page")) || 0));
  const conditions = ["COALESCE(p.is_test,0)=0"], values: unknown[] = [];
  if (filter === "active" || filter === "pending") conditions.push(activeSql);
  else if (filter === "new") conditions.push(activeSql, "p.acknowledged_at IS NULL");
  else if (filter === "overdue") { conditions.push(activeSql, "p.delivery_at<?"); values.push(now); }
  else if (filter === "today" || filter === "completed-today") { const [start,end] = istDayBounds(); conditions.push(filter === "today" ? `${activeSql} AND p.delivery_at>=? AND p.delivery_at<?` : "p.completed_at>=? AND p.completed_at<? AND o.fulfilment_state IN ('Completed','Delivered')"); values.push(start,end); }
  else if (filter === "issues") conditions.push(`${issueSql}>0`);
  else if (filter === "Completed") conditions.push("o.fulfilment_state IN ('Completed','Delivered')");
  else if (filter === "Out for delivery") conditions.push("o.fulfilment_state IN ('Out for delivery','Out for Delivery')");
  else if (filter !== "all" && fulfilmentStates.includes(filter as never)) { conditions.push("o.fulfilment_state=?"); values.push(filter); }
  if (search) { conditions.push("(o.order_number LIKE ? ESCAPE '\\' OR json_extract(o.order_json,'$.customer.name') LIKE ? ESCAPE '\\' OR json_extract(o.order_json,'$.customer.phone') LIKE ? ESCAPE '\\')"); const escaped=`%${search.replace(/[\\%_]/g,"\\$&")}%`; values.push(escaped,escaped,escaped); }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) { const [start,end] = istDayBounds(date); conditions.push("o.created_at>=? AND o.created_at<?"); values.push(start,end); }
  const sorting: Record<string,string> = { newest:"o.created_at DESC,o.order_number DESC", oldest:"o.created_at ASC,o.order_number ASC", delivery:"p.delivery_at IS NULL,p.delivery_at ASC,o.created_at DESC", urgent:`CASE WHEN ${activeSql} AND p.delivery_at<'${now}' THEN 0 WHEN ${activeSql} AND p.acknowledged_at IS NULL THEN 1 WHEN ${activeSql} AND p.delivery_at IS NOT NULL THEN 2 ELSE 3 END,p.delivery_at IS NULL,p.delivery_at ASC,o.created_at DESC` };
  const where = conditions.join(" AND ");
  const rows = await db.prepare(`SELECT o.order_json,p.*,${issueSql} AS messaging_issues FROM orders o LEFT JOIN order_operations p ON p.order_number=o.order_number WHERE ${where} ORDER BY ${sorting[params.get("sort") || "urgent"] || sorting.urgent} LIMIT ? OFFSET ?`).bind(...values,limit+1,page*limit).all<Operation & { order_json: string; messaging_issues: number }>();
  return { orders: rows.results.slice(0,limit).map(row => { const order=JSON.parse(row.order_json) as StoredOrder; const { order_json: _json, messaging_issues: issues, ...op }=row; return { ...order, fulfilmentState: normaliseState(order.fulfilmentState), operations: op.order_number ? op : operationDefaults(order), messagingIssues: issues }; }), hasMore: rows.results.length>limit, page };
}
export async function dashboard(db = database()) {
  const [start,end]=istDayBounds();
  const row = await db.prepare(`SELECT COUNT(CASE WHEN ${activeSql} AND p.acknowledged_at IS NULL THEN 1 END) AS newOrders, COUNT(CASE WHEN ${activeSql} THEN 1 END) AS active, COUNT(CASE WHEN ${activeSql} AND p.delivery_at>=? AND p.delivery_at<? THEN 1 END) AS today, COUNT(CASE WHEN ${activeSql} AND p.delivery_at<? THEN 1 END) AS overdue, COUNT(CASE WHEN o.fulfilment_state IN ('Completed','Delivered') AND p.completed_at>=? AND p.completed_at<? THEN 1 END) AS completedToday, COUNT(CASE WHEN ${issueSql}>0 THEN 1 END) AS issues FROM orders o LEFT JOIN order_operations p ON p.order_number=o.order_number WHERE COALESCE(p.is_test,0)=0`).bind(start,end,iso(),start,end).first();
  return row;
}
export async function orderDetail(number: string, db = database()) {
  const row=await db.prepare("SELECT order_json FROM orders WHERE order_number=?").bind(number).first<{ order_json:string }>();
  if (!row) throw new ApiError(404,"Order not found.");
  const order=JSON.parse(row.order_json) as StoredOrder;
  const ops=await db.prepare("SELECT * FROM order_operations WHERE order_number=?").bind(number).first<Operation>();
  const [activity,messages]=await Promise.all([db.prepare("SELECT * FROM order_activity WHERE order_number=? ORDER BY at DESC LIMIT 100").bind(number).all(),db.prepare("SELECT * FROM customer_messages WHERE order_number=? ORDER BY created_at DESC LIMIT 50").bind(number).all()]);
  return { order:{...order,fulfilmentState:normaliseState(order.fulfilmentState),operations:ops??operationDefaults(order)},activity:activity.results.map(a=>({...a,detail:JSON.parse(a.detail_json as string)})),messages:messages.results };
}
export function audit(db: Database, number: string | null, actionId: string, actor: string, kind: string, detail: unknown, conditional = false, marker = crypto.randomUUID()) { return db.prepare(`INSERT OR IGNORE INTO order_activity (id,order_number,action_id,at,actor,kind,detail_json) SELECT ?,?,?,?,?,?,? ${conditional ? "WHERE changes()=1" : ""}`).bind(marker,number,actionId,iso(),actor,kind,JSON.stringify(detail)); }
export async function updateOrderAction(number: string, body: Record<string,unknown>, user: OwnerUser, db = database()) {
  const actionId=safeText(body.actionId,80); if (!/^[\w-]{16,80}$/.test(actionId)) throw new ApiError(400,"A unique action reference is required.");
  if (await db.prepare("SELECT id FROM order_activity WHERE action_id=? AND order_number=?").bind(actionId,number).first()) return orderDetail(number,db);
  const detail=await orderDetail(number,db), order=detail.order, op={...order.operations};
  if (body.version!==op.version) throw new ApiError(409,"This order changed on another device. Refresh it before making this change.");
  const now=iso(), action=safeText(body.action,40); let auditDetail: Record<string,unknown>={};
  if (action==="acknowledge") { if(isFinal(order.fulfilmentState)) throw new ApiError(409,"This order is already closed."); if(!op.acknowledged_at){op.acknowledged_at=now;op.acknowledged_by=user.email;} }
  else if(action==="status") {
    const state=safeText(body.state,40); if(!fulfilmentStates.includes(state as never)) throw new ApiError(400,"Choose a valid fulfilment status.");
    if(isFinal(order.fulfilmentState)) throw new ApiError(409,"Reopen the closed order before changing its status.");
    if(isFinal(state)&&body.confirm!==true) throw new ApiError(400,"Please confirm this change.");
    auditDetail={from:order.fulfilmentState,to:state}; order.fulfilmentState=normaliseState(state);
    if(state==="Completed"){op.completed_at=now;op.completed_by=user.email;}
  } else if(action==="reopen") {
    if(user.role!=="owner") throw new ApiError(403,"Only an owner can reopen a closed order.");
    if(!isFinal(order.fulfilmentState)||body.confirm!==true) throw new ApiError(400,"Confirm reopening this closed order.");
    auditDetail={from:order.fulfilmentState,to:"Accepted",previousCompletedAt:op.completed_at}; order.fulfilmentState="Accepted";op.completed_at=null;op.completed_by=null;op.reminder_count=0;
  } else if(action==="delivery") {
    const at=safeText(body.deliveryAt,40); if(at&&(!Number.isFinite(Date.parse(at))||Math.abs(Date.parse(at)-Date.now())>366*86400000)) throw new ApiError(400,"Choose a valid delivery time within one year.");
    auditDetail={from:op.delivery_at,to:at||null};op.delivery_at=at?new Date(at).toISOString():null;
  } else if(action==="note") { const note=safeText(body.note,3000);if(!note)throw new ApiError(400,"Enter a note first.");auditDetail={note}; }
  else if(action==="snooze") { const until=safeText(body.until,40);if(!Number.isFinite(Date.parse(until))||Date.parse(until)<=Date.now()||Date.parse(until)>Date.now()+31*86400000)throw new ApiError(400,"Choose a future snooze time within 31 days.");op.snoozed_until=new Date(until).toISOString();auditDetail={until:op.snoozed_until}; }
  else if(action==="frequency") { const minutes=Number(body.minutes);if(!Number.isInteger(minutes)||minutes<60||minutes>10080)throw new ApiError(400,"Use a reminder interval from 60 minutes to 7 days.");op.reminder_minutes=minutes;auditDetail={minutes}; }
  else if(action==="contact") { const phone=safeText(body.phone,20).replace(/[\s+()-]/g,"");if(!/^[1-9]\d{7,14}$/.test(phone))throw new ApiError(400,"Enter a valid phone number with country code.");auditDetail={from:order.customer.phone,to:phone};order.customer={...order.customer,phone};op.whatsapp_consent=body.confirmConsent===true?1:0;op.consent_at=op.whatsapp_consent?now:null;op.consent_version=op.whatsapp_consent?"owner-confirmed-contact-v1":null; }
  else throw new ApiError(400,"Unknown order action.");
  const config=(await settings(db)).value;
  const affectsReminders=["acknowledge","status","reopen","delivery","snooze","frequency"].includes(action);
  if(affectsReminders)op.next_reminder_at=nextReminder({state:order.fulfilmentState,createdAt:order.createdAt,acknowledgedAt:op.acknowledged_at,deliveryAt:op.delivery_at,count:op.reminder_count,frequency:op.reminder_minutes,snoozedUntil:op.snoozed_until},config);
  const marker=crypto.randomUUID();
  await db.prepare("INSERT OR IGNORE INTO order_operations (order_number,updated_at) VALUES (?,?)").bind(number,now).run();
  const results=await db.batch([
    db.prepare("UPDATE order_operations SET version=version+1,acknowledged_at=?,acknowledged_by=?,delivery_at=?,completed_at=?,completed_by=?,updated_at=?,next_reminder_at=?,reminder_count=?,reminder_generation=reminder_generation+?,reminder_minutes=?,snoozed_until=?,whatsapp_consent=?,consent_at=?,consent_version=? WHERE order_number=? AND version=?").bind(op.acknowledged_at,op.acknowledged_by,op.delivery_at,op.completed_at,op.completed_by,now,op.next_reminder_at,op.reminder_count,affectsReminders?1:0,op.reminder_minutes,op.snoozed_until,op.whatsapp_consent,op.consent_at,op.consent_version,number,body.version),
    audit(db,number,actionId,user.email,action,auditDetail,true,marker),
    db.prepare("UPDATE orders SET fulfilment_state=?,order_json=json_set(order_json,'$.fulfilmentState',?,'$.customer.phone',?) WHERE order_number=? AND EXISTS (SELECT 1 FROM order_activity WHERE id=?)").bind(order.fulfilmentState,order.fulfilmentState,order.customer.phone,number,marker),
    db.prepare("UPDATE notification_jobs SET status='cancelled' WHERE status='queued' AND ?=1 AND event_id IN (SELECT id FROM owner_events WHERE order_number=? AND kind='reminder') AND EXISTS (SELECT 1 FROM order_activity WHERE id=?)").bind(affectsReminders?1:0,number,marker),
    db.prepare("UPDATE customer_messages SET status='not_scheduled',error_text='Contact details changed. Review a new confirmation for the corrected number.',updated_at=? WHERE order_number=? AND status='queued' AND ?='contact' AND EXISTS (SELECT 1 FROM order_activity WHERE id=?)").bind(now,number,action,marker),
  ]);
  if(!results[0].meta.changes)throw new ApiError(409,"Another phone updated this order. Refresh and try again.");
  return orderDetail(number,db);
}
