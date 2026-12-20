import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";

/**
 * Razorpay keys are server-only. RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET must never be
 * imported into client code (this module is "server-only", so a client import fails the build).
 */
function keys() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return keyId && keySecret ? { keyId, keySecret } : null;
}

/** True when online payments can be taken. Without keys the checkout offers Cash on Delivery only. */
export function isRazorpayEnabled() {
  return keys() !== null;
}

/** The public key id the Checkout modal needs (safe to send to the browser). */
export function razorpayKeyId() {
  return keys()?.keyId ?? "";
}

let client: Razorpay | null = null;
export function getRazorpay() {
  const k = keys();
  if (!k) throw new Error("Razorpay is not configured");
  client ??= new Razorpay({ key_id: k.keyId, key_secret: k.keySecret });
  return client;
}

/** Constant-time comparison of two hex digests; false (never throws) on any length mismatch. */
function safeEqualHex(expectedHex: string, receivedHex: string) {
  const a = Buffer.from(expectedHex, "hex");
  const b = Buffer.from(receivedHex.trim(), "hex");
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout success signature: HMAC-SHA256(order_id + "|" + payment_id, key secret). */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const k = keys();
  if (!k || !/^[0-9a-f]+$/i.test(signature)) return false;
  const expected = createHmac("sha256", k.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC-SHA256(raw request body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !signature || !/^[0-9a-f]+$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}

export function isWebhookConfigured() {
  return Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim());
}

/** Whether Razorpay holds a successful (captured) or in-flight (authorized) payment for an order. */
export async function hasLivePayment(razorpayOrderId: string) {
  const res = await getRazorpay().orders.fetchPayments(razorpayOrderId);
  const items = (res as { items?: { status?: string }[] }).items ?? [];
  return items.some((p) => p.status === "captured" || p.status === "authorized");
}
