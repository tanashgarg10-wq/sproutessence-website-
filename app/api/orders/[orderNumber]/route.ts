import { NextResponse } from "next/server";
import { getOrder } from "@/lib/orders";
import { database, sha256 } from "@/lib/owner/db";

export async function GET(request: Request, context: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await context.params;
  if (!/^SE-[A-Z0-9-]+$/.test(orderNumber)) return NextResponse.json({ error: "Invalid order reference." }, { status: 400 });
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer /, "") || request.headers.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith(`se_receipt_${orderNumber}=`))?.split("=")[1] || "";
    const permitted = token && await database().prepare("SELECT order_number FROM order_requests WHERE order_number=? AND receipt_hash=?").bind(orderNumber, await sha256(token)).first();
    if (!permitted) return NextResponse.json({ error: "Open the confirmation on the device used to place this order, or contact us for help." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    const order = await getOrder(orderNumber);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ order }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Order details are temporarily unavailable." }, { status: 500 });
  }
}
