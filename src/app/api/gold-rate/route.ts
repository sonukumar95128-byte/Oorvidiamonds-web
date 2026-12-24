import { NextResponse } from "next/server";
import { fetchLiveGoldRate22 } from "@/lib/gold-rate";

export async function GET() {
  const ratePerGram = await fetchLiveGoldRate22();
  if (!ratePerGram) return NextResponse.json({ error: "Failed to fetch gold rate" }, { status: 500 });
  return NextResponse.json(
    { ratePerGram, updatedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } },
  );
}
