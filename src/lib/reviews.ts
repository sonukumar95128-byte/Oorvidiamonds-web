import type { ProductReview, TestimonialStatus } from "@/lib/admin-store";
import { getPrisma } from "@/lib/prisma";

// One row per review, so a customer's review can't be overwritten by an admin's save.
const PREFIX = "review:";

const newestFirst = (rows: { value: unknown }[]) =>
  rows.map((r) => r.value as ProductReview).sort((a, b) => b.id.localeCompare(a.id));

export async function listReviews(): Promise<ProductReview[]> {
  return newestFirst(await getPrisma().siteConfig.findMany({ where: { key: { startsWith: PREFIX } } }));
}

export async function getApprovedReviews(productSlug: string): Promise<ProductReview[]> {
  try {
    const rows = await getPrisma().siteConfig.findMany({
      where: { key: { startsWith: PREFIX }, value: { path: ["productSlug"], equals: productSlug } },
    });
    return newestFirst(rows).filter((r) => r.status === "approved");
  } catch (err) {
    console.error("Reviews error:", err);
    return [];
  }
}

export async function addReview(review: Pick<ProductReview, "productSlug" | "name" | "rating" | "text">) {
  const id = `review-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const value: ProductReview = { ...review, id, status: "pending", createdAt: new Date().toISOString().slice(0, 10) };
  await getPrisma().siteConfig.create({ data: { key: PREFIX + id, value } });
}

export async function setReviewStatus(id: string, status: TestimonialStatus): Promise<boolean> {
  const db = getPrisma();
  const row = await db.siteConfig.findUnique({ where: { key: PREFIX + id } });
  if (!row) return false;
  await db.siteConfig.update({ where: { key: PREFIX + id }, data: { value: { ...(row.value as ProductReview), status } } });
  return true;
}

export async function deleteReview(id: string) {
  await getPrisma().siteConfig.deleteMany({ where: { key: PREFIX + id } });
}
