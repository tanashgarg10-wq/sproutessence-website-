"use client";

import Link from "next/link";
import { Menu, ShoppingBag, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navigation } from "@/lib/business";
import { createPortal } from "react-dom";
import { useCart } from "./CartProvider";

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { count, openCart } = useCart();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="announcement">Freshly grown in Sector 150, Noida · WhatsApp orders available</div>
      <div className="header-inner shell">
        <button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
        <Link className="brand" href="/" aria-label="SproutEssence home">
          {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/brand/sproutessence-logo.webp" width="48" height="48" alt="SproutEssence official logo" />
          <span><strong>SproutEssence<sup>®</sup></strong><small>Freshness, thoughtfully grown</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => <Link key={item.href} className={pathname === item.href ? "active" : ""} href={item.href}>{item.label}</Link>)}
        </nav>
        <div className="header-actions">
          <Link href="/shop" className="button button-small desktop-shop">Shop now</Link>
          <button className="cart-button" onClick={openCart} aria-label={`Open cart with ${count} items`}>
            <ShoppingBag size={22} /><span className="cart-count" aria-hidden="true">{count}</span>
          </button>
        </div>
      </div>
      {mounted && createPortal(<div className={`mobile-menu ${menuOpen ? "open" : ""}`} aria-hidden={!menuOpen}>
        <button className="menu-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />
        <div className="mobile-menu-panel" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="mobile-menu-top"><span className="eyebrow">Explore SproutEssence®</span><button className="icon-button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X /></button></div>
          <nav>{navigation.map((item) => <Link key={item.href} className={pathname === item.href ? "active" : ""} href={item.href}>{item.label}</Link>)}</nav>
          <Link href="/shop" className="button button-wide">Shop microgreens</Link>
        </div>
      </div>, document.body)}
    </header>
  );
}
