import { NextRequest, NextResponse } from "next/server";
import { parseCartLines, quoteCart } from "@/lib/pricing-server";

// POST /api/quote  body: { items: CartLineInput[]; couponCode?: string }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const couponCode = typeof body.couponCode === "string" ? body.couponCode : undefined;
    return NextResponse.json(await quoteCart(parseCartLines(body.items), couponCode), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Quote error:", err);
    return NextResponse.json({ error: "Couldn't calculate your total" }, { status: 400 });
  }
}
