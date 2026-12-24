import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyAdminToken } from "@/lib/adminSession";
import { refreshPages } from "@/lib/catalog-server";

// Orders, reviews and product edits live in the same table but have their own routes.
const SETTING_KEYS = [
  "banners", "homepage", "testimonials", "collections", "coupons", "settings",
  "newArrivals", "bestSellers", "categoryImages", "reels", "trustBadges",
];

async function isAdmin() {
  const jar = await cookies();
  return verifyAdminToken(jar.get("admin_auth")?.value);
}

// GET /api/admin/config — never cached: the admin panel edits what this returns,
// so a stale read could be saved back over newer data.
export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const key = request.nextUrl.searchParams.get("key");
  try {
    const prisma = getPrisma();
    if (key) {
      const row = await prisma.siteConfig.findUnique({ where: { key } });
      return NextResponse.json(row ? row.value : null);
    }
    const rows = await prisma.siteConfig.findMany({ where: { key: { in: [...SETTING_KEYS, "productEdits"] } } });
    const result: Record<string, unknown> = {};
    for (const row of rows) result[row.key] = row.value;

    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json(null, { status: 500 });
  }
}

// POST /api/admin/config  body: { key: string; value: unknown }
export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const { key, value } = await request.json();
    if (!SETTING_KEYS.includes(key)) return NextResponse.json({ error: "Unknown key" }, { status: 400 });
    const prisma = getPrisma();
    await prisma.siteConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
    refreshPages();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
