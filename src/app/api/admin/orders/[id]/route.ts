import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { adminRoute, idParam } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { orderStatusEmail, sendEmail } from "@/lib/email";
import { transitionOrder } from "@/lib/orders";

const Body = z.object({
  status: z.enum(["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"]),
  trackingNumber: z.string().trim().max(80).optional(),
  courier: z.string().trim().max(60).optional(),
  note: z.string().trim().max(300).optional(),
  paymentStatus: z.enum(["pending", "paid", "refunded", "failed"]).optional(),
  notify: z.boolean().default(true),
});

export const PATCH = adminRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = await idParam(ctx);
  const body = await readJson(req, Body);
  const db = getDb();
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order) return jsonError("Order not found", 404);
  if (order.status === "cancelled" && body.status !== "cancelled") return jsonError("Cancelled orders can't be reopened — ask the customer to place a new order.", 409);

  const statusChanged = body.status !== order.status;
  const trackingChanged = (body.trackingNumber ?? order.trackingNumber) !== order.trackingNumber;
  let updated = await transitionOrder(order, body.status, { note: body.note || undefined, trackingNumber: body.trackingNumber, courier: body.courier });
  if (body.paymentStatus && body.paymentStatus !== updated.paymentStatus) {
    [updated] = await db.update(orders).set({ paymentStatus: body.paymentStatus, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
  }

  let emailed = false;
  if (body.notify && (statusChanged || trackingChanged || body.note)) {
    const mail = orderStatusEmail(updated, body.note);
    const r = await sendEmail({ to: updated.email, subject: mail.subject, html: mail.html });
    emailed = "id" in r;
  }
  return NextResponse.json({ order: updated, emailed });
});
