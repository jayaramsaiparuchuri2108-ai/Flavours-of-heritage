import type { Metadata } from "next";
import { NOINDEX } from "@/lib/metadata";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getCurrentUser, primaryEmail } from "@/lib/auth";
import { isRazorpayEnabled } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Checkout", robots: NOINDEX };

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  const prefill = {
    name: [user?.firstName, user?.lastName].filter(Boolean).join(" "),
    email: primaryEmail(user) ?? "",
  };
  return (
    <div className="container-x py-12 sm:py-16">
      <p className="eyebrow">Secure checkout</p>
      <h1 className="mb-10 mt-2 font-display text-5xl">Almost there</h1>
      <CheckoutForm prefill={prefill} onlinePaymentsEnabled={isRazorpayEnabled()} />
    </div>
  );
}
