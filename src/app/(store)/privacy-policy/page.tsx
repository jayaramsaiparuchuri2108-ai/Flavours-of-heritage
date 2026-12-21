import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { PolicyPage } from "@/components/policy/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  path: "/privacy-policy",
  description:
    "How Flavours of Heritage collects, uses and protects your personal information when you browse, create an account or order pickles, podis and sweets.",
});

export default function Page() {
  return (
    <PolicyPage
      title="Privacy policy"
      intro="What we collect, why, and how we protect it."
      updated="20 December 2026"
      sections={[
        { heading: "Information we collect", body: [["Account details: your name and email when you sign up (handled securely by our authentication provider, Clerk).", "Order details: shipping address, phone number and the items you buy.", "Communications: messages you send us and newsletter preferences.", "Basic device data needed to run the site (for example, your bag is stored in your browser)."]] },
        { heading: "How we use it", body: [["To process, ship and support your orders.", "To send order confirmations and status updates by email.", "To send our newsletter if you subscribed — you can unsubscribe anytime.", "To prevent fraud and improve our store."]] },
        { heading: "Sharing", body: ["We never sell your data. We share only what's needed with service providers that help us operate — courier partners, payment processors, email delivery (Resend) and secure hosting/database providers."] },
        { heading: "Your choices", body: ["You can request access to, correction of, or deletion of your personal data by contacting us. You can delete your account from your account settings at any time."] },
        { heading: "Security", body: ["Data is transmitted over HTTPS and stored with reputable providers. No method of transmission is 100% secure, but we take reasonable measures to protect your information."] },
      ]}
    />
  );
}
