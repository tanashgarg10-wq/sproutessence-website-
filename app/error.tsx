"use client";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) { return <main className="shell order-state"><span className="status-icon failed"><AlertCircle /></span><span className="eyebrow">Something went wrong</span><h1>We couldn’t load this page.</h1><p>Please try again. If the problem continues, use WhatsApp to contact SproutEssence.</p><div className="hero-actions"><button className="button" onClick={reset}>Try again</button><Link className="button button-secondary" href="/">Go home</Link></div></main>; }
