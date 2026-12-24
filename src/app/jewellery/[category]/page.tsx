import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryListing } from "@/components/CategoryListing";
import {
  categories,
  categoryToSlug,
  slugToCategory,
} from "@/lib/dummy-images";

import { getCatalog } from "@/lib/catalog-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: slug } = await params;
  const category = slugToCategory(slug);
  if (!category) return { title: "Not found — Oorvi Diamonds" };

  const title = `${category} | Oorvi Diamonds`;
  const description = `Shop fine ${category.toLowerCase()} — certified diamonds set in hallmarked gold, handcrafted by Oorvi Diamonds.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category: slug } = await params;
  const category = slugToCategory(slug);

  if (!category) notFound();

  const products = (await getCatalog()).filter((p) => p.category === category);

  return (
    <CategoryListing
      title={category}
      pageId={slug}
      products={products}
      activeCategories={[slug]}
    />
  );
}
