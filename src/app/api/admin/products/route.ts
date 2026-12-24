import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/adminSession";
import { applyProductPatch, type ProductPatch } from "@/lib/catalog";
import { lockStore, refreshCatalogPages, updateCatalog } from "@/lib/catalog-server";
import { getPrisma } from "@/lib/prisma";

// POST /api/admin/products  body: ProductPatch — only what changed is sent, so two admins
// (or an admin and a sale) can change different things without undoing each other.
export async function POST(request: NextRequest) {
  const jar = await cookies();
  if (!verifyAdminToken(jar.get("admin_auth")?.value)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const patch = (await request.json()) as ProductPatch;
    if (patch.add?.some((p) => !p?.slug || !p.name || !p.price || !p.category)) {
      return NextResponse.json({ error: "Incomplete product" }, { status: 400 });
    }
    await getPrisma().$transaction(async (db) => {
      await lockStore(db);
      await updateCatalog(db, (products) => applyProductPatch(products, patch));
    });
    refreshCatalogPages();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Product save error:", err);
    return NextResponse.json({ error: "Couldn't save products" }, { status: 500 });
  }
}
