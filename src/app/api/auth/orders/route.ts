import { NextResponse } from "next/server";
import { listUserOrders } from "@/lib/guest-orders";
import { getUserSession } from "@/lib/session";

// GET /api/auth/orders — the signed-in customer's own orders. Checkouts that were never
// paid for are left out.
export async function GET() {
  const userId = await getUserSession();
  if (!userId) return NextResponse.json([], { status: 401 });
  try {
    const orders = (await listUserOrders(userId)).filter((o) => o.status !== "pending_payment");
    return NextResponse.json(
      orders.map(({ id, createdAt, status, paymentMethod, total, items }) => ({ id, createdAt, status, paymentMethod, total, items })),
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    console.error("My orders error:", err);
    return NextResponse.json({ error: "Couldn't load orders" }, { status: 500 });
  }
}
