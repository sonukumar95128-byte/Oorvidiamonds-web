export type OrderStatus = "pending_payment" | "confirmed" | "paid" | "shipped" | "delivered" | "cancelled";

export const orderStatusLabels: Record<OrderStatus, string> = {
  pending_payment: "Pending payment",
  confirmed: "Confirmed (COD)",
  paid: "Paid",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const orderStatusColors: Record<OrderStatus, string> = {
  pending_payment: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  paid: "bg-green-100 text-green-700",
  shipped: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-600",
};

/** A real sale: the customer paid or chose cash on delivery, and it wasn't cancelled. */
export function isPlaced(status: OrderStatus): boolean {
  return status !== "pending_payment" && status !== "cancelled";
}
