import { revalidateTag, unstable_cache } from "next/cache";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { applyProductEdits, diffProducts, type ProductEdits } from "@/lib/catalog";
import type { DummyProduct } from "@/lib/dummy-images";
import { getPrisma } from "@/lib/prisma";

export type Db = PrismaClient | Prisma.TransactionClient;

const PRODUCT_EDITS_KEY = "productEdits";
const PRODUCT_EDITS_TAG = "product-edits";

async function readProductEdits(db: Db = getPrisma()): Promise<ProductEdits | null> {
  const row = await db.siteConfig.findUnique({ where: { key: PRODUCT_EDITS_KEY } });
  return (row?.value as ProductEdits | undefined) ?? null;
}

const readCachedProductEdits = unstable_cache(() => readProductEdits(), [PRODUCT_EDITS_KEY], {
  tags: [PRODUCT_EDITS_TAG],
  revalidate: 3600,
});

/** Call after product edits or stock were saved, so pages show them straight away. */
export function refreshCatalogPages() {
  revalidateTag(PRODUCT_EDITS_TAG, { expire: 0 });
}

export async function getProductEdits(): Promise<ProductEdits | null> {
  try {
    return await readCachedProductEdits();
  } catch (err) {
    console.error("Product edits error:", err);
    return null;
  }
}

/** For showing products. Falls back to the catalog in code if the DB is unreachable. */
export async function getCatalog(): Promise<DummyProduct[]> {
  return applyProductEdits(await getProductEdits());
}

/** For charging money: always current, and throws rather than use an outdated price. */
export async function loadCatalog(db?: Db): Promise<DummyProduct[]> {
  return applyProductEdits(await readProductEdits(db));
}

/** Makes order and catalog changes wait for each other until the transaction ends. */
export async function lockStore(db: Db) {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(7341001)`;
}

/** Changes the saved catalog. Call inside a transaction that holds lockStore. */
export async function updateCatalog(db: Db, change: (products: DummyProduct[]) => DummyProduct[]) {
  const value = diffProducts(change(await loadCatalog(db))) as never;
  await db.siteConfig.upsert({
    where: { key: PRODUCT_EDITS_KEY },
    update: { value },
    create: { key: PRODUCT_EDITS_KEY, value },
  });
}
