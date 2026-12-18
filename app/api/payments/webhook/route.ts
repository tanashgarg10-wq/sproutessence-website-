import { NextResponse } from "next/server";
import { getPaymentAdapter, paymentConfiguration } from "@/lib/payments";
import { getOrder, hasPaymentEvent, recordPaymentEvent, updateOrder } from "@/lib/orders";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const adapter = getPaymentAdapter();
  const config = paymentConfiguration();
  if (!adapter) return NextResponse.json({ error: "Payment provider is not configured." }, { status: 503 });
  try {
    const event = await adapter.processWebhook(rawBody, request.headers.get("x-payment-signature"));
    if (!event.eventId || await hasPaymentEvent(event.eventId)) return NextResponse.json({ ok: true, duplicate: true });
    const order = await getOrder(event.orderNumber);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    await recordPaymentEvent(event.eventId, config.provider, JSON.parse(rawBody));
    order.paymentState = event.status === "paid" ? "Paid" : event.status === "refunded" ? "Refunded" : "Payment Failed";
    order.providerPaymentId = event.providerPaymentId ?? order.providerPaymentId;
    await updateOrder(order);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Webhook signature or payload could not be verified." }, { status: 400 });
  }
}
