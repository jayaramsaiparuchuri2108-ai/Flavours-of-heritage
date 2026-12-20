import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { orders, products, returns, type ReturnItem } from "@/db/schema";
import { handle, jsonError, readJson } from "@/lib/api";
import { getCurrentUser, primaryEmail } from "@/lib/auth";
import { returnRequestedAdminEmail, returnRequestedCustomerEmail, sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/data";
import { generateReturnNumber, RETURN_REASON, returnableItems } from "@/lib/returns";

const Body = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^FOH-[A-Z0-9]{6}$/, "Invalid order number."),
  // Only one reason exists by policy; anything else is rejected with a clear message.
  reason: z.literal(RETURN_REASON, { error: "Returns are only accepted when you received the wrong product." }),
  items: z
    .array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) }))
    .min(1, "Choose at least one item.")
    .max(20),
  description: z.string().trim().min(10, "Please tell us what you received instead (at least 10 characters).").max(1000),
  photoUrls: z
    .array(z.string().trim().regex(/^https:\/\/\S+$/, "Photo links must start with https://").max(500))
    .max(4)
    .default([]),
});

/** POST /api/returns — a signed-in customer reports a wrong product on a delivered order. */
export const POST = handle(async (req: Request) => {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please sign in to report a problem with your order.", 401);
  const body = await readJson(req, Body);
  const db = getDb();

  const order = await db.query.orders.findFirst({ where: eq(orders.orderNumber, body.orderNumber) });
  const email = primaryEmail(user);
  if (!order || !(order.userId === user.id || (email && order.email.toLowerCase() === email))) {
    return jsonError("We couldn't find that order on your account.", 404);
  }

  // Eligibility is read from the product *now*, so un-flagging a product stops new requests.
  const productIds = [...new Set(order.items.map((i) => i.productId))];
  const [existing, flagged] = await Promise.all([
    db.select({ status: returns.status, items: returns.items }).from(returns).where(eq(returns.orderId, order.id)),
    db.select({ id: products.id, ok: products.returnsEligible }).from(products).where(inArray(products.id, productIds)),
  ]);
  const eligible = new Set(flagged.filter((r) => r.ok).map((r) => r.id));

  const ctx = returnableItems(order, existing, eligible);
  if (!ctx.open) return jsonError(ctx.reason, 422);

  const lines: ReturnItem[] = [];
  for (const want of body.items) {
    const line = ctx.items.find((i) => i.variantId === want.variantId);
    if (!line) return jsonError("One of the selected items isn't eligible for a wrong-product return.", 422);
    if (want.quantity > line.remaining) return jsonError(`You can report at most ${line.remaining} of ${line.name} (${line.label}).`, 422);
    lines.push({ productId: line.productId, variantId: line.variantId, name: line.name, label: line.label, sku: line.sku, image: line.image, price: line.price, quantity: want.quantity });
  }

  const now = new Date().toISOString();
  let created: typeof returns.$inferSelect | undefined;
  for (let attempt = 0; attempt < 4 && !created; attempt++) {
    try {
      [created] = await db
        .insert(returns)
        .values({
          returnNumber: generateReturnNumber(),
          orderId: order.id,
          orderNumber: order.orderNumber,
          userId: user.id,
          email: order.email,
          customerName: order.customerName,
          reason: RETURN_REASON,
          items: lines,
          description: body.description,
          photoUrls: body.photoUrls,
          statusHistory: [{ status: "requested", at: now, note: "Reported by customer" }],
        })
        .returning();
    } catch (e) {
      if (attempt === 3 || !String(e).includes("return_number")) throw e;
    }
  }
  if (!created) return jsonError("Couldn't save your request. Please try again.", 500);

  const settings = await getSettings();
  const mail = { returnNumber: created.returnNumber, orderNumber: order.orderNumber, customerName: order.customerName, email: order.email, description: body.description, items: lines };
  const adminTo = process.env.ADMIN_NOTIFY_EMAIL || settings.supportEmail;
  const toCustomer = returnRequestedCustomerEmail(mail);
  const toAdmin = returnRequestedAdminEmail(mail);
  await Promise.allSettled([
    sendEmail({ to: order.email, subject: toCustomer.subject, html: toCustomer.html, replyTo: settings.supportEmail }),
    adminTo ? sendEmail({ to: adminTo, subject: toAdmin.subject, html: toAdmin.html, replyTo: order.email }) : Promise.resolve(),
  ]);

  return NextResponse.json({ returnNumber: created.returnNumber }, { status: 201 });
});
