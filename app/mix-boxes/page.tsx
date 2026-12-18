import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { ProductGrid } from "@/components/ProductGrid";
import { getProductsByCategory } from "@/lib/catalog";

export const metadata: Metadata = { title: "Microgreen Mix Boxes", description: "Six curated microgreen Mix Boxes from SproutEssence, starting at ₹199 per 50 g." };
export default function MixPage() { const mixes = getProductsByCategory("mix"); return <main><PageHero eyebrow="Curated Mix Boxes" title="Designed to make fresh eating effortless." description="Each box brings four complementary microgreens together for balanced flavour, texture and colour—starting at ₹199 / 50 g."><Link className="button" href="#mixes">Explore all mixes <ArrowRight size={18} /></Link></PageHero><section className="section" id="mixes"><div className="shell"><ProductGrid products={mixes} /></div></section><section className="section tinted"><div className="shell simple-split"><div><span className="eyebrow">A practical ritual</span><h2>Open. Sprinkle. Finish beautifully.</h2></div><div><p>Use Mix Boxes across breakfasts, dals, curries, salads, soups, wraps and grain bowls. Keep the leaves chilled and dry, then rinse gently just before use.</p><p className="disclaimer">Product names describe the intended flavour-and-variety concept. They are not medical claims.</p></div></div></section></main>; }
