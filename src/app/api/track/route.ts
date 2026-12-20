import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { handle, jsonError } from "@/lib/api";

export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  const orderNumber = url.searchParams.get("order")?.trim().toUpperCase() ?? "";
  const contact = url.searchParams.get("contact")?.trim().toLowerCase() ?? "";
  if (!orderNumber || !contact) return jsonError("Enter your order ID and the email or phone used at checkout.", 422);

  const order = await getDb().query.orders.findFirst({ where: eq(orders.orderNumber, orderNumber) });
  const digits = contact.replace(/\D/g, "").slice(-10);
  const matches = order && (order.email === contact || (digits.length === 10 && order.phone.replace(/\D/g, "").endsWith(digits)));
  if (!order || !matches) return jsonError("We couldn't find an order with those details. Please check and try again.", 404);

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      createdAt: order.createdAt,
      total: order.total,
      paymentMethod: order.paymentMethod,
      trackingNumber: order.trackingNumber,
      courier: order.courier,
      city: order.city,
      items: order.items.map((i) => ({ name: i.name, label: i.label, quantity: i.quantity, image: i.image })),
      history: order.statusHistory,
    },
  });
});
