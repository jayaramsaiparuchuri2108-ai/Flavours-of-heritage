import { HandHeart, Leaf, Sun, Truck } from "lucide-react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";

export const metadata: Metadata = pageMetadata({
  title: "About Us – How We Make Every Jar",
  path: "/about",
  description:
    "Meet the home cooks behind Flavours of Heritage: sun-cured Andhra pickles and podis made with cold-pressed oils, rock salt and no preservatives.",
});

const VALUES = [
  { Icon: Sun, title: "Sun-cured, slow-made", text: "Mangoes, lemons and chillies are cured under the Andhra sun — never rushed with shortcuts." },
  { Icon: Leaf, title: "Clean ingredients", text: "Cold-pressed gingelly and groundnut oils, rock salt, no artificial colour, no preservatives." },
  { Icon: HandHeart, title: "Women-led kitchen", text: "Our batches are made by a small team of home cooks who've made these recipes all their lives." },
  { Icon: Truck, title: "Packed to order", text: "We pack fresh for every order in leak-proof, food-grade jars and ship across India." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About us" title="A small kitchen with a big family" intro="We make the food we grew up with — honestly, in small batches, and with the same care our grandmothers did." />
      <section className="container-x grid items-center gap-12 py-20 lg:grid-cols-2">
        <Reveal>
          <div className="relative aspect-[5/4] overflow-hidden rounded-[2rem] shadow-[var(--shadow-lift)]">
            <Image src="/images/editorial/spice-banner.jpg" alt="Freshly ground spices in brass bowls" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </Reveal>
        <Reveal delay={0.1} className="prose-heritage">
          <h2 className="!mt-0 font-display">Pickles · Karampodi · Sweets · Khara</h2>
          <p>Flavours of Heritage is a homegrown Andhra brand. We cook everything in our own kitchen — from fiery Guntur-style avakaya and garlicky gongura to stone-ground karam podis, festive ariselu and crunchy karappusa.</p>
          <p>Our promise is simple: food that tastes like it came from home. That means the right produce in the right season, slow methods, and absolutely nothing you wouldn&apos;t use in your own kitchen.</p>
          <p>
            Have a question or a bulk/gifting order? <Link href="/contact">Get in touch</Link> — we reply to every message.
          </p>
        </Reveal>
      </section>
      <section className="bg-ivory py-20">
        <Stagger className="container-x grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ Icon, title, text }) => (
            <StaggerItem key={title} className="card p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-maroon text-cream">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-display text-2xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </>
  );
}
