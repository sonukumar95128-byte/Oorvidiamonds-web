import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryListing } from "@/components/CategoryListing";
import type { AdminCollection } from "@/lib/admin-store";
import { getCatalog } from "@/lib/catalog-server";
import { getPrisma } from "@/lib/prisma";

export const revalidate = 3600; // and whenever the admin saves a change

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

async function getCollection(slug: string): Promise<AdminCollection | undefined> {
  const row = await getPrisma().siteConfig.findUnique({ where: { key: "collections" } });
  return ((row?.value ?? []) as unknown as AdminCollection[]).find((c) => c.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "Collection not found — Oorvi Diamonds" };
  return {
    title: `${collection.title} Collection — Oorvi Diamonds`,
    description: `Shop the ${collection.title} collection of certified diamond jewellery at Oorvi Diamonds.`,
    alternates: { canonical: `/collections/${slug}` },
  };
}

export default async function CollectionDetailPage({ params }: Props) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const products = (await getCatalog()).filter((p) => collection.productSlugs.includes(p.slug));

  return <CategoryListing title={collection.title} pageId={`collection-${slug}`} products={products} />;
}
