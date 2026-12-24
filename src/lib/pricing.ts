import { getSizeOptions, priceToNumber, type Category } from "@/lib/dummy-images";
import type { AdminCoupon, SiteSettings } from "@/lib/admin-store";

export type CartLineInput = {
  slug: string;
  quantity: number;
  purity?: string;
  color?: string;
  size?: string;
};

export type PricingConfig = {
  goldRate22: number;
  gstPercent: number;
  freeShippingThreshold: number;
  coupons: AdminCoupon[];
};

type PricedProduct = {
  slug: string;
  name: string;
  image: string;
  category: Category;
  stock: number;
  price: string;
  originalPrice?: string;
  attributes?: Record<string, string>;
};

const SHIPPING_FEE = 99;
export const MAX_LINE_QUANTITY = 20;

export function lineKey(line: Pick<CartLineInput, "slug" | "purity" | "color" | "size">): string {
  return [line.slug, line.purity ?? "", line.color ?? "", line.size ?? ""].join("|");
}

export function parseKarat(value?: string | null): number | null {
  const match = String(value ?? "").match(/(\d{1,2})\s*k/i);
  return match ? Number(match[1]) : null;
}

function parseWeightGrams(value?: string | null): number | null {
  const match = String(value ?? "").match(/([\d.]+)\s*g/i);
  const grams = match ? parseFloat(match[1]) : NaN;
  return Number.isFinite(grams) && grams > 0 ? grams : null;
}

export function karatLabel(karat: number): string {
  return `${karat}K`;
}

export function baseKaratOf(product: Pick<PricedProduct, "attributes">): number | null {
  return parseKarat(product.attributes?.["Gold Karat"]);
}

export function purityOptionsFor(baseKarat: number | null): number[] {
  const options = new Set([14, 18]);
  if (baseKarat) options.add(baseKarat);
  return [...options].sort((a, b) => a - b);
}

// Resolves the requested purity to one the product actually offers; anything
// else (missing, tampered) falls back to the karat the listed price is for.
function resolveKarat(product: Pick<PricedProduct, "attributes">, purity?: string): number | null {
  const base = baseKaratOf(product);
  const requested = parseKarat(purity);
  if (requested && purityOptionsFor(base).includes(requested)) return requested;
  return base;
}

// The listed price is for the product's own karat. Another karat shifts the
// price by the gold content difference (22K rate, GST included).
function purityDelta(product: Pick<PricedProduct, "attributes">, karat: number | null, cfg: Pick<PricingConfig, "goldRate22" | "gstPercent">): number {
  const base = baseKaratOf(product);
  const grams = parseWeightGrams(product.attributes?.["Gold Weight"]);
  if (!base || !karat || karat === base || !grams || !cfg.goldRate22) return 0;
  return Math.round((grams * cfg.goldRate22 * (karat - base)) / 22 * (1 + cfg.gstPercent / 100));
}

export function unitPrices(
  product: PricedProduct,
  purity: string | undefined,
  cfg: Pick<PricingConfig, "goldRate22" | "gstPercent">
): { price: number; originalPrice?: number } {
  const delta = purityDelta(product, resolveKarat(product, purity), cfg);
  const price = Math.max(0, priceToNumber(product.price) + delta);
  const original = product.originalPrice ? Math.max(0, priceToNumber(product.originalPrice) + delta) : undefined;
  return { price, originalPrice: original && original > price ? original : undefined };
}

export function variantLabel(product: Pick<PricedProduct, "category">, line: Pick<CartLineInput, "purity" | "color" | "size">): string {
  const sizeLabel = product.category === "Rings" ? "Ring size" : product.category === "Bracelets" ? "Bracelet size" : "Length";
  const parts: string[] = [];
  if (line.purity) parts.push(line.purity);
  if (line.color) parts.push(`${line.color} Gold`);
  if (line.size && getSizeOptions(product.category).length > 0) parts.push(`${sizeLabel} ${line.size}`);
  return parts.join(" · ");
}

export function couponSummary(coupon: Pick<AdminCoupon, "type" | "value" | "minOrderInPaise">): string {
  const off = coupon.type === "percent" ? `${coupon.value}% off` : `₹${(coupon.value / 100).toLocaleString("en-IN")} off`;
  const min = coupon.minOrderInPaise > 0 ? ` on orders above ₹${(coupon.minOrderInPaise / 100).toLocaleString("en-IN")}` : "";
  return `${off}${min}`;
}

export function couponDiscount(coupon: Pick<AdminCoupon, "type" | "value">, subtotal: number): number {
  const raw = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : Math.round(coupon.value / 100);
  return Math.max(0, Math.min(raw, subtotal));
}

function todayInIndia(now: Date): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function isCouponLive(coupon: AdminCoupon, now = new Date()): boolean {
  if (!coupon.active) return false;
  return !coupon.expiresAt || coupon.expiresAt >= todayInIndia(now);
}

