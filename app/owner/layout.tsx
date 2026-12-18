import type { Metadata, Viewport } from "next";
import "./owner.css";

export const metadata: Metadata = {
  title: "SproutEssence Orders", description: "Private order workspace for SproutEssence owners and authorised staff.",
  manifest: "/owner/manifest.webmanifest", robots: { index: false, follow: false },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SE Orders" },
  icons: { apple: "/owner/icon-192.png", icon: "/images/brand/sproutessence-logo.webp" },
};
export const viewport: Viewport = { themeColor: "#173d2d", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function OwnerLayout({ children }: { children: React.ReactNode }) { return <div className="owner-app">{children}</div>; }
