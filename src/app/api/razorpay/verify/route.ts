import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { refreshCatalogPages } from "@/lib/catalog-server";
import { markGuestOrderPaid } from "@/lib/guest-orders";

export async function POST(request: NextRequest) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(body)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    // The signature only covers the Razorpay order id, so that is what identifies which order was paid.
    const recorded = await markGuestOrderPaid(razorpay_order_id, razorpay_payment_id);
    if (recorded) refreshCatalogPages();
    else console.error("Payment received for an unknown order:", razorpay_order_id, razorpay_payment_id);

    return NextResponse.json({ ok: true, paymentId: razorpay_payment_id });
  } catch (err) {
    console.error("Payment verification error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
