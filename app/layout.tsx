import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { SiteFrame } from "@/components/SiteFrame";

const serif = Cormorant_Garamond({ subsets: ["latin"], variable: "--font-serif", weight: ["500", "600", "700"] });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://sproutessence.com"),
  title: { default: "SproutEssence | Premium Microgreens in Noida", template: "%s | SproutEssence" },
  description: "Fresh, premium, pesticide-free microgreens, curated Mix Boxes and growing solutions from Sector 150, Noida.",
  openGraph: { title: "SproutEssence", description: "Microgreens that awaken flavor, wellness, and creativity.", type: "website", locale: "en_IN", images: [{ url: "/images/brand/hero-microgreens.webp", width: 960, height: 960, alt: "A premium arrangement of fresh microgreens" }] },
  icons: { icon: "/images/brand/sproutessence-logo.webp" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${serif.variable} ${sans.variable}`}><CartProvider><SiteFrame>{children}</SiteFrame></CartProvider></body></html>;
}
