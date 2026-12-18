import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Droplets, Leaf, Palette, Recycle, Sparkles, Utensils } from "lucide-react";
import { PageHero } from "@/components/PageHero";

export const metadata: Metadata = { title: "Benefits & Everyday Uses", description: "A practical guide to the flavour, freshness, variety and everyday uses of microgreens." };
const benefits = [
  { icon: Sparkles, title: "Nutrient density", text: "Young edible greens are valued for packing varied plant nutrients into a small, easy-to-use form." },
  { icon: Utensils, title: "Big flavour", text: "From peppery radish to sweet pea shoots, microgreens add character without complicated prep." },
  { icon: Droplets, title: "Freshness", text: "Local, careful growing helps keep the distance from harvest to plate considered and personal." },
  { icon: Leaf, title: "Convenience", text: "Sprinkle them over familiar meals, layer into wraps, or blend selected varieties into smoothies." },
  { icon: Palette, title: "Plant diversity", text: "Different colours, leaf shapes and flavour profiles make it easier to vary what is on the plate." },
  { icon: Recycle, title: "Thoughtful growing", text: "Compact indoor growing can make efficient use of space while supporting regular local harvests." },
];
export default function BenefitsPage() { return <main><PageHero eyebrow="Benefits & everyday use" title="Small leaves. A more vibrant plate." description="Microgreens bring freshness, texture, flavour and plant variety to food you already love—without unrealistic wellness promises." /><section className="section"><div className="shell benefits-page-grid">{benefits.map(({ icon: Icon, title, text }, index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><Icon /><h2>{title}</h2><p>{text}</p></article>)}</div></section><section className="section use-section"><div className="shell"><div className="section-heading"><div><span className="eyebrow light">From breakfast to dinner</span><h2>One fresh detail, many possibilities.</h2></div><p>Try microgreens in salads, sandwiches, wraps, dals, curries, smoothies, bowls, soups, breakfast dishes and refined garnishes.</p></div><div className="use-marquee" aria-label="Microgreen uses"><span>Salads</span><span>Sandwiches</span><span>Dals</span><span>Curries</span><span>Smoothies</span><span>Garnishes</span></div><Link className="button button-light" href="/fresh-microgreens">Find your flavour <ArrowRight size={18} /></Link></div></section><section className="section"><div className="shell note-card"><Leaf /><div><h2>A thoughtful note on wellness.</h2><p>SproutEssence presents microgreens as fresh, varied food—not as a cure, treatment or substitute for medical advice. Individual nutrition needs vary; speak with a qualified professional for personal guidance.</p></div></div></section></main>; }
