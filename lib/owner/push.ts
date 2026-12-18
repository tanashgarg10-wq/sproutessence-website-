import webpush from "web-push";
import { ApiError, database, iso, runtimeValue, sha256, type Database } from "./db";
import type { OwnerUser } from "./auth";

export function pushConfiguration(){return {enabled:Boolean(runtimeValue("VAPID_PUBLIC_KEY")&&runtimeValue("VAPID_PRIVATE_KEY")),publicKey:runtimeValue("VAPID_PUBLIC_KEY")};}
export function allowedPushEndpoint(endpoint:string){try{const u=new URL(endpoint);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&(u.hostname==="fcm.googleapis.com"||u.hostname==="updates.push.services.mozilla.com"||u.hostname.endsWith(".push.services.mozilla.com")||u.hostname==="web.push.apple.com"||u.hostname.endsWith(".notify.windows.com"));}catch{return false;}}
export async function registerDevice(body:Record<string,unknown>,user:OwnerUser,db:Database=database()){
  const sub=body.subscription as {endpoint?:string;keys?:{p256dh?:string;auth?:string}};
  if(!sub?.endpoint||sub.endpoint.length>3000||!allowedPushEndpoint(sub.endpoint)||!sub.keys?.auth||!sub.keys.p256dh||!/^[-\w]{20,32}$/.test(sub.keys.auth)||!/^[-\w]{80,100}$/.test(sub.keys.p256dh))throw new ApiError(400,"This browser returned an unsupported notification subscription.");
  if(!pushConfiguration().enabled)throw new ApiError(503,"Phone notifications need their server configuration completed.");
  const hash=await sha256(sub.endpoint),now=iso();
  if(body.explicit!==true){
    if(typeof body.previousDeviceId!=="string")throw new ApiError(409,"Enable notifications on this device before refreshing its registration.");
    const result=await db.prepare("UPDATE owner_devices SET endpoint_hash=?,subscription_json=?,last_seen=?,last_error=NULL WHERE id=? AND user_id=? AND session_id=? AND revoked_at IS NULL").bind(hash,JSON.stringify(sub),now,body.previousDeviceId,user.id,user.sessionId).run();
    if(!result.meta.changes)throw new ApiError(409,"This device was removed. Enable notifications explicitly to register it again.");
    return {id:body.previousDeviceId};
  }
  const existing=await db.prepare("SELECT id,revoked_at FROM owner_devices WHERE endpoint_hash=?").bind(hash).first<{id:string;revoked_at:string|null}>();
  if(existing?.revoked_at&&body.explicit!==true)throw new ApiError(409,"This device was removed. Enable notifications explicitly to register it again.");
  const id=existing?.id??crypto.randomUUID();
  await db.prepare("INSERT INTO owner_devices (id,user_id,session_id,name,endpoint_hash,subscription_json,created_at,last_seen) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(endpoint_hash) DO UPDATE SET user_id=excluded.user_id,session_id=excluded.session_id,name=excluded.name,subscription_json=excluded.subscription_json,last_seen=excluded.last_seen,revoked_at=NULL,last_error=NULL").bind(id,user.id,user.sessionId,typeof body.name==="string"?body.name.slice(0,80):"My phone",hash,JSON.stringify(sub),now,now).run();
  return {id};
}
export async function sendPush(subscriptionJson:string,payload:unknown){
  const sub=JSON.parse(subscriptionJson) as webpush.PushSubscription;if(!allowedPushEndpoint(sub.endpoint))return {status:"failed",error:"Unsupported push service endpoint."};
  const request=webpush.generateRequestDetails(sub,JSON.stringify(payload),{TTL:300,urgency:"high",contentEncoding:"aes128gcm",vapidDetails:{subject:"mailto:sproutessence@gmail.com",publicKey:runtimeValue("VAPID_PUBLIC_KEY"),privateKey:runtimeValue("VAPID_PRIVATE_KEY")}});
  try{
    const response=await fetch(request.endpoint,{method:request.method,headers:request.headers as HeadersInit,body:request.body as unknown as BodyInit,signal:AbortSignal.timeout(12000)});
    if(response.ok)return {status:"accepted",error:null};
    if([404,410].includes(response.status))return {status:"expired",error:"Notification registration expired. Enable notifications again on this device."};
    if(response.status===429||response.status>=500){const after=response.headers.get("retry-after");const seconds=after?/^\d+$/.test(after)?Number(after):Math.max(0,(Date.parse(after)-Date.now())/1000):60;return {status:"retry",error:`Push service temporarily unavailable (${response.status}).`,retrySeconds:Math.max(60,Math.min(3600,Number.isFinite(seconds)?seconds:60))};}
    return {status:"failed",error:`Push service rejected the notification (${response.status}).`};
  }catch{return {status:"unknown",error:"Push acceptance could not be confirmed. Check the in-app inbox; automatic replay is paused to avoid duplicate alerts."};}
}
