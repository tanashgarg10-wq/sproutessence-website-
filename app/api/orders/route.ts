import { NextResponse } from "next/server";
import { products } from "@/lib/catalog";
import { business, deliveryConfig } from "@/lib/business";
import { createDurableOrder, type StoredOrder } from "@/lib/orders";
import { later, safeText, sha256 } from "@/lib/owner/db";
import { runJobs } from "@/lib/owner/jobs";

export async function POST(request: Request) {
  try {
    if(Number(request.headers.get("content-length")||0)>30000)return NextResponse.json({error:"Order details are too large."},{status:413});
    const raw=await request.text();if(raw.length>30000)return NextResponse.json({error:"Order details are too large."},{status:413});
    const body=JSON.parse(raw), requestId=request.headers.get("idempotency-key")||body.requestId;
    if(typeof requestId!=="string"||!/^[-\w]{24,80}$/.test(requestId))return NextResponse.json({error:"Please refresh checkout and try again."},{status:400});
    const name=safeText(body.customer?.name,100),phone=safeText(body.customer?.phone,20),email=safeText(body.customer?.email,160);
    const address=safeText(body.delivery?.address,240),locality=safeText(body.delivery?.locality,100),city=safeText(body.delivery?.city,100),state=safeText(body.delivery?.state,100),pinCode=safeText(body.delivery?.pinCode,12);
    if(name.length<2||!/^[6-9]\d{9}$/.test(phone)||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||address.length<4||!locality||!city||!state||!/^\d{6}$/.test(pinCode))return NextResponse.json({error:"Please check your customer and delivery details."},{status:400});
    if(!Array.isArray(body.items)||!body.items.length||body.items.length>50)return NextResponse.json({error:"Please check the items in your cart."},{status:400});
    const combined=new Map<string,number>();
    for(const line of body.items){if(typeof line.productId!=="string"||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>99)return NextResponse.json({error:"Please use whole quantities from 1 to 99."},{status:400});combined.set(line.productId,(combined.get(line.productId)||0)+line.quantity);}
    const items:StoredOrder["items"]=[];
    for(const [id,quantity] of combined){const product=products.find(p=>p.id===id);if(!product||quantity>99||["out-of-stock","coming-soon"].includes(product.stock))return NextResponse.json({error:"One or more products are unavailable in the requested quantity."},{status:409});items.push({productId:id,slug:product.slug,name:product.name,actualProduct:product.actualProduct,variant:product.weight||product.size||product.variant,quantity,unitPrice:product.price,lineTotal:product.price*quantity,image:product.image});}
    items.sort((a,b)=>a.productId.localeCompare(b.productId));
    const subtotal=items.reduce((sum,i)=>sum+i.lineTotal,0),charge=deliveryConfig.charge;
    const stable={customer:{name,phone,email:email||undefined},delivery:{address,building:safeText(body.delivery?.building,240),locality,city,state,pinCode,instructions:safeText(body.delivery?.instructions,500)},items,subtotal,deliveryCharge:charge,discount:0,finalTotal:subtotal+(charge??0),whatsappConsent:body.whatsappConsent===true};
    const {whatsappConsent,...fields}=stable;
    const order:StoredOrder={...fields,orderNumber:`SE-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${crypto.randomUUID().replaceAll("-","").slice(0,12).toUpperCase()}`,createdAt:new Date().toISOString(),currency:business.currency,paymentProvider:"manual",providerOrderId:null,providerPaymentId:null,paymentState:"Payment Pending",fulfilmentState:"New",customerNotes:stable.delivery.instructions};
    const result=await createDurableOrder(order,requestId,await sha256(JSON.stringify(stable)),whatsappConsent);
    later(runJobs(false));
    const response=NextResponse.json({order:result.order,duplicate:result.duplicate,durable:true},{status:result.duplicate?200:201,headers:{"Cache-Control":"no-store"}});
    response.cookies.set(`se_receipt_${result.order.orderNumber}`,result.receiptToken,{httpOnly:true,secure:new URL(request.url).protocol==="https:",sameSite:"lax",path:`/api/orders/${result.order.orderNumber}`,maxAge:30*86400});
    return response;
  }catch(error){if(error instanceof Error&&error.message==="IDEMPOTENCY_CONFLICT")return NextResponse.json({error:"Checkout details changed while this order was being submitted. Refresh the page to start a new order."},{status:409});console.error("Order creation did not complete",error instanceof Error?error.name:"storage-error");return NextResponse.json({error:"We could not confirm your order. Your cart is safe. Please retry; the same request will not create a duplicate."},{status:503});}
}
