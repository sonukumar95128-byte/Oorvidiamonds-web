"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { categoryToSlug, formatRupee } from "@/lib/dummy-images";
import { useAdmin } from "@/lib/admin-store";
import { useCart, type CartLine } from "@/lib/cart-store";
import { getStoredCoupon, setStoredCoupon } from "@/lib/coupon-storage";
import { lineKey, variantLabel } from "@/lib/pricing";
import { useQuote } from "@/lib/use-quote";

const SAVED_FOR_LATER_KEY = "lakshiraah-saved-for-later";

const money = (amount?: number) => (amount === undefined ? "…" : formatRupee(amount));

export default function CartPage() {
  const { getProduct } = useAdmin();
  const { items: cart, hydrated: cartReady, addItem, removeItem, updateQuantity } = useCart();
  const [savedForLater, setSavedForLater] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const { quote, error: quoteError } = useQuote(cart, couponCode, hydrated && cartReady);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_FOR_LATER_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as (string | CartLine)[];
        setSavedForLater(saved.map((s) => (typeof s === "string" ? { slug: s, quantity: 1 } : s)));
      }
    } catch {
      // ignore malformed storage
    }
    setCouponCode(getStoredCoupon());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(SAVED_FOR_LATER_KEY, JSON.stringify(savedForLater));
  }, [savedForLater, hydrated]);

  const items = cart
    .map((line) => {
      const product = getProduct(line.slug);
      return product ? { ...line, key: lineKey(line), product } : null;
    })
    .filter((i): i is NonNullable<typeof i> => !!i);

  // Only a code the server accepted carries over to checkout.
  const acceptedCode = quote?.coupon?.code ?? null;
  const rejected = !!quote?.couponError;
  useEffect(() => {
    if (acceptedCode) setStoredCoupon(acceptedCode);
    else if (rejected) setStoredCoupon(null);
  }, [acceptedCode, rejected]);

  const saveForLater = (line: CartLine) => {
    const { slug, purity, color, size } = line;
    setSavedForLater((prev) => [...prev, { slug, quantity: 1, purity, color, size }]);
    removeItem(lineKey(line));
  };

  const moveBackToCart = (index: number) => {
    const { slug, purity, color, size } = savedForLater[index];
    setSavedForLater((prev) => prev.filter((_, i) => i !== index));
    addItem(slug, { purity, color, size });
  };

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (code) setCouponCode(code);
  };

  const removeCoupon = () => {
    setCouponCode(null);
    setCouponInput("");
    setStoredCoupon(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      <div className="flex items-baseline justify-between mb-6">
        <h1 className="font-heading text-3xl text-brand">Your Bag</h1>
        <span className="text-sm text-ink/50">({items.length} items)</span>
      </div>

      {items.length === 0 && savedForLater.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-ink/60 mb-4">Your bag is empty.</p>
          <Link href="/jewellery" className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-gold-light hover:bg-brand-secondary transition-colors">
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Items */}
          <div className="lg:col-span-2 space-y-5">
            {items.length === 0 && (
              <div className="text-center py-10">
                <p className="text-ink/60 mb-4">Your bag is empty.</p>
                <Link href="/jewellery" className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-gold-light hover:bg-brand-secondary transition-colors">
                  Continue shopping
                </Link>
              </div>
            )}
            {items.map((item) => (
              <div key={item.key} className="flex gap-4 border-b border-beige pb-5">
                <Link
                  href={`/jewellery/${categoryToSlug(item.product.category)}/${item.product.slug}`}
                  className="relative h-24 w-24 shrink-0 rounded-lg overflow-hidden bg-beige border border-beige"
                >
                  <Image src={item.product.image} alt={item.product.name} fill sizes="96px" className="object-cover" />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    href={`/jewellery/${categoryToSlug(item.product.category)}/${item.product.slug}`}
                    className="text-sm text-ink hover:text-gold line-clamp-1"
                  >
                    {item.product.name}
                  </Link>
                  {variantLabel(item.product, item) && (
                    <p className="mt-0.5 text-xs text-ink/50">{variantLabel(item.product, item)}</p>
                  )}

                  <div className="mt-2 inline-flex items-center rounded-full border border-beige">
                    <button
                      onClick={() => updateQuantity(item.key, -1)}
                      className="px-3 py-1 text-ink/70 hover:text-gold"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.key, 1)}
                      className="px-3 py-1 text-ink/70 hover:text-gold"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-xs">
                    <button onClick={() => saveForLater(item)} className="text-ink/50 hover:text-gold">
                      Save for later
                    </button>
                    <span className="text-ink/30">·</span>
                    <button onClick={() => removeItem(item.key)} className="text-ink/50 hover:text-gold">
                      Remove
                    </button>
                  </div>
                </div>

                <p className="text-sm font-medium text-brand shrink-0">
                  {money(quote?.lines.find((l) => l.key === item.key)?.lineTotal)}
                </p>
              </div>
            ))}

            {items.length > 0 && (
              <>
                {/* Coupon */}
                <form onSubmit={applyCoupon} className="flex items-center gap-2 rounded-full border border-dashed border-beige pl-4 pr-1.5 py-1.5">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    aria-label="Coupon code"
                    className="flex-1 bg-transparent text-sm placeholder:text-ink/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-gold px-4 py-1.5 text-xs font-medium text-brand hover:bg-gold-light transition-colors"
                  >
                    Apply
                  </button>
                </form>
                {quote?.couponError && <p role="alert" className="text-xs text-red-500">{quote.couponError}</p>}
                {quote?.coupon && (
                  <p className="text-xs text-gold">
                    Coupon {quote.coupon.code} applied — you saved {formatRupee(quote.discount)}
                    <button onClick={removeCoupon} className="ml-2 text-ink/50 underline hover:text-brand">Remove</button>
                  </p>
                )}
                {quoteError && <p role="alert" className="text-xs text-red-500">Couldn&apos;t update your total. Please refresh the page.</p>}
              </>
            )}

            {savedForLater.length > 0 && (
              <div className="pt-4">
                <h2 className="text-sm font-medium text-brand mb-3">Saved for later</h2>
                <div className="space-y-3">
                  {savedForLater.map((line, index) => {
                    const product = getProduct(line.slug);
                    if (!product) return null;
                    return (
                      <div key={index} className="flex items-center gap-4 border-b border-beige pb-3">
                        <div className="relative h-16 w-16 shrink-0 rounded-lg overflow-hidden bg-beige border border-beige">
                          <Image src={product.image} alt={product.name} fill sizes="64px" className="object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-ink line-clamp-1">{product.name}</p>
                          <p className="text-xs text-ink/50">{variantLabel(product, line)}</p>
                        </div>
                        <button
                          onClick={() => moveBackToCart(index)}
                          className="text-xs text-gold hover:text-brand underline"
                        >
                          Move to bag
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Order summary */}
          {items.length > 0 && (
            <div className="rounded-xl border border-beige p-5 h-fit sticky top-24">
              <h2 className="font-heading text-xl text-brand mb-4">Order Summary</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink/60">Subtotal</dt>
                  <dd className="text-ink/80">{money(quote?.subtotal)}</dd>
                </div>
                {quote?.coupon && (
                  <div className="flex justify-between text-gold">
                    <dt>Discount ({quote.coupon.code})</dt>
                    <dd>− {formatRupee(quote.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink/60">Shipping</dt>
                  <dd className="text-ink/80">{quote?.shipping === 0 ? "Free" : money(quote?.shipping)}</dd>
                </div>
              </dl>
              <div className="border-t border-beige mt-3 pt-3 flex justify-between">
                <span className="font-medium text-brand">Total</span>
                <span className="font-semibold text-brand text-lg">{money(quote?.total)}</span>
              </div>

              {quote?.stockIssue ? (
                <p role="alert" className="mt-5 text-sm text-red-700">{quote.stockIssue}. Please update your bag to continue.</p>
              ) : (
                <Link
                  href="/checkout"
                  className="mt-5 block text-center rounded-full bg-brand px-6 py-3 text-sm font-medium text-gold-light hover:bg-brand-secondary transition-colors"
                >
                  Proceed to checkout
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
