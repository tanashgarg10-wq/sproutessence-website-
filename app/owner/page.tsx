import Image from "next/image";
import { LockKeyhole, BellRing, ClipboardCheck } from "lucide-react";
import { headers } from "next/headers";
import { OwnerApp } from "@/components/OwnerApp";
import { OwnerSessionCleanup } from "@/components/OwnerSessionCleanup";

export const dynamic = "force-dynamic";
export default async function OwnerPage({searchParams}:{searchParams:Promise<{order?:string}>}) {
  const requestHeaders=await headers();
  if(requestHeaders.get("oai-authenticated-user-id")&&requestHeaders.get("oai-authenticated-user-email"))return <OwnerApp/>;
  const order=(await searchParams).order; const returnTo=`/owner${order&&/^SE-[A-Z0-9-]+$/.test(order)?`?order=${order}`:""}`;
  return <main className="owner-gateway"><OwnerSessionCleanup/><section className="owner-login"><Image src="/images/brand/sproutessence-logo.webp" width={88} height={88} alt="SproutEssence logo" /><span className="owner-overline">YOUR DAILY ORDER WORKSPACE</span><h1>SproutEssence<br /><em>Orders</em></h1><p>From a fresh order to a happy delivery.<br />One place to keep everything moving.</p><a className="owner-button" href={`/signin-with-chatgpt?return_to=${encodeURIComponent(returnTo)}`} target="_top"><LockKeyhole size={19} /> Sign in with ChatGPT</a><small>Access is limited to the owner and explicitly authorised staff.</small><div className="owner-login-features"><span><BellRing size={20} /> Order alerts on your phone</span><span><ClipboardCheck size={20} /> Acknowledge, prepare and complete</span></div><a className="owner-text-link" href="/">Visit the storefront</a></section><aside className="owner-install"><span className="owner-overline">AT HAND, EVERY DAY</span><h2>Your shop.<br />In your pocket.</h2><p>Install SproutEssence Orders on your phone, then enable notifications inside the app.</p><h3>iPhone · iOS 16.4 or later</h3><p>Open this page in Safari, tap Share, then Add to Home Screen. Open the installed app to enable notifications.</p><h3>Android</h3><p>Open this page in Chrome and choose Install app or Add to Home screen from the menu.</p><small>Alerts depend on your connection, notification permission and phone settings. Your notification inbox keeps a record when an alert is missed.</small></aside></main>;
}
