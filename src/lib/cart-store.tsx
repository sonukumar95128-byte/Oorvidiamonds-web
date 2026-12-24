"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useToast } from "@/lib/toast-store";
import { lineKey, MAX_LINE_QUANTITY, type CartLineInput } from "@/lib/pricing";

export type CartLine = CartLineInput;
export type CartVariant = Pick<CartLineInput, "purity" | "color" | "size">;

type CartContextValue = {
  items: CartLine[];
  hydrated: boolean;
  addItem: (slug: string, variant?: CartVariant) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, delta: number) => void;
  clearCart: () => void;
  itemCount: number;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "lakshiraah-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [items, setItems] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignore malformed storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = (slug: string, variant: CartVariant = {}) => {
    const key = lineKey({ slug, ...variant });
    setItems((prev) => {
      if (prev.some((i) => lineKey(i) === key)) {
        return prev.map((i) => (lineKey(i) === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { slug, quantity: 1, ...variant }];
    });
    showToast("Added to Cart");
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((i) => lineKey(i) !== key));
  };

  const updateQuantity = (key: string, delta: number) => {
    setItems((prev) =>
      prev.map((i) => (lineKey(i) === key ? { ...i, quantity: Math.min(MAX_LINE_QUANTITY, Math.max(1, i.quantity + delta)) } : i))
    );
  };

  const clearCart = () => setItems([]);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, hydrated, addItem, removeItem, updateQuantity, clearCart, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
