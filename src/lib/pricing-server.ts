import { getPrisma } from "@/lib/prisma";
import { loadCatalog } from "@/lib/catalog-server";
import { fetchLiveGoldRate22 } from "@/lib/gold-rate";
import { computeQuote, type CartLineInput, type PricingConfig, type Quote } from "@/lib/pricing";
import type { AdminCoupon, SiteSettings } from "@/lib/admin-store";

// Reads what the admin panel saved. Without a DB, purity pricing falls back to
// the listed price and no coupon is accepted.
export async function getPricingConfig(): Promise<PricingConfig> {
  let settings: Partial<SiteSettings> = {};
  let coupons: AdminCoupon[] = [];
  try {
    const rows = await getPrisma().siteConfig.findMany({ where: { key: { in: ["settings", "coupons"] } } });
    for (const row of rows) {
      if (row.key === "settings" && row.value) settings = row.value as Partial<SiteSettings>;
      if (row.key === "coupons" && Array.isArray(row.value)) coupons = row.value as unknown as AdminCoupon[];
    }
  } catch (err) {
    console.error("Pricing config error:", err);
  }

  const savedRate = Number(settings.goldRatePerGram) || 0;
  const liveRate = settings.goldRateMode === "auto" ? await fetchLiveGoldRate22() : null;

  return {
    goldRate22: liveRate ?? savedRate,
    gstPercent: Number(settings.gstPercent) || 0,
    freeShippingThreshold: Number(settings.freeShippingThresholdInPaise) ? Number(settings.freeShippingThresholdInPaise) / 100 : 999,
    coupons,
  };
}

export async function quoteCart(lines: CartLineInput[], couponCode?: string): Promise<Quote> {
  const [catalog, config] = await Promise.all([loadCatalog(), getPricingConfig()]);
  return computeQuote(lines, (slug) => catalog.find((p) => p.slug === slug), config, couponCode);
}

export function parseCartLines(input: unknown): CartLineInput[] {
  if (!Array.isArray(input)) return [];
  const text = (v: unknown) => (typeof v === "string" && v.length <= 40 ? v : undefined);
  return input.slice(0, 100).flatMap((raw) => {
    const line = (raw ?? {}) as Record<string, unknown>;
    if (typeof line.slug !== "string") return [];
    return [{
      slug: line.slug,
      quantity: Number(line.quantity) || 1,
      purity: text(line.purity),
      color: text(line.color),
      size: text(line.size),
    }];
  });
}
