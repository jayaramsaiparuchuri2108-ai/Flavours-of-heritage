import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/policy/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Shipping & Delivery Policy",
  path: "/shipping-delivery-policy",
  description:
    "How Flavours of Heritage packs and ships homemade pickles, podis and sweets across India: dispatch times, delivery estimates, shipping charges and tracking.",
});

export default function Page() {
  return (
    <PolicyPage
      title="Shipping & delivery"
      intro="How and when your jars reach you."
      updated="20 December 2026"
      sections={[
        { heading: "Where we ship", body: ["We deliver to serviceable pincodes across India through trusted courier partners. You can check estimated delivery on any product page using the pincode checker."] },
        { heading: "Processing time", body: ["Every order is packed fresh. Orders are usually dispatched within 1–2 working days. Festive specials and made-to-order items may take up to 3 working days."] },
        { heading: "Delivery timelines", body: [["Andhra Pradesh & Telangana: 2–4 working days", "South India: 3–5 working days", "Rest of India: 5–8 working days", "North-East & remote areas: 7–12 working days"]] },
        { heading: "Shipping charges", body: ["Shipping is free on orders of {freeShipping} and above. A flat fee of {shippingFee} applies to smaller orders. Any applicable charges are shown at checkout before you place the order."] },
        { heading: "Tracking", body: ["Once your order ships, we email you the courier tracking number. You can also check the status anytime on the Track Order page with your order ID."] },
        { heading: "Damaged or leaking parcels", body: ["We pack every jar in leak-proof, food-grade containers. If your parcel arrives damaged, please share an unboxing photo/video on WhatsApp or email within 48 hours of delivery and we will arrange a replacement or refund."] },
      ]}
    />
  );
}
