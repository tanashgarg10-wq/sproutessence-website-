"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, Minus, Plus, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useState } from "react";
import { categoryLabels, products, productPath, type Product } from "@/lib/catalog";
import { deliveryConfig, formatINR } from "@/lib/business";
import { useCart } from "./CartProvider";
import { ProductGrid } from "./ProductGrid";

export function ProductDetails({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const images = [product.image, ...product.gallery].filter((image, index, gallery) => gallery.indexOf(image) === index);
  const [activeImage, setActiveImage] = useState(images[0]);
  const { addItem } = useCart();
  const unavailable = product.stock === "out-of-stock" || product.stock === "coming-soon";
  const related = products.filter((item) => item.id !== product.id && item.category === product.category).slice(0, 4);

  return (
    <>
      <main className="product-page shell">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={14} /><Link href="/shop">Shop</Link><ChevronRight size={14} /><span>{product.name}</span></nav>
        <div className="product-detail-grid">
          <div className="product-gallery">
            <div className="product-main-image"><Image src={activeImage} width={960} height={960} alt={`${product.name}, ${product.actualProduct}`} priority /></div>
            {images.length > 1 && <div className="product-thumbnails" aria-label={`${product.name} product gallery`}>{images.map((image, index) => <button type="button" key={image} className={image === activeImage ? "active" : ""} onClick={() => setActiveImage(image)} aria-label={`View image ${index + 1} of ${images.length}`} aria-pressed={image === activeImage}><Image src={image} width={150} height={150} alt="" /></button>)}</div>}
            <p className="gallery-count">{images.length} catalogue views</p>
          </div>
          <div className="product-info">
            <span className="eyebrow">{categoryLabels[product.category]}</span><h1>{product.name}</h1><p className="actual-product">{product.actualProduct}</p>
            <div className="product-price"><span>{product.pricePrefix && <small>{product.pricePrefix} </small>}{formatINR(product.price)}</span>{(product.weight || product.size) && <small>{product.weight || product.size}</small>}</div>
            <div className={`stock-line ${product.stock}`}><span /><strong>{product.stock.replaceAll("-", " ")}</strong>{product.quantityAvailable && product.stock === "low-stock" ? ` · ${product.quantityAvailable} available` : ""}</div>
            <p className="lead-copy">{product.description}</p>
            {product.flavour.length > 0 && <div className="info-block"><span className="info-label">Flavour profile</span><div className="tag-list">{product.flavour.map((item) => <span key={item}>{item}</span>)}</div></div>}
            {product.ingredients.length > 0 && <div className="info-block"><span className="info-label">Inside the mix</span><p>{product.ingredients.join(" · ")}</p></div>}
            <div className="purchase-row"><div className="quantity-control large"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity"><Minus /></button><span>{quantity}</span><button onClick={() => setQuantity(quantity + 1)} aria-label="Increase quantity"><Plus /></button></div><button className="button purchase-button" disabled={unavailable} onClick={() => addItem(product, quantity)}>{unavailable ? "Unavailable" : "Add to cart"}</button><button className="button button-secondary buy-button" disabled={unavailable} onClick={() => { addItem(product, quantity); window.location.href = "/checkout"; }}>Buy now</button></div>
            <div className="trust-row"><span><Sparkles />Carefully cultivated</span><span><ShieldCheck />Pesticide-free growing</span><span><Truck />Delivery confirmed personally</span></div>
            <p className="delivery-note">{deliveryConfig.message}</p>
          </div>
        </div>

        <section className="product-deep-dive">
          <div><span className="eyebrow">Make it yours</span><h2>Freshness that fits real life.</h2><p>{product.benefitsCopy}</p></div>
          <div className="detail-cards">
            {product.usageIdeas.length > 0 && <article><h3>Try it with</h3><ul>{product.usageIdeas.map((item) => <li key={item}><Check size={16} />{item}</li>)}</ul></article>}
            <article><h3>Storage & care</h3><p>{product.care}</p></article>
            {product.whyCombined && <article><h3>Why this blend</h3><p>{product.whyCombined}</p></article>}
            {product.rackSpecifications && <article><h3>Grow station details</h3><p><strong>{product.rackSpecifications.trayCapacity}-tray capacity.</strong> {product.rackSpecifications.growLight}</p><ul>{product.rackSpecifications.whatsIncluded?.map((item) => <li key={item}><Check size={16} />{item}</li>)}</ul></article>}
          </div>
        </section>
        {product.rackSpecifications && <section className="spec-section"><div><span className="eyebrow">Specifications</span><h2>Purpose-built for regular growing.</h2><p>Exact dimensions, materials, tray measurements and electrical specifications remain hidden until SproutEssence® confirms them.</p></div><dl><div><dt>Tray capacity</dt><dd>{product.rackSpecifications.trayCapacity} trays on one level</dd></div><div><dt>Grow light</dt><dd>{product.rackSpecifications.growLight}</dd></div><div><dt>Assembly</dt><dd>{product.rackSpecifications.assembly}</dd></div><div><dt>Delivery</dt><dd>{product.rackSpecifications.delivery}</dd></div></dl></section>}
      </main>
      <section className="section tinted"><div className="shell"><div className="section-heading"><div><span className="eyebrow">You may also like</span><h2>Keep exploring.</h2></div><Link className="text-link" href="/shop">View all products →</Link></div><ProductGrid products={related} /></div></section>
      <div className="mobile-sticky-cart"><div><small>{product.name}</small><strong>{formatINR(product.price)}</strong></div><button className="button" disabled={unavailable} onClick={() => addItem(product, quantity)}>Add to cart</button></div>
    </>
  );
}
