"use client";

import { useEffect, useState } from "react";
import type { CartLineInput, Quote } from "@/lib/pricing";

// Prices always come from the server so what the shopper sees is what the order is charged.
export function useQuote(items: CartLineInput[], couponCode: string | null, enabled = true) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState(false);
  const request = JSON.stringify({ items, couponCode: couponCode ?? undefined });
  const active = enabled && items.length > 0;

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    fetch("/api/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: request,
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("quote failed"))))
      .then((data: Quote) => {
        setQuote(data);
        setError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [request, active]);

  return { quote: active ? quote : null, error };
}
