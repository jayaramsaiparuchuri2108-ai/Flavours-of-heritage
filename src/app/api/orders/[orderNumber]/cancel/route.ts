import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { handle, jsonError } from "@/lib/api";
import { getCurrentUser, primaryEmail } from "@/lib/auth";
import { orderStatusEmail, sendEmail } from "@/lib/email";
import { CUSTOMER_CANCELLABLE, transitionOrder } from "@/lib/orders";

export const POST = handle(async (_req: Request, ctx: { params: Promise<{ orderNumber: string }> }) => {
  const { orderNumber } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return jsonError("Please sign in to manage your orders.", 401);

  const order = await getDb().query.orders.findFirst({ where: eq(orders.orderNumber, orderNumber) });
  const email = primaryEmail(user);
  if (!order || (order.userId !== user.id && order.email !== email)) return jsonError("Order not found.", 404);
  if (!CUSTOMER_CANCELLABLE.includes(order.status)) return jsonError("This order has already been packed or dispatched and can't be cancelled online. Please contact us.", 409);

  const updated = await transitionOrder(order, "cancelled", { note: "Cancelled by customer" });
  const mail = orderStatusEmail(updated, "Your order has been cancelled as requested. If you paid online, the refund will be processed within 5–7 working days.");
  await sendEmail({ to: updated.email, subject: mail.subject, html: mail.html });
  return NextResponse.json({ ok: true, status: updated.status });
});
