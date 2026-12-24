import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { findOrder, stockIssueFor, updateOrder } from "@/lib/guest-orders";

// No auth required — checkout supports guest orders.
export async function POST(request: NextRequest) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });
  }

  try {
    const { orderId } = await request.json();
    const order = await findOrder(String(orderId));
    if (!order || order.status !== "pending_payment" || order.total < 1) {
      return NextResponse.json({ error: "Order not found" }, { status: 400 });
    }
    const stockIssue = await stockIssueFor(order);
    if (stockIssue) return NextResponse.json({ error: stockIssue, stockIssue: true }, { status: 409 });

    const amount = Math.round(order.total * 100);
    let razorpayOrderId = order.razorpayOrderId; // a second attempt pays the same Razorpay order
    if (!razorpayOrderId) {
      const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const created = await razorpay.orders.create({ amount, currency: "INR", receipt: order.id });
      razorpayOrderId = created.id;
      await updateOrder(order.id, (current) => ({ ...current, razorpayOrderId: created.id }));
    }

    return NextResponse.json({ orderId: razorpayOrderId, amount, currency: "INR", keyId });
  } catch (err) {
    console.error("Razorpay create-order error:", err);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
