import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/adminSession";
import { getCatalog, refreshPages } from "@/lib/catalog-server";
import { addReview, deleteReview, listReviews, setReviewStatus } from "@/lib/reviews";

async function isAdmin() {
  const jar = await cookies();
  return verifyAdminToken(jar.get("admin_auth")?.value);
}

// Per-instance limit, enough to stop one visitor flooding the approval list.
const recent = new Map<string, number[]>();
const MAX_PER_HOUR = 5;

function tooMany(ip: string): boolean {
  const since = Date.now() - 60 * 60 * 1000;
  const times = (recent.get(ip) ?? []).filter((t) => t > since);
  if (times.length >= MAX_PER_HOUR) return true;
  recent.set(ip, [...times, Date.now()]);
  return false;
}

// POST /api/reviews — customer facing; nothing shows on the site until an admin approves it
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const rating = Number(body.rating);
    if (!name || name.length > 60 || !text || text.length > 1000 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Please add your name, a rating and a review of up to 1000 characters." }, { status: 400 });
    }
    if (!(await getCatalog()).some((p) => p.slug === body.productSlug)) {
      return NextResponse.json({ error: "Product not found." }, { status: 400 });
    }
    if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown")) {
      return NextResponse.json({ error: "You've sent several reviews already. Please try again later." }, { status: 429 });
    }
    await addReview({ productSlug: body.productSlug, name, rating, text });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Review save error:", err);
    return NextResponse.json({ error: "Couldn't send your review. Please try again." }, { status: 500 });
  }
}

// GET, PATCH { id, status } and DELETE { id } — admin only
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    return NextResponse.json(await listReviews());
  } catch {
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const { id, status } = await request.json();
    if (!["pending", "approved", "rejected"].includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    if (!(await setReviewStatus(String(id), status))) return NextResponse.json({ error: "Not found" }, { status: 404 });
    refreshPages();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const { id } = await request.json();
    await deleteReview(String(id));
    refreshPages();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
