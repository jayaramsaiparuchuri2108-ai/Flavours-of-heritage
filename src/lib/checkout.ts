import "server-only";
import { and, eq, gte, inArray, isNotNull, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { coupons, orders, productVariants, products, type Order, type OrderItem, type StatusEvent } from "@/db/schema";
import type { getCurrentUser } from "@/lib/auth";
import { revalidateStore } from "@/lib/cache";
import { getSettings } from "@/lib/data";
import { adminNewOrderEmail, orderConfirmationEmail, sendEmail } from "@/lib/email";
import { hasLivePayment } from "@/lib/razorpay";
import { evaluateCoupon, generateOrderNumber } from "@/lib/utils";

export const CheckoutBody = z.object({
  items: z
    .array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) }))
    .min(1, "Your bag is empty.")
    .max(40),
  couponCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(["cod", "online"]),
  customer: z.object({
    name: z.string().trim().min(2, "Please enter your full name.").max(80),
    email: z.email("Please enter a valid email address.").max(200),
    phone: z
      .string()
      .trim()
      .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    addressLine1: z.string().trim().min(5, "Please enter your house / street address.").max(200),
    addressLine2: z.string().trim().max(200).optional().default(""),
    landmark: z.string().trim().max(120).optional().default(""),
    city: z.string().trim().min(2, "Please enter your city.").max(80),
    state: z.string().trim().min(2, "Please choose your state.").max(80),
    pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode."),
    notes: z.string().trim().max(500).optional().default(""),
  }),
});
export type CheckoutInput = z.infer<typeof CheckoutBody>;

/** A checkout problem the customer can act on; routes turn it into a JSON error with this status. */
type CurrentUser = Awaited<ReturnType<typeof getCurrentUser>>;

export class CheckoutError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}

