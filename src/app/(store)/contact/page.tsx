import { Clock, Mail, Phone } from "lucide-react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { ContactForm } from "@/components/layout/contact-form";
import { PageHero } from "@/components/layout/page-hero";
import { WhatsAppIcon } from "@/components/layout/whatsapp-fab";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = pageMetadata({
  title: "Contact Us – Orders, Gifting & Help",
  path: "/contact",
  description:
    "Questions about an order, bulk gifting or our pickles and podis? Reach Flavours of Heritage on WhatsApp, phone or email, Monday to Saturday, 9am to 8pm IST.",
});

export default async function ContactPage() {
  const s = await getSettings();
  const wa = s.whatsappNumber.replace(/\D/g, "");
  const cards = [
    { Icon: Phone, title: "Call us", value: s.supportPhone, href: `tel:${s.supportPhone.replace(/\s/g, "")}` },
    { Icon: Mail, title: "Email", value: s.supportEmail, href: `mailto:${s.supportEmail}` },
    ...(wa ? [{ Icon: WhatsAppIcon, title: "WhatsApp", value: "Chat with us", href: `https://wa.me/${wa}` }] : []),
    { Icon: Clock, title: "Hours", value: "Mon–Sat · 9am – 8pm IST", href: "" },
  ];
  return (
    <>
      <PageHero eyebrow="We'd love to hear from you" title="Contact us" intro="Bulk orders, festive gifting, feedback, or just a recipe question — write to us and a real person will reply." />
      <section className="container-x grid gap-10 py-16 lg:grid-cols-[1fr_1.3fr]">
        <ul className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {cards.map(({ Icon, title, value, href }) => (
            <li key={title} className="card flex items-center gap-4 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sand text-maroon">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">{title}</span>
                {href ? (
                  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="font-semibold text-ink hover:text-maroon">
                    {value}
                  </a>
                ) : (
                  <span className="font-semibold text-ink">{value}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <ContactForm />
      </section>
    </>
  );
}
