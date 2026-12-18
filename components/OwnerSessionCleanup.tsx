"use client";
import { useEffect } from "react";
export function OwnerSessionCleanup(){useEffect(()=>{void fetch("/api/owner/session-close",{method:"POST",headers:{"x-owner-request":"1","Content-Type":"application/json"},body:"{}"}).catch(()=>{});if("serviceWorker"in navigator)void navigator.serviceWorker.getRegistration("/owner").then(async registration=>{registration?.active?.postMessage({type:"clear-notifications"});await(await registration?.pushManager.getSubscription())?.unsubscribe();});},[]);return null;}
