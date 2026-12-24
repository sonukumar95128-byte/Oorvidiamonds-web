import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getPrisma } from "@/lib/prisma";
import { getGuestOrders, saveGuestOrders } from "@/lib/guest-orders";

// No auth required — checkout supports guest orders.
export async function POST(request: NextRequest) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });
  }

  try {
    const { orderId } = await request.json();
    const prisma = getPrisma();
    const guestOrder = (await getGuestOrders(prisma)).find((o) => o.id === orderId);
    if (!guestOrder || guestOrder.status !== "pending_payment" || guestOrder.total < 1) {
      return NextResponse.json({ error: "Order not found" }, { status: 400 });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    const order = await razorpay.orders.create({
      amount: Math.round(guestOrder.total * 100),
      currency: "INR",
      receipt: guestOrder.id,
    });

    const orders = await getGuestOrders(prisma);
    await saveGuestOrders(prisma, orders.map((o) => (o.id === guestOrder.id ? { ...o, razorpayOrderId: order.id } : o)));

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (err) {
    console.error("Razorpay create-order error:", err);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
