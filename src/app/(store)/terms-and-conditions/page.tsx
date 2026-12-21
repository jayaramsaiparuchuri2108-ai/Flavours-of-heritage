import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/policy/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Terms & Conditions",
  path: "/terms-and-conditions",
  description:
    "The terms that apply when you use the Flavours of Heritage website and order our homemade Andhra pickles, podis and sweets, including payments and delivery.",
});

export default function Page() {
  return (
    <PolicyPage
      title="Terms & conditions"
      intro="The rules for using flavoursofheritage.com and ordering from us."
      updated="20 December 2026"
      sections={[
        { heading: "About these terms", body: ["By using this website or placing an order you agree to these terms. Please read them along with our shipping, refund and privacy policies."] },
        { heading: "Products", body: ["Our products are handmade in small batches, so colour, texture and spice can vary slightly between batches. Product images are representative. Please read ingredient lists carefully if you have allergies — our kitchen handles peanuts, sesame, mustard and dairy."] },
        { heading: "Pricing & payment", body: ["All prices are in Indian Rupees and inclusive of applicable taxes. We may change prices without notice, but the price at the time you place your order applies. We accept Cash on Delivery and online payments where available."] },
        { heading: "Coupons & Spin & Win", body: ["Coupons are subject to their stated minimum order, expiry and usage limits, cannot be combined unless stated, and have no cash value. Spin & Win is limited to one spin per account per day; we may withdraw rewards obtained through misuse."] },
        { heading: "Orders", body: ["We may cancel orders that cannot be fulfilled (for example, if an item goes out of stock or the address is unserviceable). If this happens, any payment will be refunded in full."] },
        { heading: "Liability", body: ["To the extent permitted by law, our liability for any order is limited to the amount paid for that order."] },
        { heading: "Governing law", body: ["These terms are governed by the laws of India, and courts in Andhra Pradesh shall have jurisdiction."] },
      ]}
    />
  );
}
