import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, CalendarDays, ChefHat, Stethoscope } from "lucide-react";
import { PageHero } from "@/components/PageHero";

export const metadata: Metadata = { title: "Subscriptions & Wholesale", description: "Enquire about regular microgreen supply, chef boxes, custom quantities and SproutEssence partnerships in Noida." };
const audiences = [
  { icon: CalendarDays, title: "Regular customers", text: "Enquire about a recurring fresh supply or a simple weekly ordering rhythm. Recurring card billing is not active yet." },
  { icon: Stethoscope, title: "Nutritionists & dietitians", text: "Explore partnership ideas, client education and suitable fresh-supply arrangements without overstated health claims." },
  { icon: ChefHat, title: "Restaurants & chefs", text: "Discuss regular harvests, chef boxes, custom quantities and selected custom mixes for service." },
  { icon: BriefcaseBusiness, title: "Retail & businesses", text: "Tell us about your volume, schedule and format so SproutEssence can assess a practical wholesale plan." },
];
export default function SubscriptionsPage() { return <main><PageHero eyebrow="Fresh supply & partnerships" title="A more regular rhythm of fresh." description="For homes, wellness professionals, chefs, restaurants and businesses looking for a dependable conversation around supply." /><section className="section"><div className="shell partnership-grid">{audiences.map(({ icon: Icon, title, text }, index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><Icon /><h2>{title}</h2><p>{text}</p><Link className="text-link" href={`/contact?type=${encodeURIComponent(title)}`}>Start an enquiry <ArrowRight size={16} /></Link></article>)}</div></section><section className="section final-cta"><div className="shell"><span className="eyebrow light">Tell us what you need</span><h2>Harvest plans should fit the kitchen.</h2><p>Share your preferred varieties, quantities and schedule. We’ll respond with what is realistically available.</p><Link className="button button-light" href="/contact">Contact SproutEssence</Link></div></section></main>; }
