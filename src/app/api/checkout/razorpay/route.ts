import { after, NextResponse } from "next/server";
import { handle, jsonError, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { attachRazorpayOrder, CheckoutBody, CheckoutError, cancelOrderBeforePayment, createPendingOrder, sweepAbandonedOnlineOrders } from "@/lib/checkout";
import { getRazorpay, isRazorpayEnabled, razorpayKeyId } from "@/lib/razorpay";

/**
 * Start an online payment: price the bag on the server, save a pending order, create the matching
 * Razorpay order (amount in paise) and return what the Checkout modal needs.
 */
export const POST = handle(async (req: Request) => {
  if (!isRazorpayEnabled()) return jsonError("Online payment is unavailable right now. Please choose Cash on Delivery.", 503);
  const body = { ...(await readJson(req, CheckoutBody)), paymentMethod: "online" as const };
  const user = await getCurrentUser();

  let order;
  try {
    order = await createPendingOrder(body, user);
  } catch (e) {
    if (e instanceof CheckoutError) return jsonError(e.message, e.status);
    throw e;
  }

  // Razorpay's minimum charge is ₹1.
  if (order.total < 1) {
    await cancelOrderBeforePayment(order, "Total below the online payment minimum");
    return jsonError("This order total is too low to pay online. Please choose Cash on Delivery.", 422);
  }

  let rzpOrder;
  try {
    rzpOrder = await getRazorpay().orders.create({
      amount: Math.round(order.total * 100),
      currency: "INR",
      receipt: order.orderNumber,
      notes: { orderNumber: order.orderNumber, orderId: String(order.id) },
    });
  } catch (e) {
    console.error("[razorpay] order create failed", e);
    await cancelOrderBeforePayment(order, "Could not start online payment");
    return jsonError("We couldn't start the online payment. Please try again or choose Cash on Delivery.", 502);
  }
  await attachRazorpayOrder(order.id, rzpOrder.id);

  // Housekeeping after the response: free stock held by other abandoned online checkouts.
  after(() => sweepAbandonedOnlineOrders().catch((e) => console.error("[razorpay] sweep", e)));

  return NextResponse.json({
    keyId: razorpayKeyId(),
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    orderNumber: order.orderNumber,
    total: order.total,
    prefill: { name: order.customerName, email: order.email, contact: order.phone.replace(/\s/g, "") },
  });
});
