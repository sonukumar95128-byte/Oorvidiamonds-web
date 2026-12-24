"use client";

import { ProductCard } from "@/components/ProductCard";
import { categoryToSlug, dummyProducts } from "@/lib/dummy-images";

type CuratedProductGridProps = {
  slugs: string[];
  badge?: "Bestseller" | "-20%" | "New";
};

export function CuratedProductGrid({ slugs, badge }: CuratedProductGridProps) {
  const items = slugs
    .map((slug) => dummyProducts.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-[26px] animate-stagger">
      {items.map((p) => (
        <ProductCard
          key={p.slug}
          slug={p.slug}
          image={p.image}
          hoverImage={p.gallery && p.gallery.length > 1 ? p.gallery[p.gallery.length - 1] : undefined}
          name={p.name}
          price={p.price}
          badge={badge}
          href={`/jewellery/${categoryToSlug(p.category)}/${p.slug}`}
        />
      ))}
    </div>
  );
}
