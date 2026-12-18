import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { ProductGrid } from "@/components/ProductGrid";
import { getProductsByCategory } from "@/lib/catalog";

export const metadata: Metadata = { title: "Fresh Microgreens", description: "Nine premium fresh microgreen varieties grown indoors in Sector 150, Noida." };
export default function FreshPage() { const fresh = getProductsByCategory("fresh"); return <main><PageHero eyebrow="Fresh microgreens" title="Nine varieties. Infinite finishing touches." description="Freshly grown, carefully harvested and ready to bring flavour, texture and colour to everyday meals." /><section className="section"><div className="shell"><ProductGrid products={fresh} /></div></section></main>; }
