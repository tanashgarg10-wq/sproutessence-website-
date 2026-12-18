"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { products } from "@/lib/catalog";
import { deliveryConfig, formatINR } from "@/lib/business";
import { useCart } from "./CartProvider";

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  if (!items.length) return <main className="shell cart-page empty-state page-empty"><span className="empty-icon"><ShoppingBag /></span><h1>Your cart is empty.</h1><p>Fresh microgreens, mix boxes and growing essentials are waiting in the shop.</p><Link href="/shop" className="button">Explore the harvest</Link></main>;
  return <main className="shell cart-page"><div className="cart-page-heading"><div><span className="eyebrow">Your selection</span><h1>Shopping cart</h1><p>{items.reduce((sum, line) => sum + line.quantity, 0)} fresh item{items.reduce((sum, line) => sum + line.quantity, 0) === 1 ? "" : "s"}</p></div><button className="text-button" onClick={clearCart}>Clear cart</button></div><div className="cart-layout"><div className="cart-lines">{items.map((line) => { const product = products.find((item) => item.id === line.productId); if (!product) return null; return <article className="cart-line" key={`${line.productId}-${line.variant ?? "default"}`}><Image src={product.image} width={150} height={150} alt={product.actualProduct} /><div className="cart-line-main"><div><span className="product-category">{product.actualProduct}</span><h2>{product.name}</h2><p>{line.variant || product.weight || product.size}</p></div><div className="cart-line-bottom"><div className="quantity-control"><button onClick={() => updateQuantity(line.productId, line.quantity - 1, line.variant)} aria-label={`Decrease ${product.name}`}><Minus /></button><span>{line.quantity}</span><button onClick={() => updateQuantity(line.productId, line.quantity + 1, line.variant)} aria-label={`Increase ${product.name}`}><Plus /></button></div><strong>{formatINR(product.price * line.quantity)}</strong><button className="remove-button" onClick={() => removeItem(line.productId, line.variant)} aria-label={`Remove ${product.name}`}><Trash2 /></button></div></div></article>; })}</div><aside className="cart-totals"><span className="eyebrow">Summary</span><h2>Order total</h2><dl><div><dt>Subtotal</dt><dd>{formatINR(subtotal)}</dd></div><div><dt>Delivery</dt><dd>To be confirmed</dd></div><div className="grand-total"><dt>Current total</dt><dd>{formatINR(subtotal)}</dd></div></dl><p>{deliveryConfig.message}</p><Link className="button button-wide" href="/checkout">Continue to checkout</Link><Link className="text-link centered" href="/shop">Continue shopping</Link></aside></div></main>;
}
