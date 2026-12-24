"use client";

import Link from "next/link";
import { useAdmin } from "@/lib/admin-store";
import { getSizeOptions } from "@/lib/dummy-images";
import { useCart } from "@/lib/cart-store";
import { useWishlist } from "@/lib/wishlist-store";
import { MAX_COMPARE, useCompare } from "@/lib/compare-store";

type ProductCardProps = {
  slug: string;
  image: string;
  hoverImage?: string;
  name?: string;
  spec?: string;
  price?: string;
  badge?: "Bestseller" | "-20%" | "New";
  href?: string;
};

export function ProductCard({ slug, image, hoverImage, name, spec, price, badge, href }: ProductCardProps) {
  const { items, addItem } = useCart();
  const product = useAdmin().getProduct(slug);
  const soldOut = (product?.stock ?? 1) <= 0;
  const needsSize = !!product && getSizeOptions(product.category).length > 0;
  const inBag = items.some((i) => i.slug === slug);
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(slug);
  const { isCompared, toggleCompare, atLimit } = useCompare();
  const compared = isCompared(slug);

  return (
    <div className="group bg-white border border-beige transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(64,8,13,0.14)] animate-fadeUp">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-beige">
        {href ? (
          <Link href={href} className="block h-full">
            <img
              src={image}
              alt={name ?? "Jewellery product"}
              loading="lazy"
              className={
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-500 " +
                (hoverImage ? "group-hover:opacity-0" : "group-hover:scale-105 transition-transform")
              }
            />
            {hoverImage && (
              <img
                src={hoverImage}
                alt={name ?? "Jewellery product"}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
          </Link>
        ) : (
          <>
            <img
              src={image}
              alt={name ?? "Jewellery product"}
              loading="lazy"
              className={
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-500 " +
                (hoverImage ? "group-hover:opacity-0" : "group-hover:scale-105 transition-transform")
              }
            />
            {hoverImage && (
              <img
                src={hoverImage}
                alt={name ?? "Jewellery product"}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
          </>
        )}
        {badge && (
          <span
            className={
              "absolute top-3 left-3 z-10 px-3 py-[5px] text-[10.5px] tracking-[2px] uppercase " +
              (badge === "Bestseller" ? "bg-brand text-gold-light" : "bg-gold text-brand")
            }
          >
            {badge}
          </span>
        )}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
          <button
            onClick={() => toggleWishlist(slug)}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className={
              "grid h-8 w-8 place-items-center bg-white/90 transition-colors " +
              (wishlisted ? "text-gold" : "text-ink/40 hover:text-gold")
            }
          >
            <span className="text-base leading-none">{wishlisted ? "♥" : "♡"}</span>
          </button>
          <button
            onClick={() => toggleCompare(slug)}
            disabled={!compared && atLimit}
            aria-label={compared ? "Remove from compare" : "Add to compare"}
            title={!compared && atLimit ? `You can compare up to ${MAX_COMPARE} products` : undefined}
            className={
              "grid h-8 w-8 place-items-center bg-white/90 transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
              (compared ? "text-gold" : "text-ink/40 hover:text-gold")
            }
          >
            <CompareIcon />
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="px-5 pt-5 pb-[22px] text-center">
        {name ? (
          href ? (
            <Link href={href}>
              <p className="font-heading text-xl text-ink line-clamp-1 hover:text-gold transition-colors">{name}</p>
            </Link>
          ) : (
            <p className="font-heading text-xl text-ink line-clamp-1">{name}</p>
          )
        ) : (
          <div className="h-5 w-2/3 mx-auto bg-beige" />
        )}

        {spec && <p className="text-[12.5px] tracking-[0.5px] text-ink/50 mt-1.5">{spec}</p>}

        {price ? (
          <p className="text-base font-medium text-brand mt-3">{price}</p>
        ) : (
          <div className="h-4 w-1/3 mx-auto bg-beige mt-3" />
        )}

        {inBag ? (
          <Link
            href="/cart"
            className="mt-4 block w-full border border-brand bg-brand text-center text-xs tracking-[2.5px] uppercase text-gold-light py-3 transition-colors hover:bg-brand-secondary"
          >
            Added ✓ View Cart
          </Link>
        ) : needsSize && href && !soldOut ? (
          <Link
            href={href}
            className="mt-4 block w-full border border-brand text-center text-xs tracking-[2.5px] uppercase text-brand py-3 transition-colors hover:bg-brand hover:text-gold-light"
          >
            Select Size
          </Link>
        ) : (
          <button
            onClick={() => addItem(slug)}
            disabled={soldOut}
            className="mt-4 w-full border border-brand text-xs tracking-[2.5px] uppercase text-brand py-3 transition-colors enabled:hover:bg-brand enabled:hover:text-gold-light disabled:opacity-40"
          >
            {soldOut ? "Out of Stock" : "Add to Cart"}
          </button>
        )}
      </div>
    </div>
  );
}

function CompareIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 3v14M7 17l-3-3M7 17l3-3M17 21V7M17 7l-3 3M17 7l3 3" />
    </svg>
  );
}
