import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, readJson } from "@/lib/api";
import { releaseUnpaidOrder } from "@/lib/checkout";
import { isRazorpayEnabled } from "@/lib/razorpay";

const Body = z.object({ razorpay_order_id: z.string().trim().regex(/^order_[A-Za-z0-9]+$/) });

/**
 * The customer closed the payment window. Release the held stock right away, but only if Razorpay
 * shows no captured or in-flight payment for the order (checked server-side, not trusted from here).
 */
export const POST = handle(async (req: Request) => {
  if (!isRazorpayEnabled()) return NextResponse.json({ released: false });
  const b = await readJson(req, Body);
  const released = await releaseUnpaidOrder(b.razorpay_order_id, "Payment window closed without paying; stock released");
  return NextResponse.json({ released });
});
