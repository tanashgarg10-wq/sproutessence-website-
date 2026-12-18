import { NextResponse } from "next/server";
import { ApiError, database, iso, later, safeText, sha256 } from "@/lib/owner/db";
import { checkOrigin, cookieValue, membership, requireAdministrator, requireOwner, sessionCookie } from "@/lib/owner/auth";
import { audit, dashboard, listOrders, orderDetail, preferences, settings, updateOrderAction } from "@/lib/owner/store";
import { connectionHealth, runJobs } from "@/lib/owner/jobs";
import { pushConfiguration, registerDevice } from "@/lib/owner/push";
import { messageAction, whatsappConfiguration } from "@/lib/owner/whatsapp";
import { defaultReminders, type ReminderSettings } from "@/lib/owner/domain";

export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Vary":"Cookie, oai-authenticated-user-id","X-Content-Type-Options":"nosniff"}});
type Context={params:Promise<{path:string[]}>};
async function handler(request:Request,context:Context){
  try{
    const path=(await context.params).path,method=request.method,db=database();
    let body:Record<string,unknown>={};
    if(method!=="GET"){checkOrigin(request);const raw=await request.text();if(raw.length>20000)throw new ApiError(413,"Request too large.");body=raw?JSON.parse(raw):{};}
    if(path[0]==="session-close"&&method==="POST"){
      const token=cookieValue(request);if(token){const hash=await sha256(token);await db.batch([db.prepare("UPDATE owner_sessions SET revoked_at=? WHERE id=?").bind(iso(),hash),db.prepare("UPDATE owner_devices SET revoked_at=? WHERE session_id=?").bind(iso(),hash)]);}
      const response=json({ok:true});response.cookies.set(sessionCookie,"",{httpOnly:true,path:"/api/owner",maxAge:0});return response;
    }
    if(path[0]==="bootstrap"&&method==="POST"){
      const previous=cookieValue(request),presentedId=request.headers.get("oai-authenticated-user-id");
      if(previous){const oldHash=await sha256(previous),old=await db.prepare("SELECT user_id FROM owner_sessions WHERE id=?").bind(oldHash).first<{user_id:string}>();if(old&&old.user_id!==presentedId)await db.batch([db.prepare("UPDATE owner_sessions SET revoked_at=? WHERE id=?").bind(iso(),oldHash),db.prepare("UPDATE owner_devices SET revoked_at=? WHERE session_id=?").bind(iso(),oldHash)]);}
      const user=await membership(request);let token=cookieValue(request),sessionId=token?await sha256(token):"";
      const existing=sessionId&&await db.prepare("SELECT id FROM owner_sessions WHERE id=? AND user_id=? AND revoked_at IS NULL AND expires_at>?").bind(sessionId,user.id,iso()).first();
      if(!existing){token=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");sessionId=await sha256(token);await db.prepare("INSERT INTO owner_sessions (id,user_id,created_at,expires_at) VALUES (?,?,?,?)").bind(sessionId,user.id,iso(),new Date(Date.now()+90*86400000).toISOString()).run();}
      const response=json({user,preferences:await preferences(user.id,db),settings:await settings(db),push:pushConfiguration(),whatsapp:whatsappConfiguration(),health:await connectionHealth(db),serverTime:iso()});
      response.cookies.set(sessionCookie,token,{httpOnly:true,secure:new URL(request.url).protocol==="https:",sameSite:"strict",path:"/api/owner",maxAge:90*86400});return response;
    }
    const user=await requireOwner(request);
    if(method==="GET"){
      if(path[0]==="dashboard")return json({counts:await dashboard(db),health:await connectionHealth(db),at:iso()});
      if(path[0]==="orders"&&!path[1])return json({...await listOrders(new URL(request.url).searchParams,db),at:iso()});
      if(path[0]==="orders"&&path[1]){const detail=await orderDetail(path[1],db);const events=await db.prepare("SELECT e.provider_id,e.status,e.at,e.error_code FROM message_events e JOIN customer_messages m ON m.provider_id=e.provider_id WHERE m.order_number=? ORDER BY e.at DESC LIMIT 100").bind(path[1]).all();return json({...detail,messageEvents:events.results,whatsapp:whatsappConfiguration()});}
      if(path[0]==="inbox"){
        const page=Math.max(0,Math.min(10000,Number(new URL(request.url).searchParams.get("page"))||0));
        const result=await db.prepare("SELECT e.*,r.read_at FROM owner_events e LEFT JOIN owner_event_reads r ON r.event_id=e.id AND r.user_id=? WHERE e.kind!='test' OR json_extract(e.payload_json,'$.userId')=? ORDER BY e.created_at DESC LIMIT 31 OFFSET ?").bind(user.id,user.id,page*30).all();
        const unread=await db.prepare("SELECT COUNT(*) AS count FROM owner_events e LEFT JOIN owner_event_reads r ON r.event_id=e.id AND r.user_id=? WHERE r.read_at IS NULL AND (e.kind!='test' OR json_extract(e.payload_json,'$.userId')=?)").bind(user.id,user.id).first();
        return json({events:result.results.slice(0,30),hasMore:result.results.length>30,unread});
      }
      if(path[0]==="settings"){
        const devices=await db.prepare("SELECT id,name,created_at,last_seen,revoked_at,last_status,last_error,session_id=? AS current_session FROM owner_devices WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(user.sessionId,user.id).all();
        const members=user.role==="owner"?(await db.prepare("SELECT email,role,status,created_at FROM owner_members ORDER BY created_at").all()).results:[];
        const recentJobs=await db.prepare("SELECT j.status,j.last_error,j.accepted_at,j.due_at FROM notification_jobs j JOIN owner_devices d ON d.id=j.device_id WHERE d.user_id=? ORDER BY j.due_at DESC LIMIT 12").bind(user.id).all();
        return json({user,devices:devices.results,members,preferences:await preferences(user.id,db),settings:await settings(db),push:pushConfiguration(),whatsapp:whatsappConfiguration(),health:await connectionHealth(db),recentJobs:recentJobs.results});
      }
    }
    if(method==="POST"||method==="PATCH"||method==="DELETE"){
      if(path[0]==="orders"&&path[1]){
        if(path[2]==="messages"){await messageAction(path[1],body,user,db);later(runJobs(false));return json({ok:true});}
        return json(await updateOrderAction(path[1],body,user,db));
      }
      if(path[0]==="devices"){
        if(method==="DELETE"&&path[1]){await db.batch([db.prepare("UPDATE owner_devices SET revoked_at=? WHERE id=? AND user_id=?").bind(iso(),path[1],user.id),audit(db,null,crypto.randomUUID(),user.email,"device-removed",{deviceId:path[1]},true)]);return json({ok:true});}
        if(path[1]==="test"){
          const deviceId=safeText(body.deviceId,80),device=await db.prepare("SELECT id FROM owner_devices WHERE id=? AND user_id=? AND session_id=? AND revoked_at IS NULL").bind(deviceId,user.id,user.sessionId).first();
          if(!device)throw new ApiError(400,"Enable notifications on this device first.");
          const recent=await db.prepare("SELECT id FROM owner_events WHERE kind='test' AND json_extract(payload_json,'$.deviceId')=? AND created_at>?").bind(deviceId,new Date(Date.now()-30000).toISOString()).first();if(recent)throw new ApiError(429,"Please wait 30 seconds before another test.");
          await db.prepare("INSERT INTO owner_events (id,kind,created_at,payload_json,available_at) VALUES (?,'test',?,?,?)").bind(crypto.randomUUID(),iso(),JSON.stringify({deviceId,userId:user.id}),iso()).run();later(runJobs(false));return json({ok:true,message:"Test queued. Provider acceptance will appear below; it is not proof of phone delivery."});
        }
        return json(await registerDevice(body,user,db));
      }
      if(path[0]==="logout"){
        await db.batch([db.prepare("UPDATE owner_sessions SET revoked_at=? WHERE id=? AND user_id=?").bind(iso(),user.sessionId,user.id),db.prepare("UPDATE owner_devices SET revoked_at=? WHERE session_id=? AND user_id=?").bind(iso(),user.sessionId,user.id)]);
        const response=json({ok:true});response.cookies.set(sessionCookie,"",{path:"/api/owner",httpOnly:true,maxAge:0});return response;
      }
      if(path[0]==="inbox"){
        if(body.all===true)await db.prepare("INSERT OR IGNORE INTO owner_event_reads (id,user_id,event_id,read_at) SELECT ?||':'||id,?,id,? FROM owner_events WHERE kind!='test' OR json_extract(payload_json,'$.userId')=?").bind(user.id,user.id,iso(),user.id).run();
        else await db.prepare("INSERT OR IGNORE INTO owner_event_reads (id,user_id,event_id,read_at) SELECT ?||':'||id,?,id,? FROM owner_events WHERE id=? AND (kind!='test' OR json_extract(payload_json,'$.userId')=?)").bind(user.id,user.id,iso(),safeText(body.eventId,150),user.id).run();return json({ok:true});
      }
      if(path[0]==="preferences"){
        const value={newOrders:body.newOrders===true,reminders:body.reminders===true,previews:body.previews===true};
        await db.prepare("INSERT OR IGNORE INTO owner_preferences (user_id,json) VALUES (?,'{}')").bind(user.id).run();
        const result=await db.prepare("UPDATE owner_preferences SET json=?,version=version+1 WHERE user_id=? AND version=?").bind(JSON.stringify(value),user.id,body.version).run();if(!result.meta.changes)throw new ApiError(409,"Preferences changed on another phone. Refresh and try again.");return json(await preferences(user.id,db));
      }
      if(path[0]==="reminders"){
        requireAdministrator(user);const value={...defaultReminders} as ReminderSettings;
        for(const key of ["firstMinutes","secondMinutes","repeatMinutes","pendingMinutes","beforeDeliveryMinutes"] as const){const n=Number(body[key]);if(!Number.isInteger(n)||n<(key==="repeatMinutes"||key==="pendingMinutes"?60:1)||n>10080)throw new ApiError(400,"Reminder intervals must be whole minutes; repeat and pending intervals must be at least 60 minutes.");value[key]=n;}
        if(value.secondMinutes<=value.firstMinutes)throw new ApiError(400,"The second acknowledgement reminder must be later than the first.");
        for(const key of ["quietStart","quietEnd","dailyTime"] as const){const time=safeText(body[key],5);if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new ApiError(400,"Choose valid times in IST.");value[key]=time;}
        value.dailySummary=body.dailySummary===true;value.initialDuringQuiet=body.initialDuringQuiet===true;
        await db.prepare("INSERT OR IGNORE INTO owner_settings (id,json) VALUES ('reminders','{}')").run();
        const result=await db.batch([db.prepare("UPDATE owner_settings SET json=?,version=version+1 WHERE id='reminders' AND version=?").bind(JSON.stringify(value),body.version),audit(db,null,crypto.randomUUID(),user.email,"reminder-settings-updated",value,true)]);if(!result[0].meta.changes)throw new ApiError(409,"Settings changed on another phone. Refresh and try again.");return json(await settings(db));
      }
      if(path[0]==="members"){
        requireAdministrator(user);const email=safeText(body.email,200).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new ApiError(400,"Enter the staff member's ChatGPT sign-in email.");
        if(method==="DELETE"){
          if(email===user.email)throw new ApiError(400,"You cannot remove your own owner access.");
          await db.batch([db.prepare("UPDATE owner_members SET status='revoked' WHERE email=? AND role='staff'").bind(email),audit(db,null,crypto.randomUUID(),user.email,"staff-access-revoked",{email},true),db.prepare("UPDATE owner_devices SET revoked_at=? WHERE user_id IN (SELECT user_id FROM owner_members WHERE email=? AND status='revoked')").bind(iso(),email),db.prepare("UPDATE owner_sessions SET revoked_at=? WHERE user_id IN (SELECT user_id FROM owner_members WHERE email=? AND status='revoked')").bind(iso(),email)]);
        }else await db.batch([db.prepare("INSERT INTO owner_members (email,role,status,created_at,invited_by) VALUES (?,'staff','active',?,?) ON CONFLICT(email) DO UPDATE SET status='active' WHERE owner_members.role='staff'").bind(email,iso(),user.email),audit(db,null,crypto.randomUUID(),user.email,"staff-authorised",{email},true)]);
        return json({ok:true});
      }
    }
    return json({error:"Not found."},404);
  }catch(error){if(error instanceof ApiError)return json({error:error.message},error.status);console.error("Owner API unavailable",error instanceof Error?error.name:"unknown");return json({error:"Orders could not be synced. Your saved data has not been cleared. Please retry."},503);}
}
export const GET=handler;export const POST=handler;export const PATCH=handler;export const DELETE=handler;
