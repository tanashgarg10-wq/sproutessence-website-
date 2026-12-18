"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { products } from "@/lib/catalog";
import { deliveryConfig, formatINR } from "@/lib/business";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const { items, subtotal, isOpen, closeCart, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeCart(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [isOpen, closeCart]);

  return (
    <div className={`drawer-layer ${isOpen ? "open" : ""}`} aria-hidden={!isOpen}>
      <button className="drawer-backdrop" onClick={closeCart} aria-label="Close cart" />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Your shopping cart">
        <div className="drawer-header"><div><span className="eyebrow">Your selection</span><h2>Shopping cart</h2></div><button className="icon-button" onClick={closeCart} aria-label="Close cart"><X /></button></div>
        {items.length === 0 ? (
          <div className="empty-state"><span className="empty-icon"><ShoppingBag /></span><h3>Your cart is ready for something fresh.</h3><p>Explore freshly harvested microgreens, curated mixes and grow-at-home essentials.</p><Link className="button" href="/shop" onClick={closeCart}>Browse the shop</Link></div>
        ) : (
          <>
            <div className="drawer-items">
              {items.map((line) => {
                const product = products.find((item) => item.id === line.productId);
                if (!product) return null;
                return <article className="drawer-item" key={`${line.productId}-${line.variant ?? "default"}`}>
                  <Image src={product.image} width={92} height={92} alt={product.actualProduct} />
                  <div className="drawer-item-copy"><strong>{product.name}</strong><span>{product.actualProduct}</span>{line.variant && <small>{line.variant}</small>}
                    <div className="line-controls"><div className="quantity-control"><button onClick={() => updateQuantity(line.productId, line.quantity - 1, line.variant)} aria-label={`Decrease ${product.name}`}><Minus size={15} /></button><span>{line.quantity}</span><button onClick={() => updateQuantity(line.productId, line.quantity + 1, line.variant)} aria-label={`Increase ${product.name}`}><Plus size={15} /></button></div><strong>{formatINR(product.price * line.quantity)}</strong><button className="remove-button" onClick={() => removeItem(line.productId, line.variant)} aria-label={`Remove ${product.name}`}><Trash2 size={16} /></button></div>
                  </div>
                </article>;
              })}
            </div>
            <div className="drawer-summary"><div><span>Subtotal</span><strong>{formatINR(subtotal)}</strong></div><p>{deliveryConfig.message}</p><div className="drawer-actions"><Link className="button button-secondary" href="/cart" onClick={closeCart}>View cart</Link><Link className="button" href="/checkout" onClick={closeCart}>Checkout</Link></div></div>
          </>
        )}
      </aside>
    </div>
  );
}
