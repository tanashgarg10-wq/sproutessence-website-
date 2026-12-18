"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { products, type Product } from "@/lib/catalog";

export type CartLine = { productId: string; quantity: number; variant?: string };
type CartContextValue = {
  items: CartLine[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  addItem: (product: Product, quantity?: number, variant?: string) => void;
  updateQuantity: (productId: string, quantity: number, variant?: string) => void;
  removeItem: (productId: string, variant?: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = "sprout-essence-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CART_KEY);
      if (stored) setItems(JSON.parse(stored));
    } catch {
      setItems([]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items, ready]);

  const addItem = useCallback((product: Product, quantity = 1, variant?: string) => {
    if (product.stock === "out-of-stock" || product.stock === "coming-soon") return;
    const safeQuantity = Math.max(1, Math.floor(quantity));
    setItems((current) => {
      const index = current.findIndex((line) => line.productId === product.id && line.variant === variant);
      const max = product.quantityAvailable ?? 99;
      if (index < 0) return [...current, { productId: product.id, quantity: Math.min(safeQuantity, max), variant }];
      return current.map((line, lineIndex) => lineIndex === index ? { ...line, quantity: Math.min(line.quantity + safeQuantity, max) } : line);
    });
    setIsOpen(true);
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number, variant?: string) => {
    if (quantity <= 0) {
      setItems((current) => current.filter((line) => !(line.productId === productId && line.variant === variant)));
      return;
    }
    const product = products.find((item) => item.id === productId);
    const max = product?.quantityAvailable ?? 99;
    setItems((current) => current.map((line) => line.productId === productId && line.variant === variant ? { ...line, quantity: Math.min(Math.floor(quantity), max) } : line));
  }, []);

  const removeItem = useCallback((productId: string, variant?: string) => {
    setItems((current) => current.filter((line) => !(line.productId === productId && line.variant === variant)));
  }, []);

  const value = useMemo(() => ({
    items,
    count: items.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: items.reduce((sum, line) => sum + (products.find((item) => item.id === line.productId)?.price ?? 0) * line.quantity, 0),
    isOpen,
    addItem,
    updateQuantity,
    removeItem,
    clearCart: () => setItems([]),
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
  }), [items, isOpen, addItem, updateQuantity, removeItem]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}

export function saveOrderLocally(order: unknown) {
  const key = "sprout-essence-orders-v1";
  try {
    const current = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    window.localStorage.setItem(key, JSON.stringify([order, ...current].slice(0, 25)));
  } catch {
    window.localStorage.setItem(key, JSON.stringify([order]));
  }
}
