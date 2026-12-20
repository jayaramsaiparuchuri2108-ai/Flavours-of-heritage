import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import type { StoreSettingsData } from "@/db/schema";
import { fssaiNumber } from "@/lib/compliance";
import { NewsletterForm } from "./newsletter-form";
import { WhatsAppIcon } from "./whatsapp-fab";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All products" },
      { href: "/shop?category=veg-pickles", label: "Veg pickles" },
      { href: "/shop?category=non-veg-pickles", label: "Non-veg pickles" },
      { href: "/shop?category=karam-podis", label: "Karam podis" },
      { href: "/shop?category=sweets", label: "Sweets" },
      { href: "/shop?category=kharas", label: "Kharas & snacks" },
    ],
  },
  {
    title: "Heritage",
    links: [
      { href: "/our-story", label: "Our story" },
      { href: "/about", label: "About us" },
      { href: "/recipes", label: "Recipes" },
      { href: "/earn-with-fun", label: "Spin & Win" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/track-order", label: "Track your order" },
      { href: "/orders", label: "My orders" },
      { href: "/shipping-delivery-policy", label: "Shipping & delivery" },
      { href: "/cancellation-refund-policy", label: "Cancellation & refunds" },
      { href: "/privacy-policy", label: "Privacy policy" },
      { href: "/terms-and-conditions", label: "Terms & conditions" },
    ],
  },
];

export function SiteFooter({ settings }: { settings: StoreSettingsData }) {
  const wa = settings.whatsappNumber.replace(/\D/g, "");
  return (
    <footer className="relative mt-24 overflow-hidden bg-maroon text-cream">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(232,111,36,0.28),transparent_65%)]" />
      <div className="container-x relative">
        <div className="grid gap-10 border-b border-cream/15 py-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-gold-soft">The Heritage Letter</p>
            <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Seasonal batches, family recipes &amp; first dibs on festive sweets.</h2>
          </div>
          <NewsletterForm />
        </div>

        <div className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-3">
              <LogoMark size={56} />
              <div>
                <p className="font-display text-2xl font-semibold">Flavours of Heritage</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-soft">Pickles · Karampodi · Sweets · Khara</p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/75">
              Small-batch Andhra pantry foods made the slow way — sun-cured, stone-ground and packed fresh to order.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-cream/85">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-gold-soft" aria-hidden />
                <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="hover:text-gold-soft">
                  {settings.supportPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-gold-soft" aria-hidden />
                <a href={`mailto:${settings.supportEmail}`} className="hover:text-gold-soft">
                  {settings.supportEmail}
                </a>
              </li>
              {wa && (
                <li className="flex items-center gap-2.5">
                  <WhatsAppIcon className="h-4 w-4 text-gold-soft" />
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="hover:text-gold-soft">
                    Order on WhatsApp
                  </a>
                </li>
              )}
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-gold-soft" aria-hidden />
                Andhra Pradesh, India · Ships pan-India
              </li>
            </ul>
            <p className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-cream/10 px-3.5 py-2.5 text-sm ring-1 ring-cream/20">
              <ShieldCheck className="h-5 w-5 shrink-0 text-gold-soft" aria-hidden />
              <span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-soft">FSSAI registered</span>
                <span className="font-semibold tracking-wide">Reg. No. {fssaiNumber(settings.business?.fssai)}</span>
              </span>
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-soft">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-cream/80 transition hover:text-cream hover:underline hover:underline-offset-4">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-cream/15 pb-20 pt-6 text-xs text-cream/60 sm:flex-row sm:pb-6">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {settings.business?.legalName || settings.business?.brandName || "Flavours of Heritage"}. All rights reserved.
            {settings.business?.gstin && <span className="block sm:inline sm:before:mx-2 sm:before:content-['·']">GSTIN {settings.business.gstin}</span>}
          </p>
          <p className="text-center sm:text-right">
            Cash on Delivery · UPI · Cards · Free shipping above ₹{settings.freeShippingThreshold}
            {/* Required attribution for the CC BY-SA 4.0 category photo. */}
            <span className="mt-1 block text-[10px] text-cream/40">
              Snacks photo:{" "}
              <a href="https://commons.wikimedia.org/wiki/File:Chakkuli_snack.jpg" target="_blank" rel="noopener noreferrer" className="underline hover:text-cream/70">
                Shammisuneel
              </a>
              , cropped,{" "}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer license" className="underline hover:text-cream/70">
                CC BY-SA 4.0
              </a>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