export type CouponOffer = Pick<AdminCoupon, "code" | "type" | "value" | "minOrderInPaise">;
export type PurityPrice = { purity: string; price: number; originalPrice?: number };

export function publicOffers(coupons: AdminCoupon[], now = new Date()): CouponOffer[] {
  return coupons
    .filter((c) => c.showOnProduct !== false && isCouponLive(c, now))
    .map(({ code, type, value, minOrderInPaise }) => ({ code: code.trim().toUpperCase(), type, value, minOrderInPaise }));
}

export function purityPricesFor(
  product: PricedProduct,
  cfg: Pick<PricingConfig, "goldRate22" | "gstPercent">
): PurityPrice[] {
  return purityOptionsFor(baseKaratOf(product)).map((karat) => ({
    purity: karatLabel(karat),
    ...unitPrices(product, karatLabel(karat), cfg),
  }));
}

export type CouponResult = { ok: true; coupon: AdminCoupon; discount: number } | { ok: false; error: string };

export function applyCoupon(coupons: AdminCoupon[], codeInput: string, subtotal: number, now = new Date()): CouponResult {
  const code = codeInput.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a coupon code" };
  const coupon = coupons.find((c) => c.code.trim().toUpperCase() === code);
  if (!coupon || !coupon.active) return { ok: false, error: "Invalid coupon code" };
  if (!isCouponLive(coupon, now)) return { ok: false, error: "This coupon has expired" };
  if (subtotal * 100 < coupon.minOrderInPaise) {
    return { ok: false, error: `Add items worth ₹${(coupon.minOrderInPaise / 100).toLocaleString("en-IN")} or more to use this coupon` };
  }
  const discount = couponDiscount(coupon, subtotal);
  if (discount <= 0) return { ok: false, error: "This coupon doesn't apply to your order" };
  return { ok: true, coupon, discount };
}

export function codAvailable(settings: Partial<Pick<SiteSettings, "codEnabled" | "codMaxOrder">>, total: number, inIndia: boolean): boolean {
  return settings.codEnabled === true && inIndia && total > 0 && total <= (settings.codMaxOrder ?? 0);
}

export type QuoteLine = {
  key: string;
  slug: string;
  name: string;
  image: string;
  category: Category;
  purity?: string;
  color?: string;
  size?: string;
  variant: string;
  unitPrice: number;
  originalUnitPrice?: number;
  quantity: number;
  lineTotal: number;
};

export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon: { code: string; discount: number } | null;
  couponError?: string;
  stockIssue?: string; // set when the bag asks for more than is in stock
};

export function computeQuote(
  lines: CartLineInput[],
  findProduct: (slug: string) => PricedProduct | undefined,
  cfg: PricingConfig,
  couponCode?: string,
  now = new Date()
): Quote {
  const quoteLines: QuoteLine[] = [];
  const requested = new Map<PricedProduct, number>();
  for (const line of lines) {
    const product = findProduct(line.slug);
    if (!product) continue;
    const quantity = Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(Number(line.quantity) || 1)));
    requested.set(product, (requested.get(product) ?? 0) + quantity);
    const karat = resolveKarat(product, line.purity);
    const purity = line.purity && karat ? karatLabel(karat) : undefined;
    const { price, originalPrice } = unitPrices(product, purity, cfg);
    const clean = { purity, color: line.color || undefined, size: line.size || undefined };
    quoteLines.push({
      key: lineKey(line),
      slug: product.slug,
      name: product.name,
      image: product.image,
      category: product.category,
      ...clean,
      variant: variantLabel(product, clean),
      unitPrice: price,
      originalUnitPrice: originalPrice,
      quantity,
      lineTotal: price * quantity,
    });
  }

  const subtotal = quoteLines.reduce((sum, l) => sum + l.lineTotal, 0);
  let discount = 0;
  let coupon: Quote["coupon"] = null;
  let couponError: string | undefined;
  if (couponCode?.trim() && subtotal > 0) {
    const result = applyCoupon(cfg.coupons, couponCode, subtotal, now);
    if (result.ok) {
      discount = result.discount;
      coupon = { code: result.coupon.code.trim().toUpperCase(), discount };
    } else {
      couponError = result.error;
    }
  }
  const short = [...requested].find(([product, quantity]) => quantity > product.stock);
  const stockIssue = short && (short[0].stock > 0 ? `Only ${short[0].stock} left of ${short[0].name}` : `${short[0].name} is out of stock`);
  const shipping = subtotal > 0 && subtotal < cfg.freeShippingThreshold ? SHIPPING_FEE : 0;
  return { lines: quoteLines, subtotal, discount, shipping, total: subtotal - discount + shipping, coupon, couponError, stockIssue };
}
