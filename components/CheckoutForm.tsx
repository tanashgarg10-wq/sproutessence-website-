"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { products } from "@/lib/catalog";
import { deliveryConfig, formatINR } from "@/lib/business";
import { useCart } from "./CartProvider";

type Errors = Record<string, string>;

export function CheckoutForm() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const sending = useRef(false);

  function validate(payload: Record<string, string>) {
    const next: Errors = {};
    if (payload.fullName.trim().length < 2) next.fullName = "Please enter your full name.";
    if (!/^[6-9]\d{9}$/.test(payload.phone)) next.phone = "Enter a valid 10-digit Indian mobile number.";
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) next.email = "Enter a valid email address.";
    if (payload.address.trim().length < 4) next.address = "Please enter your house, flat or apartment details.";
    if (payload.locality.trim().length < 2) next.locality = "Please enter your sector or locality.";
    if (payload.city.trim().length < 2) next.city = "Please enter your city.";
    if (payload.state.trim().length < 2) next.state = "Please enter your state.";
    if (!/^\d{6}$/.test(payload.pinCode)) next.pinCode = "Enter a valid 6-digit PIN code.";
    return next;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setServerError("");
    if (!items.length || sending.current) return;
    const form = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    const nextErrors = validate(form); setErrors(nextErrors); if (Object.keys(nextErrors).length) return;
    setSubmitting(true); sending.current = true;
    try {
      const payload = JSON.stringify({ customer: { name: form.fullName, phone: form.phone, email: form.email }, delivery: { address: form.address, building: form.building, locality: form.locality, city: form.city, state: form.state, pinCode: form.pinCode, instructions: form.instructions }, whatsappConsent: form.whatsappConsent === "on", items });
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload))), byte => byte.toString(16).padStart(2, "0")).join("");
      const keyName = `se-checkout-${fingerprint}`;
      let requestId = sessionStorage.getItem(keyName);
      if (!requestId) { requestId = crypto.randomUUID(); sessionStorage.setItem(keyName, requestId); }
      const response = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": requestId }, body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not create your order.");
      sessionStorage.removeItem(keyName);
      clearCart(); router.push(`/order/confirmation?order=${encodeURIComponent(result.order.orderNumber)}`);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "We could not confirm your order. Your cart is safe; please retry.");
      setSubmitting(false); sending.current = false;
    }
  }

  if (!items.length) return <div className="empty-state checkout-empty"><h1>Your cart is empty.</h1><p>Add something fresh before heading to checkout.</p><Link className="button" href="/shop">Shop microgreens</Link></div>;

  return <form className="checkout-layout" onSubmit={submit} noValidate><div className="checkout-form-column"><section className="checkout-panel"><div className="panel-number">01</div><div><span className="eyebrow">Customer</span><h2>How can we reach you?</h2></div><label>Full name<input name="fullName" autoComplete="name" />{errors.fullName && <small className="field-error">{errors.fullName}</small>}</label><div className="field-grid"><label>Mobile / WhatsApp<input name="phone" autoComplete="tel" inputMode="numeric" />{errors.phone && <small className="field-error">{errors.phone}</small>}</label><label>Email <small>(optional)</small><input name="email" type="email" autoComplete="email" />{errors.email && <small className="field-error">{errors.email}</small>}</label></div></section><section className="checkout-panel"><div className="panel-number">02</div><div><span className="eyebrow">Delivery</span><h2>Where should we bring your order?</h2></div><label>Flat / apartment / house<input name="address" autoComplete="address-line1" />{errors.address && <small className="field-error">{errors.address}</small>}</label><label>Tower / building <small>(optional)</small><input name="building" autoComplete="address-line2" /></label><div className="field-grid"><label>Sector / locality<input name="locality" defaultValue="Sector 150" />{errors.locality && <small className="field-error">{errors.locality}</small>}</label><label>City<input name="city" defaultValue="Noida" />{errors.city && <small className="field-error">{errors.city}</small>}</label></div><div className="field-grid"><label>State<input name="state" defaultValue="Uttar Pradesh" />{errors.state && <small className="field-error">{errors.state}</small>}</label><label>PIN code<input name="pinCode" inputMode="numeric" autoComplete="postal-code" />{errors.pinCode && <small className="field-error">{errors.pinCode}</small>}</label></div><label>Delivery instructions <small>(optional)</small><textarea name="instructions" rows={3} /></label></section><section className="checkout-panel"><label className="checkout-whatsapp-consent"><input type="checkbox" name="whatsappConsent" /> Send my SproutEssence order updates on WhatsApp.</label><small>Optional. Automated messages are sent only after the WhatsApp service is connected.</small></section><section className="checkout-panel payment-mode"><div className="panel-number">03</div><div><span className="eyebrow">Order confirmation</span><h2>No WhatsApp hand-off required</h2><p>Place the order here and you’re done. Your order will be confirmed immediately, and a SproutEssence® representative will contact you on WhatsApp to confirm delivery timing, charges and payment. No card or UPI credentials are collected here.</p></div></section></div><aside className="order-summary"><span className="eyebrow">Order summary</span><h2>Your fresh order</h2><div className="summary-lines">{items.map((line) => { const product = products.find((item) => item.id === line.productId); if (!product) return null; return <div className="summary-line" key={`${line.productId}-${line.variant ?? "default"}`}><div className="summary-image"><Image src={product.image} width={64} height={64} alt={product.actualProduct} /><span>{line.quantity}</span></div><div><strong>{product.name}</strong><small>{line.variant || product.weight || product.size}</small></div><strong>{formatINR(product.price * line.quantity)}</strong></div>; })}</div><dl className="totals"><div><dt>Subtotal</dt><dd>{formatINR(subtotal)}</dd></div><div><dt>Delivery</dt><dd>To be confirmed</dd></div><div className="grand-total"><dt>Current total</dt><dd>{formatINR(subtotal)}</dd></div></dl><p className="summary-note">{deliveryConfig.message}</p>{serverError && <p className="form-message error" role="alert">{serverError}</p>}<button className="button button-wide" disabled={submitting}>{submitting ? "Confirming your order…" : "Confirm order"}</button><p className="secure-note">Your order is confirmed here. A representative will contact the WhatsApp number above.</p></aside></form>;
}
