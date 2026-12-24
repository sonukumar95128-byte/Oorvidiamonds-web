import { applyProductPatch } from "@/lib/catalog";
import { loadCatalog, lockStore, updateCatalog, type Db } from "@/lib/catalog-server";
import { isPlaced, type OrderStatus } from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma";

export type GuestOrder = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod?: "online" | "cod";
  userId?: string; // set when the customer was signed in
  customerName: string;
  phone: string;
  address: string;
  items: { name: string; quantity: number; price: number; slug?: string; image?: string }[];
  total: number;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  couponCode?: string;
  razorpayOrderId?: string;
  utrNumber?: string; // payment reference — UPI UTR or Razorpay payment ID
  stockTaken?: Record<string, number>; // what this order removed from stock, returned if cancelled
};

// Each order is its own row, so two customers checking out together can't overwrite
// each other. Orders from before that are still in one list under LEGACY_KEY; they are
// read from there and get their own row the first time they change.
const ORDER_PREFIX = "order:";
const LEGACY_KEY = "guestOrders";

async function legacyOrders(db: Db): Promise<GuestOrder[]> {
  const row = await db.siteConfig.findUnique({ where: { key: LEGACY_KEY } });
  return Array.isArray(row?.value) ? (row.value as unknown as GuestOrder[]) : [];
}

export async function listOrders(): Promise<GuestOrder[]> {
  const db = getPrisma();
  const [rows, legacy] = await Promise.all([
    db.siteConfig.findMany({ where: { key: { startsWith: ORDER_PREFIX } } }),
    legacyOrders(db),
  ]);
  const orders = rows.map((r) => r.value as unknown as GuestOrder);
  const ids = new Set(orders.map((o) => o.id));
  return [...orders, ...legacy.filter((o) => !ids.has(o.id))].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listUserOrders(userId: string): Promise<GuestOrder[]> {
  const rows = await getPrisma().siteConfig.findMany({
    where: { key: { startsWith: ORDER_PREFIX }, value: { path: ["userId"], equals: userId } },
  });
  return rows.map((r) => r.value as unknown as GuestOrder).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function findOrder(id: string, db: Db = getPrisma()): Promise<GuestOrder | undefined> {
  const row = await db.siteConfig.findUnique({ where: { key: ORDER_PREFIX + id } });
  if (row) return row.value as unknown as GuestOrder;
  return (await legacyOrders(db)).find((o) => o.id === id);
}

export async function createOrder(order: GuestOrder) {
  await getPrisma().siteConfig.create({ data: { key: ORDER_PREFIX + order.id, value: order as never } });
}

/** Changes one order. `change` returns the new order, or null to leave it as it is. */
export async function updateOrder(
  id: string,
  change: (order: GuestOrder, db: Db) => GuestOrder | null | Promise<GuestOrder | null>
): Promise<GuestOrder | null> {
  return getPrisma().$transaction(async (db) => {
    await lockStore(db);
    const order = await findOrder(id, db);
    const next = order && (await change(order, db));
    if (!next) return null;
    const key = ORDER_PREFIX + id;
    await db.siteConfig.upsert({ where: { key }, update: { value: next as never }, create: { key, value: next as never } });
    return next;
  });
}

function quantities(order: GuestOrder): Map<string, number> {
  const bySlug = new Map<string, number>();
  for (const item of order.items) {
    if (item.slug) bySlug.set(item.slug, (bySlug.get(item.slug) ?? 0) + item.quantity);
  }
  return bySlug;
}

/** Moves an order to a new status, taking its items out of stock or putting them back. */
export async function withStatus(order: GuestOrder, status: OrderStatus, db: Db): Promise<GuestOrder> {
  const next: GuestOrder = { ...order, status };
  if (isPlaced(status) && !isPlaced(order.status)) {
    const taken: Record<string, number> = {};
    await updateCatalog(db, (products) => {
      const set: Record<string, { stock: number }> = {};
      for (const [slug, quantity] of quantities(order)) {
        const stock = products.find((p) => p.slug === slug)?.stock ?? 0;
        taken[slug] = Math.max(0, Math.min(stock, quantity));
        if (taken[slug] > 0) set[slug] = { stock: stock - taken[slug] };
      }
      return applyProductPatch(products, { set });
    });
    next.stockTaken = taken;
  } else if (!isPlaced(status) && order.stockTaken) {
    const taken = order.stockTaken;
    await updateCatalog(db, (products) =>
      applyProductPatch(products, {
        set: Object.fromEntries(products.filter((p) => taken[p.slug]).map((p) => [p.slug, { stock: p.stock + taken[p.slug] }])),
      })
    );
    delete next.stockTaken;
  }
  return next;
}

/** Says which item sold out since the order was saved, if any. */
export async function stockIssueFor(order: GuestOrder, db?: Db): Promise<string | undefined> {
  const products = await loadCatalog(db);
  for (const [slug, quantity] of quantities(order)) {
    const product = products.find((p) => p.slug === slug);
    if (!product) return "An item in your order is no longer available";
    if (product.stock < quantity) {
      return product.stock > 0 ? `Only ${product.stock} left of ${product.name}` : `${product.name} is out of stock`;
    }
  }
}

export async function markGuestOrderPaid(razorpayOrderId: string, reference: string): Promise<boolean> {
  const db = getPrisma();
  const row = await db.siteConfig.findFirst({
    where: { key: { startsWith: ORDER_PREFIX }, value: { path: ["razorpayOrderId"], equals: razorpayOrderId } },
  });
  const order = row ? (row.value as unknown as GuestOrder) : (await legacyOrders(db)).find((o) => o.razorpayOrderId === razorpayOrderId);
  if (!order) return false;
  await updateOrder(order.id, async (current, tx) =>
    isPlaced(current.status)
      ? null // already recorded
      : { ...(await withStatus(current, "paid", tx)), paymentMethod: "online", utrNumber: reference }
  );
  return true;
}
