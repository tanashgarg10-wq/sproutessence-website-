import { NextResponse } from "next/server";
import { saveEnquiry } from "@/lib/orders";

function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = { name: clean(body.name, 100), mobile: clean(body.mobile, 10), email: clean(body.email, 160), type: clean(body.type, 80), message: clean(body.message, 1500) };
    if (input.name.length < 2 || !/^[6-9]\d{9}$/.test(input.mobile) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) || !input.type || input.message.length < 4) return NextResponse.json({ error: "Please check the details in your enquiry." }, { status: 400 });
    await saveEnquiry(input);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not save your enquiry. Please try again or use WhatsApp." }, { status: 500 });
  }
}
