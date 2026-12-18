import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderStatus } from "@/components/OrderStatus";
export const metadata: Metadata = { title: "Payment Not Completed", robots: { index: false, follow: false } };
export default function Page() { return <Suspense fallback={<main className="shell order-state"><h1>Checking order…</h1></main>}><OrderStatus mode="failed" /></Suspense>; }
