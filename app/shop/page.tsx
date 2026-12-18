import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { ShopCatalogue } from "@/components/ShopCatalogue";

export const metadata: Metadata = { title: "Shop Microgreens", description: "Shop fresh microgreens, curated Mix Boxes, grow-at-home kits and professional single-level grow racks in Noida." };
export default function ShopPage() { return <main><PageHero eyebrow="The SproutEssence shop" title="Fresh choices, thoughtfully grown." description="Explore premium microgreens, flavour-led Mix Boxes and practical ways to grow indoors." compact /><ShopCatalogue /></main>; }
