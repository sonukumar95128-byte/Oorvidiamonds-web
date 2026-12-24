import { dummyProducts, type DummyProduct } from "@/lib/dummy-images";

// The catalog in code is the base. What the admin panel changes is stored in the DB as
// a set of differences, so products added to the code later still show up.
export type ProductEdits = {
  edited: Record<string, Changes>; // slug -> changed fields; null = cleared
  added: DummyProduct[];
  deleted: string[];
};

type Changes = Record<string, unknown>;

function changedFields(before: DummyProduct, after: DummyProduct): Changes {
  const changes: Changes = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof DummyProduct>) {
    if (JSON.stringify(after[key]) !== JSON.stringify(before[key])) changes[key] = after[key] ?? null;
  }
  return changes;
}

function withChanges(product: DummyProduct, changes: Changes): DummyProduct {
  return { ...product, ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v ?? undefined])) } as DummyProduct;
}

export function applyProductEdits(edits?: Partial<ProductEdits> | null): DummyProduct[] {
  if (!edits) return dummyProducts;
  const edited = edits.edited ?? {};
  const added = edits.added ?? [];
  const hidden = new Set([...(edits.deleted ?? []), ...added.map((p) => p.slug)]);
  const base = dummyProducts
    .filter((p) => !hidden.has(p.slug))
    .map((p) => (edited[p.slug] ? withChanges(p, edited[p.slug]) : p));
  return [...added, ...base];
}

export function diffProducts(products: DummyProduct[]): ProductEdits {
  const baseBySlug = new Map(dummyProducts.map((p) => [p.slug, p]));
  const edits: ProductEdits = { edited: {}, added: [], deleted: [] };
  const seen = new Set<string>();
  for (const product of products) {
    const base = baseBySlug.get(product.slug);
    if (!base) {
      edits.added.push(product);
      continue;
    }
    seen.add(product.slug);
    if (product === base) continue;
    const changes = changedFields(base, product);
    if (Object.keys(changes).length > 0) edits.edited[product.slug] = changes;
  }
  edits.deleted = dummyProducts.filter((p) => !seen.has(p.slug)).map((p) => p.slug);
  return edits;
}

/** One save from the admin panel: only the fields and products that changed. */
export type ProductPatch = {
  set?: Record<string, Changes>; // slug -> changed fields; null = cleared
  add?: DummyProduct[];
  remove?: string[];
};

export function productPatch(from: DummyProduct[], to: DummyProduct[]): ProductPatch {
  const before = new Map(from.map((p) => [p.slug, p]));
  const kept = new Set(to.map((p) => p.slug));
  const set: Record<string, Changes> = {};
  const add: DummyProduct[] = [];
  for (const product of to) {
    const old = before.get(product.slug);
    if (!old) add.push(product);
    else if (old !== product) {
      const changes = changedFields(old, product);
      if (Object.keys(changes).length > 0) set[product.slug] = changes;
    }
  }
  return { set, add, remove: from.filter((p) => !kept.has(p.slug)).map((p) => p.slug) };
}

export function applyProductPatch(products: DummyProduct[], { set = {}, add = [], remove = [] }: ProductPatch): DummyProduct[] {
  const gone = new Set([...remove, ...add.map((p) => p.slug)]);
  return [
    ...add,
    ...products.filter((p) => !gone.has(p.slug)).map((p) => (set[p.slug] ? withChanges(p, set[p.slug]) : p)),
  ];
}

/** Reads "4999", "₹4,999" or "Rs. 4,999.50" as whole rupees; null when there is no price in it. */
export function parseRupees(input: string): number | null {
  const match = input.match(/\d[\d,]*(\.\d+)?/);
  const amount = match ? Math.round(Number(match[0].replace(/,/g, ""))) : 0;
  return amount > 0 ? amount : null;
}

// Must match images.remotePatterns and the img-src policy in next.config.ts; a photo
// from any other site would not load, and would break the product page.
export function isAllowedImageUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return (
      protocol === "https:" &&
      (hostname === "res.cloudinary.com" || hostname === "images.unsplash.com" || hostname.endsWith(".public.blob.vercel-storage.com"))
    );
  } catch {
    return false;
  }
}
