import { NextResponse } from "next/server";
import { getOrder, updateOrder } from "@/lib/orders";
import { getPaymentAdapter, paymentConfiguration } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const { orderNumber } = await request.json();
    const order = typeof orderNumber === "string" ? await getOrder(orderNumber) : null;
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const adapter = getPaymentAdapter();
    if (!adapter) return NextResponse.json({ error: "Online payment is not configured. Please use WhatsApp confirmation for now.", paymentConfigured: paymentConfiguration().configured }, { status: 503 });
    const session = await adapter.createPayment(order);
    order.providerOrderId = session.providerOrderId; order.paymentState = "Payment Pending"; await updateOrder(order);
    return NextResponse.json({ session });
  } catch {
    return NextResponse.json({ error: "A payment session could not be created." }, { status: 500 });
  }
}
