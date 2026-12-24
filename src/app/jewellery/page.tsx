import { CategoryListing } from "@/components/CategoryListing";
import { getCatalog } from "@/lib/catalog-server";
import { slugToCategory } from "@/lib/dummy-images";

export const metadata = {
  title: "All Diamond Jewellery | Oorvi Diamonds",
  description: "Shop rings, earrings, pendants, necklaces, bracelets and nose pins — certified diamonds set in hallmarked gold.",
};

export default async function JewelleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const selectedSlugs = category ? category.split(",").filter(Boolean) : [];
  const selectedCategories = selectedSlugs.map(slugToCategory).filter((c): c is NonNullable<typeof c> => !!c);

  const catalog = await getCatalog();
  const products = selectedCategories.length
    ? catalog.filter((p) => selectedCategories.includes(p.category))
    : catalog;

  const title =
    selectedCategories.length > 0 ? selectedCategories.join(" + ") : "The Full Collection";

  return (
    <CategoryListing
      title={title}
      pageId="shop"
      products={products}
      activeCategories={selectedSlugs}
    />
  );
}
