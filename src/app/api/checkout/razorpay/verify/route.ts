import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, jsonError, readJson } from "@/lib/api";
import { markOrderPaid } from "@/lib/checkout";
import { isRazorpayEnabled, verifyPaymentSignature } from "@/lib/razorpay";

const Body = z.object({
  razorpay_order_id: z.string().trim().min(1).max(64),
  razorpay_payment_id: z.string().trim().min(1).max(64),
  razorpay_signature: z.string().trim().min(1).max(256),
});

/** Called by the Checkout modal on success. The order is marked paid only if the signature checks out. */
export const POST = handle(async (req: Request) => {
  if (!isRazorpayEnabled()) return jsonError("Online payment is unavailable right now.", 503);
  const b = await readJson(req, Body);
  if (!verifyPaymentSignature(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) {
    return jsonError("We couldn't verify this payment. If money was deducted, it will be confirmed automatically or refunded — please contact us with your order number.", 400);
  }
  const order = await markOrderPaid(b.razorpay_order_id, b.razorpay_payment_id, "checkout");
  if (!order) return jsonError("Order not found for this payment. Please contact us.", 404);
  return NextResponse.json({ orderNumber: order.orderNumber, total: order.total, paid: order.paymentStatus === "paid" });
});