function normalisePhone(p: string) {
  const digits = p.replace(/\D/g, "").slice(-10);
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

const historyEvent = (status: StatusEvent["status"], note: string) => sql`${orders.statusHistory} || ${JSON.stringify([{ status, at: new Date().toISOString(), note }])}::jsonb`;

async function restock(items: { variantId: number; quantity: number }[]) {
  const db = getDb();
  await Promise.all(items.map((i) => db.update(productVariants).set({ stock: sql`${productVariants.stock} + ${i.quantity}` }).where(eq(productVariants.id, i.variantId))));
  revalidateStore(["catalog"]);
}

/**
 * Price the bag from the database (never from the client), apply the coupon, shipping and COD fee,
 * reserve stock atomically and save the order as payment "pending". Shared by COD and Razorpay.
 */
export async function createPendingOrder(body: CheckoutInput, user: CurrentUser | null): Promise<Order> {
  const db = getDb();
  const settings = await getSettings();

  if (body.paymentMethod === "cod" && !settings.codEnabled) throw new CheckoutError("Cash on Delivery is currently unavailable.");

  const qtyByVariant = new Map<number, number>();
  for (const i of body.items) qtyByVariant.set(i.variantId, (qtyByVariant.get(i.variantId) ?? 0) + i.quantity);
  // Never silently change what the customer asked for: reject instead of clamping.
  if ([...qtyByVariant.values()].some((q) => q > 20)) {
    throw new CheckoutError("You can order up to 20 of each pack size. For bulk orders, please contact us on WhatsApp.");
  }
  const variantIds = [...qtyByVariant.keys()];

  const rows = await db
    .select({ variant: productVariants, product: products })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(inArray(productVariants.id, variantIds));
  if (rows.length !== variantIds.length) throw new CheckoutError("Some items in your bag are no longer available. Please review your bag.", 409);

  const items: OrderItem[] = [];
  for (const { variant, product } of rows) {
    const quantity = qtyByVariant.get(variant.id)!;
    if (!product.isActive) throw new CheckoutError(`${product.name} is no longer available.`, 409);
    if (variant.stock < quantity) throw new CheckoutError(`Only ${variant.stock} left of ${product.name} (${variant.label}).`, 409);
    items.push({ productId: product.id, variantId: variant.id, slug: product.slug, name: product.name, label: variant.label, image: product.images[0] ?? "", price: variant.price, quantity, sku: variant.sku });
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  let discount = 0;
  let couponCode: string | null = null;
  if (body.couponCode) {
    const coupon = await db.query.coupons.findFirst({ where: eq(coupons.code, body.couponCode.toUpperCase()) });
    if (!coupon) throw new CheckoutError("That coupon code doesn't exist.");
    const r = evaluateCoupon(coupon, subtotal);
    if ("error" in r) throw new CheckoutError(r.error);
    discount = r.discount;
    couponCode = coupon.code;
  }

  const shippingFee = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const codFee = body.paymentMethod === "cod" ? settings.codFee : 0;
  const total = Math.max(0, subtotal - discount + shippingFee + codFee);

  // Reserve stock atomically per variant; roll back on any failure.
  const reserved: { variantId: number; quantity: number }[] = [];
  for (const item of items) {
    const updated = await db
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
      .where(and(eq(productVariants.id, item.variantId), gte(productVariants.stock, item.quantity)))
      .returning({ id: productVariants.id });
    if (updated.length === 0) {
      await restock(reserved);
      throw new CheckoutError(`${item.name} (${item.label}) just sold out. Please update your bag.`, 409);
    }
    reserved.push({ variantId: item.variantId, quantity: item.quantity });
  }

  const note = body.paymentMethod === "cod" ? "Order placed" : "Order created, awaiting online payment";
  let order: Order | undefined;
  try {
    let attempt = 0;
    while (!order) {
      try {
        [order] = await db
          .insert(orders)
          .values({
            orderNumber: generateOrderNumber(),
            userId: user?.id ?? null,
            email: body.customer.email.toLowerCase(),
            customerName: body.customer.name,
            phone: normalisePhone(body.customer.phone),
            addressLine1: body.customer.addressLine1,
            addressLine2: body.customer.addressLine2,
            landmark: body.customer.landmark,
            city: body.customer.city,
            state: body.customer.state,
            pincode: body.customer.pincode,
            items,
            subtotal,
            discount,
            shippingFee,
            codFee,
            total,
            couponCode,
            paymentMethod: body.paymentMethod,
            paymentStatus: "pending",
            status: "pending",
            notes: body.customer.notes,
            statusHistory: [{ status: "pending", at: new Date().toISOString(), note }],
          })
          .returning();
      } catch (e) {
        if (++attempt >= 3) throw e; // retry on rare order-number collisions
      }
    }
  } catch (e) {
    await restock(reserved);
    throw e;
  }
  revalidateStore(["catalog"]);
  return order;
}

/**
 * The order is now a real sale (COD placed, or online payment confirmed): count the coupon use and
 * product popularity, then email the customer and the shop. Call exactly once per order.
 */
export async function completeOrder(order: Order) {
  const db = getDb();
  await Promise.all([
    order.couponCode ? db.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(eq(coupons.code, order.couponCode)) : null,
    ...order.items.map((item) => db.update(products).set({ popularity: sql`${products.popularity} + ${item.quantity}` }).where(eq(products.id, item.productId))),
  ]);

  // Emails are best-effort — the order is already saved.
  const settings = await getSettings();
  const confirmation = orderConfirmationEmail(order);
  const adminTo = process.env.ADMIN_NOTIFY_EMAIL || settings.supportEmail;
  const adminMail = adminNewOrderEmail(order);
  await Promise.allSettled([
    sendEmail({ to: order.email, subject: confirmation.subject, html: confirmation.html, replyTo: settings.supportEmail }),
    adminTo ? sendEmail({ to: adminTo, subject: adminMail.subject, html: adminMail.html, replyTo: order.email }) : Promise.resolve(),
  ]);
}

export async function attachRazorpayOrder(orderId: number, razorpayOrderId: string) {
  await getDb().update(orders).set({ razorpayOrderId, updatedAt: new Date() }).where(eq(orders.id, orderId));
}

/**
 * Mark an online order paid. Idempotent: the conditional update succeeds for only one caller
 * (client verify or webhook), and only that caller runs completeOrder(), so emails send once.
 * Returns the order, or null when no order has this Razorpay order id.
 */
export async function markOrderPaid(razorpayOrderId: string, razorpayPaymentId: string, via: "checkout" | "webhook"): Promise<Order | null> {
  const db = getDb();
  const existing = await db.query.orders.findFirst({ where: eq(orders.razorpayOrderId, razorpayOrderId) });
  if (!existing) return null;
  if (existing.paymentStatus === "paid") return existing;

  // A payment can land after an abandoned order was cancelled (e.g. a slow UPI approval):
  // reopen it and take the stock again, flagged so the team double-checks availability.
  const reopening = existing.status === "cancelled";
  const note = reopening
    ? `Paid online after the unpaid order was released (${razorpayPaymentId}). Check stock before packing.`
    : `Paid online via Razorpay (${razorpayPaymentId})`;

  const [paid] = await db
    .update(orders)
    .set({
      paymentStatus: "paid",
      razorpayPaymentId,
      paidAt: new Date(),
      updatedAt: new Date(),
      ...(reopening ? { status: "pending" as const } : {}),
      statusHistory: historyEvent("pending", via === "webhook" ? `${note} · confirmed by Razorpay webhook` : note),
    })
    .where(and(eq(orders.id, existing.id), ne(orders.paymentStatus, "paid")))
    .returning();
  if (!paid) return (await db.query.orders.findFirst({ where: eq(orders.id, existing.id) })) ?? existing;

  if (reopening) {
    await Promise.all(paid.items.map((i) => db.update(productVariants).set({ stock: sql`${productVariants.stock} - ${i.quantity}` }).where(eq(productVariants.id, i.variantId))));
    revalidateStore(["catalog"]);
  }
  await completeOrder(paid);
  return paid;
}

/** Record a failed attempt. Never touches an order that is already paid; the customer may retry. */
export async function markPaymentFailed(razorpayOrderId: string, reason: string) {
  await getDb()
    .update(orders)
    .set({ paymentStatus: "failed", updatedAt: new Date(), statusHistory: historyEvent("pending", `Online payment failed: ${reason.slice(0, 160)}`) })
    .where(and(eq(orders.razorpayOrderId, razorpayOrderId), ne(orders.paymentStatus, "paid")));
}

/**
 * Cancel an unpaid online order and put its stock back, but only after Razorpay confirms there is
 * no captured or authorized payment for it. Returns false when a payment exists (or is in flight).
 */
export async function releaseUnpaidOrder(razorpayOrderId: string, reason: string) {
  if (await hasLivePayment(razorpayOrderId)) return false;
  const [cancelled] = await getDb()
    .update(orders)
    .set({ status: "cancelled", paymentStatus: "failed", updatedAt: new Date(), statusHistory: historyEvent("cancelled", reason) })
    .where(and(eq(orders.razorpayOrderId, razorpayOrderId), eq(orders.status, "pending"), ne(orders.paymentStatus, "paid")))
    .returning();
  if (cancelled) await restock(cancelled.items);
  return true;
}

/** Release stock held by online orders left unpaid for more than 30 minutes. Safe to call often. */
export async function sweepAbandonedOnlineOrders() {
  const cutoff = new Date(Date.now() - 30 * 60_000);
  const stale = await getDb()
    .select({ razorpayOrderId: orders.razorpayOrderId })
    .from(orders)
    .where(and(eq(orders.paymentMethod, "online"), eq(orders.status, "pending"), ne(orders.paymentStatus, "paid"), isNotNull(orders.razorpayOrderId), lt(orders.createdAt, cutoff)))
    .limit(10);
  for (const o of stale) {
    try {
      await releaseUnpaidOrder(o.razorpayOrderId!, "Unpaid for 30 minutes; stock released");
    } catch (e) {
      console.error("[razorpay] sweep failed for", o.razorpayOrderId, e);
    }
  }
}

/** Cancel an order that never reached Razorpay (order creation failed there). */
export async function cancelOrderBeforePayment(order: Order, reason: string) {
  const [cancelled] = await getDb()
    .update(orders)
    .set({ status: "cancelled", paymentStatus: "failed", updatedAt: new Date(), statusHistory: historyEvent("cancelled", reason) })
    .where(and(eq(orders.id, order.id), ne(orders.paymentStatus, "paid")))
    .returning();
  if (cancelled) await restock(cancelled.items);
}
