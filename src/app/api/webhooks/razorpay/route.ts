import { NextResponse } from "next/server";
import { markOrderPaid, markPaymentFailed } from "@/lib/checkout";
import { isWebhookConfigured, verifyWebhookSignature } from "@/lib/razorpay";

type PaymentEntity = { id: string; order_id?: string | null; status?: string; error_description?: string | null };
type WebhookEvent = {
  event: string;
  payload: { payment?: { entity: PaymentEntity }; order?: { entity: { id: string } } };
};

/**
 * Razorpay → us. Backstop for when the browser never reached /verify (closed tab, lost network).
 * The signature is checked against the exact raw body before anything is parsed or trusted.
 */
export async function POST(req: Request) {
  if (!isWebhookConfigured()) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw) as WebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const payment = event.payload.payment?.entity;
  try {
    switch (event.event) {
      case "payment.captured":
        if (payment?.order_id) await markOrderPaid(payment.order_id, payment.id, "webhook");
        break;
      case "order.paid": {
        const orderId = event.payload.order?.entity.id ?? payment?.order_id;
        if (orderId && payment?.id) await markOrderPaid(orderId, payment.id, "webhook");
        break;
      }
      case "payment.failed":
        if (payment?.order_id) await markPaymentFailed(payment.order_id, payment.error_description || "declined");
        break;
      default:
        break; // Other events are acknowledged and ignored.
    }
  } catch (e) {
    // A 5xx makes Razorpay retry later, which is what we want for a transient DB error.
    console.error("[razorpay] webhook handling failed", event.event, e);
    return NextResponse.json({ error: "Temporary failure" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
