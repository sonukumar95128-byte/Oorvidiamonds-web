import { NextRequest, NextResponse } from "next/server";
import type { SiteSettings } from "@/lib/admin-store";
import { refreshCatalogPages } from "@/lib/catalog-server";
import { stockIssueFor, updateOrder, withStatus } from "@/lib/guest-orders";
import { codAvailable } from "@/lib/pricing";
import { getPrisma } from "@/lib/prisma";

// POST /api/orders/cod  body: { orderId } — confirms a saved order as cash on delivery.
export async function POST(request: NextRequest) {
  try {
    const { orderId } = await request.json();
    if (typeof orderId !== "string") return NextResponse.json({ error: "Order not found" }, { status: 400 });
    const row = await getPrisma().siteConfig.findUnique({ where: { key: "settings" } });
    const settings = (row?.value ?? {}) as Partial<SiteSettings>;

    let problem = "Order not found";
    const order = await updateOrder(orderId, async (current, db) => {
      if (current.status !== "pending_payment") return null;
      if (!codAvailable(settings, current.total, current.address.endsWith(", India"))) {
        problem = "Cash on delivery isn't available for this order";
        return null;
      }
      const stockIssue = await stockIssueFor(current, db);
      if (stockIssue) {
        problem = `${stockIssue}. Please update your bag`;
        return null;
      }
      return { ...(await withStatus(current, "confirmed", db)), paymentMethod: "cod" };
    });
    if (!order) return NextResponse.json({ error: problem }, { status: 409 });
    refreshCatalogPages();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("COD order error:", err);
    return NextResponse.json({ error: "Couldn't place your order. Please try again" }, { status: 500 });
  }
}
