import { NextResponse } from "next/server";
import { handle, jsonError, readJson } from "@/lib/api";
import { getCurrentUser, primaryEmail } from "@/lib/auth";
import { CheckoutBody, CheckoutError, completeOrder, createPendingOrder } from "@/lib/checkout";

/** Cash on Delivery orders. Online payments go through /api/checkout/razorpay. */
export const POST = handle(async (req: Request) => {
  const body = await readJson(req, CheckoutBody);
  if (body.paymentMethod !== "cod") return jsonError("Online payments are taken through secure Razorpay checkout. Please try again.", 422);
  const user = await getCurrentUser();
  try {
    const order = await createPendingOrder(body, user);
    await completeOrder(order);
    return NextResponse.json({ orderNumber: order.orderNumber, total: order.total, signedInEmail: primaryEmail(user) });
  } catch (e) {
    if (e instanceof CheckoutError) return jsonError(e.message, e.status);
    throw e;
  }
});
