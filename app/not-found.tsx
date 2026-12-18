import Link from "next/link";
import { Leaf } from "lucide-react";
export default function NotFound() { return <main className="shell order-state"><span className="status-icon pending"><Leaf /></span><span className="eyebrow">404 · Missing page</span><h1>This sprout hasn’t grown yet.</h1><p>The page may have moved, or the product is not currently in the catalogue.</p><div className="hero-actions"><Link className="button" href="/shop">Visit the shop</Link><Link className="button button-secondary" href="/">Go home</Link></div></main>; }
