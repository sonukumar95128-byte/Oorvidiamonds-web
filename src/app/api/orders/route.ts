import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/adminSession";
import { refreshCatalogPages } from "@/lib/catalog-server";
import { createOrder, listOrders, updateOrder, withStatus, type GuestOrder } from "@/lib/guest-orders";
import { orderStatusLabels, type OrderStatus } from "@/lib/order-status";
import { parseCartLines, quoteCart } from "@/lib/pricing-server";
import { getUserSession } from "@/lib/session";

export type { GuestOrder };

async function isAdmin() {
  const jar = await cookies();
  return verifyAdminToken(jar.get("admin_auth")?.value);
}

// POST /api/orders — save a new order (no auth needed — customer facing)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const couponCode = typeof body.couponCode === "string" ? body.couponCode : undefined;
    const quote = await quoteCart(parseCartLines(body.items), couponCode);
    if (quote.lines.length === 0) return NextResponse.json({ error: "Your bag is empty" }, { status: 400 });
    if (quote.stockIssue) return NextResponse.json({ error: quote.stockIssue, stockIssue: true }, { status: 409 });
    if (quote.couponError) return NextResponse.json({ error: quote.couponError, couponError: true }, { status: 409 });

    const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
    const newOrder: GuestOrder = {
      id: `ORD-${Date.now()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      status: "pending_payment",
      userId: (await getUserSession()) ?? undefined,
      customerName: text(body.customerName, 100),
      phone: text(body.phone, 30),
      address: text(body.address, 600),
      items: quote.lines.map((l) => ({
        name: l.variant ? `${l.name} (${l.variant})` : l.name,
        quantity: l.quantity,
        price: l.unitPrice,
        slug: l.slug,
        image: l.image,
      })),
      subtotal: quote.subtotal,
      discount: quote.discount,
      shipping: quote.shipping,
      couponCode: quote.coupon?.code,
      total: quote.total,
    };
    await createOrder(newOrder);
    return NextResponse.json({ ok: true, orderId: newOrder.id, total: newOrder.total });
  } catch (err) {
    console.error("Order save error:", err);
    return NextResponse.json({ error: "Failed to save order" }, { status: 500 });
  }
}

// PATCH /api/orders  body: { id, status } — admin only
export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const { id, status } = await request.json();
    if (!Object.hasOwn(orderStatusLabels, status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    const order = await updateOrder(String(id), (current, db) => withStatus(current, status as OrderStatus, db));
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
    refreshCatalogPages();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Order update error:", err);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}

// GET /api/orders — admin only
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    return NextResponse.json(await listOrders());
  } catch {
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
