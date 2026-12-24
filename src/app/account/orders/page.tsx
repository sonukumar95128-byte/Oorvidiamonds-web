"use client";

import Link from "next/link";
import Image from "next/image";
import { whatsappNumber } from "@/lib/contact";
import { categoryToSlug, formatRupee } from "@/lib/dummy-images";
import { orderStatusColors, orderStatusLabels } from "@/lib/order-status";
import { useAdmin } from "@/lib/admin-store";
import { useUser } from "@/lib/user-store";

export default function OrdersPage() {
  const { orders } = useUser();
  const { getProduct } = useAdmin();
  const productHref = (slug?: string) => {
    const product = slug ? getProduct(slug) : undefined;
    return product && `/jewellery/${categoryToSlug(product.category)}/${product.slug}`;
  };

  if (orders.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-3xl text-brand">My Orders</h1>
        <div className="bg-white rounded-2xl border border-beige p-12 text-center">
          <p className="text-4xl mb-3">📦</p>
          <p className="text-sm font-medium text-brand mb-1">No orders yet</p>
          <p className="text-xs text-ink/50 mb-5">Once you place an order, it will appear here.</p>
          <Link
            href="/jewellery"
            className="inline-block rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-gold-light hover:bg-brand-secondary transition-colors"
          >
            Shop now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-3xl text-brand">My Orders</h1>

      {orders.map((order) => (
        <div key={order.id} className="bg-white rounded-2xl border border-beige overflow-hidden">
          {/* Order header */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-beige bg-beige/20">
            <div>
              <p className="text-xs text-ink/50">Order ID</p>
              <p className="text-sm font-medium text-brand">{order.id}</p>
            </div>
            <div>
              <p className="text-xs text-ink/50">Date</p>
              <p className="text-sm text-ink/80">{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
            </div>
            <div>
              <p className="text-xs text-ink/50">Total</p>
              <p className="text-sm font-semibold text-brand">{formatRupee(order.total)}</p>
            </div>
            <span className={`text-xs rounded-full px-3 py-1 font-medium ${orderStatusColors[order.status]}`}>
              {orderStatusLabels[order.status]}
            </span>
          </div>

          {/* Items */}
          <div className="px-6 py-4 space-y-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="relative h-14 w-14 rounded-lg overflow-hidden bg-beige border border-beige shrink-0">
                  {item.image && <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink line-clamp-1">{item.name}</p>
                  <p className="text-xs text-ink/50">
                    Qty: {item.quantity}
                    {order.status === "delivered" && productHref(item.slug) && (
                      <Link href={productHref(item.slug)!} className="ml-3 text-gold hover:text-brand">Write a review</Link>
                    )}
                  </p>
                </div>
                <p className="text-sm font-medium text-brand shrink-0">{formatRupee(item.price)}</p>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="px-6 py-3 border-t border-beige flex">
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi Oorvi Diamonds, I need help with my order ${order.id}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-ink/50 hover:text-brand transition-colors ml-auto"
            >
              Need help, or want to cancel?
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
