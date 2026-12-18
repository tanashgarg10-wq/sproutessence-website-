"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { CartDrawer } from "./CartDrawer";
import { Footer } from "./Footer";
import { FloatingWhatsApp } from "./FloatingWhatsApp";

export function SiteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/owner" || pathname.startsWith("/owner/")) return <>{children}</>;
  return <><Header /><CartDrawer />{children}<Footer /><FloatingWhatsApp /></>;
}
