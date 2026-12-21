import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/policy/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Cancellation & Refund Policy",
  path: "/cancellation-refund-policy",
  description:
    "How to cancel a Flavours of Heritage order, what can be returned, and how refunds work for prepaid and Cash on Delivery orders within 5 to 7 working days.",
});

export default function Page() {
  return (
    <PolicyPage
      title="Cancellation & refunds"
      intro="Our promise if something isn't right."
      updated="20 December 2026"
      sections={[
        { heading: "Cancelling an order", body: ["You can cancel an order yourself from My Orders while its status is Pending or Confirmed. Once an order is Packed or Shipped it can no longer be cancelled online — please contact us and we'll do our best to help."] },
        { heading: "Returns", body: ["Because our products are perishable food items, we can't accept returns of opened or used products. If you receive a wrong, damaged, leaking or spoiled item, report it within 48 hours of delivery with photos and we will replace it or refund you."] },
        { heading: "Refunds", body: [["Prepaid orders: refunded to the original payment method within 5–7 working days of approval.", "Cash on Delivery orders: refunded by UPI or bank transfer within 5–7 working days of approval.", "Coupons used on a cancelled order are restored where possible."]] },
        { heading: "Non-delivery", body: ["If a shipment is returned to us because the address was incorrect or the parcel was refused, shipping charges may be deducted from any refund."] },
      ]}
    />
  );
}
