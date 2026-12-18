import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
export const metadata: Metadata = { title: "Checkout", description: "Create a secure SproutEssence order for WhatsApp confirmation.", robots: { index: false, follow: false } };
export default function CheckoutPage() { return <main className="checkout-page shell"><div className="checkout-heading"><span className="eyebrow">Secure checkout</span><h1>Almost at your fresh harvest.</h1><p>Your order is price-checked and saved by the backend before WhatsApp confirmation.</p></div><CheckoutForm /></main>; }
