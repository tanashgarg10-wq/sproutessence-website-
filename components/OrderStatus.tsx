"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock3 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatINR, whatsappUrl } from "@/lib/business";
import type { StoredOrder } from "@/lib/orders";

export function OrderStatus({ mode }: { mode: "confirmation" | "success" | "failed" }) {
  const params = useSearchParams();
  const orderNumber = params.get("order") ?? "";
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    if (!orderNumber) { setLoading(false); return; }
    fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, { cache: "no-store" }).then(async response => { const data=await response.json(); if(!response.ok)throw new Error(data.error||"Order details could not be loaded.");return data.order; }).then(setOrder).catch(error=>setLoadError(error.message)).finally(()=>setLoading(false));
  }, [orderNumber]);

  if (loading) return <main className="shell order-state"><span className="status-icon pending"><Clock3 /></span><h1>Checking your order…</h1></main>;
  if (loadError) return <main className="shell order-state"><span className="status-icon pending"><AlertCircle /></span><h1>We can’t load your receipt right now.</h1><p>{loadError}</p><p>Your reference: {orderNumber}. Please do not place the order again just because this page could not load.</p><button className="button" onClick={()=>window.location.reload()}>Try again</button><p className="support-copy"><a href={whatsappUrl(`Hi SproutEssence, please check order ${orderNumber}.`)}>Contact SproutEssence</a></p></main>;
  if (!order) return <main className="shell order-state"><span className="status-icon failed"><AlertCircle /></span><span className="eyebrow">Order unavailable</span><h1>We couldn’t find that order.</h1><p>Check the reference or contact SproutEssence® for help.</p><div className="hero-actions"><Link className="button" href="/shop">Continue shopping</Link><a className="button button-secondary" href={whatsappUrl("Hi SproutEssence, I need help finding my order.")} target="_blank" rel="noreferrer">WhatsApp support</a></div></main>;

  const paid = order.paymentState === "Paid";
  const failed = mode === "failed" || order.paymentState === "Payment Failed";
  return <main className="shell order-state detailed"><span className={`status-icon ${failed ? "failed" : "success"}`}>{failed ? <AlertCircle /> : <CheckCircle2 />}</span><span className="eyebrow">Order {order.orderNumber}</span><h1>{failed ? "Payment was not completed." : paid ? "Payment verified. Thank you." : "Your order is confirmed."}</h1><p>{failed ? "Your order details are kept so you can ask us for help." : paid ? "We’ve verified the payment. A SproutEssence® representative will coordinate the next step with you." : "Thank you. A SproutEssence® representative will contact you on WhatsApp to confirm delivery timing, charges and payment. You do not need to send a message."}</p><section className="order-receipt"><div className="receipt-heading"><h2>Order summary</h2><span className={`status-pill ${order.fulfilmentState.toLowerCase().replaceAll(" ", "-")}`}>{order.fulfilmentState}</span></div>{order.items.map((item) => <div className="receipt-line" key={item.productId}><Image src={item.image} width={64} height={64} alt={item.actualProduct} /><div><strong>{item.name}</strong><small>{item.variant} · Qty {item.quantity}</small></div><strong>{formatINR(item.lineTotal)}</strong></div>)}<dl className="totals"><div><dt>Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div><div><dt>Delivery</dt><dd>{order.deliveryCharge === null ? "To be confirmed" : formatINR(order.deliveryCharge)}</dd></div><div className="grand-total"><dt>Current total</dt><dd>{formatINR(order.finalTotal)}</dd></div></dl><div className="receipt-address"><strong>Delivery to</strong><p>{order.customer.name}<br />{order.delivery.address}{order.delivery.building ? `, ${order.delivery.building}` : ""}<br />{order.delivery.locality}, {order.delivery.city}, {order.delivery.state} {order.delivery.pinCode}</p></div></section><div className="hero-actions"><Link className="button" href="/shop">Continue shopping</Link></div><p className="support-copy">Need help? <a href={whatsappUrl(`Hi SproutEssence, I need help with order ${order.orderNumber}.`)} target="_blank" rel="noreferrer">Contact SproutEssence®</a>.</p></main>;
}
