import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductPagePromo } from "@/components/ProductPagePromo";
import { ProductPurchasePanel } from "@/components/ProductPurchasePanel";
import { ProductShareButton } from "@/components/ProductShareButton";
import { ProductTabs } from "@/components/ProductTabs";
import { ProductTags } from "@/components/ProductTags";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { TrackRecentlyViewed } from "@/components/TrackRecentlyViewed";
import {
  categoryToSlug,
  getCategoryTags,
  priceToNumber,
  slugToCategory,
  styleTags,
} from "@/lib/dummy-images";
import { baseKaratOf, karatLabel, publicOffers, purityPricesFor } from "@/lib/pricing";
import { getPricingConfig } from "@/lib/pricing-server";
import { siteUrl } from "@/lib/site-url";
import { getCatalog } from "@/lib/catalog-server";
import { getApprovedReviews } from "@/lib/reviews";

export const revalidate = 3600; // and whenever the admin saves a change

// Built on the first visit and then kept, instead of all of them during deployment.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; product: string }>;
}): Promise<Metadata> {
  const { category: categorySlug, product: productSlug } = await params;
  const product = (await getCatalog()).find((p) => p.slug === productSlug);

  if (!product) return { title: "Product not found — Oorvi Diamonds" };

  const title = `${[product.name, product.sku].filter(Boolean).join(" ")} | Oorvi Diamonds`;
  const description = product.description.slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical: `/jewellery/${categorySlug}/${productSlug}` },
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: product.image }],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ category: string; product: string }>;
}) {
  const { category: categorySlug, product: productSlug } = await params;

  const category = slugToCategory(categorySlug);
  const catalog = await getCatalog();
  const product = catalog.find((p) => p.slug === productSlug);

  if (!category || !product || product.category !== category) notFound();

  const gallery = product.gallery.length > 0 ? product.gallery : [product.image];

  const related = catalog.filter((p) => p.category === category && p.slug !== product.slug).slice(0, 4);

  const [pricing, reviews] = await Promise.all([getPricingConfig(), getApprovedReviews(product.slug)]);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: gallery,
    description: product.description,
    sku: product.sku,
    brand: { "@type": "Brand", name: "Oorvi Diamonds" },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/jewellery/${categorySlug}/${productSlug}`,
      priceCurrency: "INR",
      price: priceToNumber(product.price),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 pt-6 pb-16">
        <nav className="flex items-center gap-2.5 text-[13.5px] text-ink/50 mb-6">
          <Link href="/" className="hover:text-brand transition-colors">Home</Link>
          <span>/</span>
          <Link href={`/jewellery/${categorySlug}`} className="hover:text-brand transition-colors">{category}</Link>
          <span>/</span>
          <span className="text-brand">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-[60px] items-start">
          <ProductGallery images={gallery} alt={product.name} />

          <div>
            <div className="flex items-start justify-between gap-3 mb-1">
              <p className="text-xs tracking-[4px] uppercase text-gold">{category} Collection</p>
              <ProductShareButton name={product.name} />
            </div>
            <h1 className="sr-only">{product.name}</h1>
            <ProductPurchasePanel
              slug={product.slug}
              sku={product.sku ?? product.slug.toUpperCase().replace(/-/g, "").slice(0, 12)}
              name={product.name}
              inStock={product.stock > 0}
              purityPrices={purityPricesFor(product, pricing)}
              basePurity={karatLabel(baseKaratOf(product) ?? 14)}
              offers={publicOffers(pricing.coupons)}
              category={category}
              description={product.description}
              attributes={product.attributes}
            />
          </div>
        </div>

        <div className="mt-12">
          <ProductTabs
            productSlug={product.slug}
            description={product.description}
            attributes={product.attributes}
            reviews={reviews}
          />
          <ProductTags categoryTags={getCategoryTags(category)} tags={styleTags} />
        </div>

        <TrackRecentlyViewed slug={product.slug} />
        <ProductPagePromo />

        <RecentlyViewed excludeSlug={product.slug} />
      </div>

      {related.length > 0 && (
        <section className="bg-[#F4ECDC] py-12 sm:py-[80px]">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
            <div className="text-center mb-11">
              <p className="text-xs tracking-[5px] uppercase text-gold mb-3.5">You may also love</p>
              <h2 className="font-heading text-3xl sm:text-[40px] text-brand">Similar Designs</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 sm:gap-[26px]">
              {related.map((p) => (
                <ProductCard
                  key={p.slug}
                  slug={p.slug}
                  image={p.image}
                  hoverImage={p.gallery && p.gallery.length > 1 ? p.gallery[p.gallery.length - 1] : undefined}
                  name={p.name}
                  price={p.price}
                  href={`/jewellery/${categoryToSlug(p.category)}/${p.slug}`}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
