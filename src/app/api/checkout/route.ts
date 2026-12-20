import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { coupons, orders, productVariants, products, type OrderItem } from "@/db/schema";
import { handle, jsonError, readJson } from "@/lib/api";
import { getCurrentUser, primaryEmail } from "@/lib/auth";
import { revalidateStore } from "@/lib/cache";
import { getSettings } from "@/lib/data";
import { adminNewOrderEmail, orderConfirmationEmail, sendEmail } from "@/lib/email";
import { evaluateCoupon, generateOrderNumber } from "@/lib/utils";

const Body = z.object({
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

function normalisePhone(p: string) {
  const digits = p.replace(/\D/g, "").slice(-10);
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export const POST = handle(async (req: Request) => {
  const body = await readJson(req, Body);
  const db = getDb();
  const settings = await getSettings();
  const user = await getCurrentUser();

  if (body.paymentMethod === "cod" && !settings.codEnabled) return jsonError("Cash on Delivery is currently unavailable.", 422);

  // Merge duplicate lines
  const qtyByVariant = new Map<number, number>();
  for (const i of body.items) qtyByVariant.set(i.variantId, (qtyByVariant.get(i.variantId) ?? 0) + i.quantity);
  // Never silently change what the customer asked for: reject instead of clamping.
  if ([...qtyByVariant.values()].some((q) => q > 20)) {
    return jsonError("You can order up to 20 of each pack size. For bulk orders, please contact us on WhatsApp.", 422);
  }
  const variantIds = [...qtyByVariant.keys()];

  // Re-price everything from the database — never trust client prices
  const rows = await db
    .select({ variant: productVariants, product: products })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(inArray(productVariants.id, variantIds));

  if (rows.length !== variantIds.length) return jsonError("Some items in your bag are no longer available. Please review your bag.", 409);

  const items: OrderItem[] = [];
  for (const { variant, product } of rows) {
    const quantity = qtyByVariant.get(variant.id)!;
    if (!product.isActive) return jsonError(`${product.name} is no longer available.`, 409);
    if (variant.stock < quantity) return jsonError(`Only ${variant.stock} left of ${product.name} (${variant.label}).`, 409);
    items.push({ productId: product.id, variantId: variant.id, slug: product.slug, name: product.name, label: variant.label, image: product.images[0] ?? "", price: variant.price, quantity, sku: variant.sku });
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  let discount = 0;
  let couponId: number | null = null;
  let couponCode: string | null = null;
  if (body.couponCode) {
    const coupon = await db.query.coupons.findFirst({ where: eq(coupons.code, body.couponCode.toUpperCase()) });
    if (!coupon) return jsonError("That coupon code doesn't exist.", 422);
    const r = evaluateCoupon(coupon, subtotal);
    if ("error" in r) return jsonError(r.error, 422);
    discount = r.discount;
    couponId = coupon.id;
    couponCode = coupon.code;
  }

  const shippingFee = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const codFee = body.paymentMethod === "cod" ? settings.codFee : 0;
  const total = Math.max(0, subtotal - discount + shippingFee + codFee);

  // Reserve stock atomically per variant; roll back on any failure.
  const reserved: { id: number; qty: number }[] = [];
  for (const item of items) {
    const updated = await db
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
      .where(and(eq(productVariants.id, item.variantId), gte(productVariants.stock, item.quantity)))
      .returning({ id: productVariants.id });
    if (updated.length === 0) {
      for (const r of reserved) {
        await db.update(productVariants).set({ stock: sql`${productVariants.stock} + ${r.qty}` }).where(eq(productVariants.id, r.id));
      }
      return jsonError(`${item.name} (${item.label}) just sold out. Please update your bag.`, 409);
    }
    reserved.push({ id: item.variantId, qty: item.quantity });
  }

  const now = new Date().toISOString();
  let order;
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
            statusHistory: [{ status: "pending", at: now, note: "Order placed" }],
          })
          .returning();
      } catch (e) {
        if (++attempt >= 3) throw e; // retry on rare order-number collisions
      }
    }
  } catch (e) {
    for (const r of reserved) {
      await db.update(productVariants).set({ stock: sql`${productVariants.stock} + ${r.qty}` }).where(eq(productVariants.id, r.id));
    }
    throw e;
  }

  // Independent bookkeeping updates — run them together instead of one round-trip each.
  await Promise.all([
    couponId ? db.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(eq(coupons.id, couponId)) : null,
    ...items.map((item) => db.update(products).set({ popularity: sql`${products.popularity} + ${item.quantity}` }).where(eq(products.id, item.productId))),
  ]);
  // Stock changed: let shop pages show the new availability right away.
  revalidateStore(["catalog"]);

  // Emails are best-effort — the order is already saved.
  const confirmation = orderConfirmationEmail(order);
  const adminTo = process.env.ADMIN_NOTIFY_EMAIL || settings.supportEmail;
  const adminMail = adminNewOrderEmail(order);
  await Promise.allSettled([
    sendEmail({ to: order.email, subject: confirmation.subject, html: confirmation.html, replyTo: settings.supportEmail }),
    adminTo ? sendEmail({ to: adminTo, subject: adminMail.subject, html: adminMail.html, replyTo: order.email }) : Promise.resolve(),
  ]);

  return NextResponse.json({ orderNumber: order.orderNumber, total: order.total, signedInEmail: primaryEmail(user) });
});
