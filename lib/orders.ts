import { database, iso, receiptToken, sha256, type Database } from "./owner/db";
import { allowedTime, nextReminder } from "./owner/domain";
import { audit, settings } from "./owner/store";
import { whatsappConfiguration } from "./owner/whatsapp";

export type OrderStatus = "Draft" | "Payment Pending" | "Paid" | "Payment Failed" | "Confirmed" | "New" | "Accepted" | "Preparing" | "Ready" | "Out for Delivery" | "Out for delivery" | "Delivered" | "Completed" | "Cancelled" | "Refunded";
export type StoredOrder = {
  orderNumber: string; createdAt: string;
  customer: { name: string; phone: string; email?: string };
  delivery: { address: string; building?: string; locality: string; city: string; state: string; pinCode: string; instructions?: string };
  items: Array<{ productId: string; slug: string; name: string; actualProduct: string; variant?: string; quantity: number; unitPrice: number; lineTotal: number; image: string }>;
  subtotal: number; deliveryCharge: number | null; discount: number; finalTotal: number; currency: "INR";
  paymentProvider: string; providerOrderId: string | null; providerPaymentId: string | null;
  paymentState: OrderStatus; fulfilmentState: OrderStatus; customerNotes?: string;
};
export async function createDurableOrder(order: StoredOrder, requestId: string, payloadHash: string, consent: boolean, db: Database = database()) {
  const existing=await db.prepare("SELECT order_number,payload_hash FROM order_requests WHERE request_id=?").bind(requestId).first<{order_number:string;payload_hash:string}>();
  if(existing){if(existing.payload_hash!==payloadHash)throw new Error("IDEMPOTENCY_CONFLICT");return {order:(await getOrder(existing.order_number,db))!,receiptToken:await receiptToken(existing.order_number,requestId),duplicate:true};}
  const token=await receiptToken(order.orderNumber,requestId), now=iso(), config=(await settings(db)).value;
  const reminder=nextReminder({state:order.fulfilmentState,createdAt:order.createdAt,acknowledgedAt:null,deliveryAt:null,count:0,frequency:null,snoozedUntil:null},config);
  const whatsapp=whatsappConfiguration();
  const statements=[
    db.prepare("INSERT INTO orders (order_number,created_at,payment_state,fulfilment_state,order_json) VALUES (?,?,?,?,?)").bind(order.orderNumber,order.createdAt,order.paymentState,order.fulfilmentState,JSON.stringify(order)),
    db.prepare("INSERT INTO order_requests (request_id,payload_hash,order_number,receipt_hash,created_at) VALUES (?,?,?,?,?)").bind(requestId,payloadHash,order.orderNumber,await sha256(token),now),
    db.prepare("INSERT INTO order_operations (order_number,updated_at,next_reminder_at,whatsapp_consent,consent_at,consent_version) VALUES (?,?,?,?,?,?)").bind(order.orderNumber,now,reminder,consent?1:0,consent?now:null,consent?"checkout-whatsapp-order-updates-v1":null),
    audit(db,order.orderNumber,`created:${order.orderNumber}`,"customer","created",{source:"website-checkout",whatsappConsent:consent}),
    db.prepare("INSERT INTO owner_events (id,order_number,kind,created_at,payload_json,available_at) VALUES (?,?,'new',?,?,?)").bind(`new:${order.orderNumber}`,order.orderNumber,now,JSON.stringify({orderNumbers:[order.orderNumber]}),config.initialDuringQuiet?now:allowedTime(Date.now(),config)),
  ];
  if(whatsapp.enabled&&consent)statements.push(db.prepare("INSERT INTO customer_messages (id,order_number,purpose,recipient,template,language,status,created_at,updated_at,due_at,action_id) VALUES (?,?,'confirmation',?,?,?,'queued',?,?,?,?)").bind(crypto.randomUUID(),order.orderNumber,internationalPhone(order.customer.phone),whatsapp.template,whatsapp.language,now,now,now,`confirmation:${order.orderNumber}`));
  try { await db.batch(statements); }
  catch(error){const replay=await db.prepare("SELECT order_number,payload_hash FROM order_requests WHERE request_id=?").bind(requestId).first<{order_number:string;payload_hash:string}>();if(replay){if(replay.payload_hash!==payloadHash)throw new Error("IDEMPOTENCY_CONFLICT");return {order:(await getOrder(replay.order_number,db))!,receiptToken:await receiptToken(replay.order_number,requestId),duplicate:true};}throw error;}
  return {order,receiptToken:token,duplicate:false};
}
export function internationalPhone(phone:string){const digits=phone.replace(/\D/g,"");return digits.length===10?`91${digits}`:digits;}
export async function getOrder(number:string,db:Database=database()){const row=await db.prepare("SELECT order_json FROM orders WHERE order_number=?").bind(number).first<{order_json:string}>();return row?JSON.parse(row.order_json) as StoredOrder:null;}
// Payment adapters may update only payment fields; concurrent fulfilment changes are preserved.
export async function updateOrder(order:StoredOrder){await database().prepare("UPDATE orders SET payment_state=?,order_json=json_set(order_json,'$.paymentState',?,'$.providerOrderId',?,'$.providerPaymentId',?) WHERE order_number=?").bind(order.paymentState,order.paymentState,order.providerOrderId,order.providerPaymentId,order.orderNumber).run();}
export async function hasPaymentEvent(id:string){return Boolean(await database().prepare("SELECT event_id FROM payment_events WHERE event_id=?").bind(id).first());}
export async function recordPaymentEvent(id:string,provider:string,payload:unknown){await database().prepare("INSERT OR IGNORE INTO payment_events (event_id,received_at,provider,payload_json) VALUES (?,?,?,?)").bind(id,iso(),provider,JSON.stringify(payload)).run();}
export async function saveEnquiry(input:{name:string;mobile:string;email:string;type:string;message:string}){await database().prepare("INSERT INTO enquiries (id,created_at,name,mobile,email,enquiry_type,message) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),iso(),input.name,input.mobile,input.email,input.type,input.message).run();}
