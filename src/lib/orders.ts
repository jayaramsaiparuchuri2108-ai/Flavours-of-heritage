import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { coupons, orders, productVariants, type Order, type OrderStatus } from "@/db/schema";
import { revalidateStore } from "./cache";

/** Updates order status, appends history, and restores stock + coupon usage when cancelling. */
export async function transitionOrder(order: Order, status: OrderStatus, opts: { note?: string; trackingNumber?: string; courier?: string } = {}) {
  const db = getDb();
  const history = [...(order.statusHistory ?? [])];
  if (status !== order.status) history.push({ status, at: new Date().toISOString(), note: opts.note });
  else if (opts.note) history.push({ status, at: new Date().toISOString(), note: opts.note });

  const [updated] = await db
    .update(orders)
    .set({
      status,
      statusHistory: history,
      trackingNumber: opts.trackingNumber ?? order.trackingNumber,
      courier: opts.courier ?? order.courier,
      paymentStatus: status === "delivered" && order.paymentMethod === "cod" ? "paid" : order.paymentStatus,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id))
    .returning();

  if (status === "cancelled" && order.status !== "cancelled") {
    await Promise.all([
      ...order.items.map((item) => db.update(productVariants).set({ stock: sql`${productVariants.stock} + ${item.quantity}` }).where(eq(productVariants.id, item.variantId))),
      order.couponCode ? db.update(coupons).set({ usedCount: sql`GREATEST(${coupons.usedCount} - 1, 0)` }).where(eq(coupons.code, order.couponCode)) : null,
    ]);
    revalidateStore(["catalog", "coupons"]);
  }
  return updated;
}

export const CUSTOMER_CANCELLABLE: OrderStatus[] = ["pending", "confirmed"];
