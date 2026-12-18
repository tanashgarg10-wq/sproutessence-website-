import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderStatus } from "@/components/OrderStatus";
export const metadata: Metadata = { title: "Order Confirmation", robots: { index: false, follow: false } };
export default function Page() { return <Suspense fallback={<main className="shell order-state"><h1>Loading order…</h1></main>}><OrderStatus mode="confirmation" /></Suspense>; }
