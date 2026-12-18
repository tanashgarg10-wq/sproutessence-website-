import Image from "next/image";
import Link from "next/link";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { business, whatsappUrl } from "@/lib/business";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand"><Image src="/images/brand/sproutessence-logo.webp" width={66} height={66} alt="SproutEssence official logo" /><h2>Rooted in freshness.</h2><p>Growing premium microgreens for vibrant everyday living in Noida.</p><a className="text-link light" href={whatsappUrl("Hi SproutEssence, I would like help choosing microgreens.")} target="_blank" rel="noreferrer">Chat on WhatsApp →</a></div>
        <div><h3>Shop</h3><Link href="/fresh-microgreens">Fresh Microgreens</Link><Link href="/mix-boxes">Mix Boxes</Link><Link href="/grow-at-home">Grow Your Own</Link><Link href="/grow-racks">Professional Grow Racks</Link></div>
        <div><h3>Discover</h3><Link href="/benefits">Benefits & Uses</Link><Link href="/about">Our Story</Link><Link href="/subscriptions-wholesale">Subscriptions & Wholesale</Link><Link href="/contact">Contact</Link></div>
        <div><h3>Connect</h3><p><MapPin size={16} />{business.location}</p><a href={`tel:${business.phone}`}><Phone size={16} />{business.phone}</a><a href={`mailto:${business.email}`}><Mail size={16} />{business.email}</a><a href={`https://instagram.com/${business.instagram}`} target="_blank" rel="noreferrer"><Instagram size={16} />@{business.instagram}</a></div>
      </div>
      <div className="shell footer-bottom"><span>© {new Date().getFullYear()} SproutEssence®. All rights reserved.</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/shipping-delivery">Shipping</Link><Link href="/cancellation-refund">Cancellation & refunds</Link></div></div>
    </footer>
  );
}
