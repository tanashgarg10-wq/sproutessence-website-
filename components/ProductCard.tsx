"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { categoryLabels, productPath, type Product } from "@/lib/catalog";
import { formatINR } from "@/lib/business";
import { useCart } from "./CartProvider";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const unavailable = product.stock === "out-of-stock" || product.stock === "coming-soon";
  return (
    <article className="product-card">
      <Link className="product-image-wrap" href={productPath(product)}>
        <Image src={product.image} width={640} height={640} alt={`${product.name} — ${product.actualProduct}`} loading="lazy" />
        <span className={`stock-pill ${product.stock}`}>{product.stock.replaceAll("-", " ")}</span>
      </Link>
      <div className="product-card-content"><span className="product-category">{categoryLabels[product.category]}</span><div className="product-title-row"><div><h3><Link href={productPath(product)}>{product.name}</Link></h3><p>{product.actualProduct}</p></div><Link className="round-link" href={productPath(product)} aria-label={`View ${product.name}`}><ArrowUpRight size={17} /></Link></div><p className="product-description">{product.shortDescription}</p><div className="product-card-bottom"><div><span className="price">{product.pricePrefix && <small>{product.pricePrefix} </small>}{formatINR(product.price)}</span>{(product.weight || product.size) && <small>{product.weight || product.size}</small>}</div><button className="add-round" disabled={unavailable} onClick={() => addItem(product)} aria-label={`Add ${product.name} to cart`}><Plus size={19} /></button></div></div>
    </article>
  );
}
