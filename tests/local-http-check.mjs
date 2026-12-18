import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

// This test is intentionally restricted to a local isolated preview. It never contacts production.
const base="http://127.0.0.1:8787";
const identity={"oai-authenticated-user-id":"local-owner-http-test","oai-authenticated-user-email":"owner@example.test"};
const mutation={origin:"https://sproutessence.com","x-owner-request":"1","content-type":"application/json"};
const request=(path,options={})=>fetch(base+path,options);
const checked=async(response,status)=>{assert.equal(response.status,status,await response.clone().text());return response;};

await checked(await request("/owner"),200);
await checked(await request("/api/owner/orders"),401);
await checked(await request("/api/owner/bootstrap",{method:"POST",headers:{...mutation,"oai-authenticated-user-id":"stranger","oai-authenticated-user-email":"stranger@example.test"},body:"{}"}),403);
const auth=await checked(await request("/api/owner/bootstrap",{method:"POST",headers:{...identity,...mutation},body:"{}"}),200);
const session=auth.headers.get("set-cookie").split(";")[0];
const owner={...identity,...mutation,cookie:session};
await checked(await request("/api/owner/orders",{headers:owner}),200);
const key=randomUUID();
const payload={customer:{name:"LOCAL HTTP TEST ONLY",phone:"9999900000",email:"local-test@example.test"},delivery:{address:"LOCAL TEST ADDRESS",locality:"Local test",city:"Test",state:"Test",pinCode:"123456"},items:[{productId:"fresh-sunflower",quantity:2,unitPrice:1}],whatsappConsent:false};
const submit=()=>request("/api/orders",{method:"POST",headers:{"content-type":"application/json","idempotency-key":key},body:JSON.stringify(payload)});
const created=await checked(await submit(),201),receipt=created.headers.get("set-cookie").split(";")[0],data=await created.json();
assert.equal(data.order.subtotal,398);
assert.equal(data.durable,true);
const again=await(await checked(await submit(),200)).json();
assert.equal(data.order.orderNumber,again.order.orderNumber);
const orderPath=`/api/orders/${data.order.orderNumber}`;
await checked(await request(orderPath),403);
await checked(await request(orderPath,{headers:{cookie:receipt}}),200);
const detailPath=`/api/owner/orders/${data.order.orderNumber}`;
await checked(await request(detailPath,{headers:owner}),200);
await checked(await request(detailPath,{method:"POST",headers:{...owner,origin:"https://untrusted.example"},body:JSON.stringify({action:"status",state:"Completed",version:0,actionId:randomUUID(),confirm:true})}),403);
const complete=await(await checked(await request(detailPath,{method:"POST",headers:owner,body:JSON.stringify({action:"status",state:"Completed",version:0,actionId:randomUUID(),confirm:true})}),200)).json();
assert.equal(complete.order.fulfilmentState,"Completed");assert.equal(complete.order.paymentState,"Payment Pending");
const settings=await(await checked(await request("/api/owner/settings",{headers:owner}),200)).json();
assert.equal(settings.whatsapp.enabled,false);
assert.equal(settings.health.scheduler.healthy,false);
const sw=await checked(await request("/owner-sw.js"),200);
assert.ok((await sw.text()).includes("self.addEventListener('push'"));
// Root script's default allowed scope is /; registration restricts it to /owner.
await checked(await request("/api/jobs/run",{method:"POST"}),401);
console.log("Local Worker HTTP checks passed: private APIs, checkout replay/prices, receipt privacy, independent states, CSRF, disabled Meta/scheduler, service-worker scope.");
