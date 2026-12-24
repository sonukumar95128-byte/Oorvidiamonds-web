"use client";

import { useState } from "react";
import type { ProductReview } from "@/lib/admin-store";

type ProductTabsProps = {
  productSlug: string;
  description: string;
  attributes?: Record<string, string>;
  reviews: ProductReview[]; // approved ones only
};

const tabs = ["Description", "Specifications", "Reviews"] as const;

const fallbackSpecs: [string, string][] = [
  ["Material", "Gold-plated brass / 14k gold"],
  ["Plating", "Tarnish-resistant"],
  ["Closure", "Secure clasp"],
  ["Care", "Avoid water & perfume contact"],
];

export function ProductTabs({ productSlug, description, attributes, reviews }: ProductTabsProps) {
  const [active, setActive] = useState<(typeof tabs)[number]>("Description");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productSlug, name, rating: reviewRating, text }),
      });
      if (!res.ok) {
        setError((await res.json()).error);
        return;
      }
    } catch {
      setError("Couldn't send your review. Check your connection and try again.");
      return;
    } finally {
      setSending(false);
    }
    setName("");
    setText("");
    setReviewRating(5);
    setShowForm(false);
    setSubmitted(true);
  };

  return (
    <div>
      <div className="flex gap-6 border-b border-beige">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setActive(t)}
            className={
              "pb-3 text-xs tracking-[1.5px] uppercase border-b-2 -mb-px transition-colors " +
              (active === t ? "border-brand text-brand" : "border-transparent text-ink/50 hover:text-brand")
            }
          >
            {t}
          </button>
        ))}
      </div>

      <div className="pt-5 text-sm text-ink/70 leading-relaxed">
        {active === "Description" && <p>{description}</p>}

        {active === "Specifications" && (
          <table className="w-full text-left">
            <tbody>
              {(attributes && Object.keys(attributes).length > 0
                ? Object.entries(attributes)
                : fallbackSpecs
              ).map(([k, v]) => (
                <tr key={k} className="border-b border-beige last:border-0">
                  <td className="py-2 pr-4 font-medium text-brand">{k}</td>
                  <td className="py-2">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {active === "Reviews" && (
          <div>
            <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
              <p>Customer reviews</p>
              <button
                onClick={() => setShowForm((s) => !s)}
                className="rounded-full border border-gold px-4 py-1.5 text-xs text-brand hover:bg-gold-light/20 transition-colors"
              >
                {showForm ? "Cancel" : "Write a review"}
              </button>
            </div>

            {submitted && (
              <p className="mb-4 rounded-lg bg-gold-light/20 px-3 py-2 text-xs text-brand">
                Thanks! Your review has been submitted and will appear once approved.
              </p>
            )}

            {showForm && (
              <form onSubmit={handleSubmit} className="mb-6 rounded-lg border border-beige p-4 space-y-3 max-w-md">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  maxLength={60}
                  required
                  className="w-full rounded-lg border border-beige px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gold"
                />
                <div className="flex items-center gap-2">
                  <label className="text-xs text-ink/60">Rating</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="rounded-lg border border-beige px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gold"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Share your experience with this product..."
                  rows={3}
                  maxLength={1000}
                  required
                  className="w-full rounded-lg border border-beige px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gold"
                />
                {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-full bg-brand px-5 py-2 text-sm font-medium text-gold-light hover:bg-brand-secondary disabled:opacity-60 transition-colors"
                >
                  {sending ? "Sending…" : "Submit review"}
                </button>
              </form>
            )}

            {reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="border-b border-beige pb-4 last:border-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-gold text-xs">
                        {"★".repeat(r.rating)}
                        {"☆".repeat(5 - r.rating)}
                      </span>
                      <span className="text-sm font-medium text-brand">{r.name}</span>
                      <span className="text-xs text-ink/40">{r.createdAt}</span>
                    </div>
                    <p className="text-sm text-ink/70">{r.text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p>No reviews yet for this product — be the first to write one.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
