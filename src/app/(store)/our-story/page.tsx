import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import Image from "next/image";
import Link from "next/link";
import { AnimatedCounter, Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { getCategories, getProducts } from "@/lib/data";

export const metadata: Metadata = pageMetadata({
  title: "Our Story – From an Andhra Kitchen",
  path: "/our-story",
  description:
    "How a grandmother's jaadi of avakaya and a notebook of family recipes became Flavours of Heritage, an FSSAI-registered kitchen making Andhra pickles.",
});

const CHAPTERS = [
  { year: "Roots", title: "Ammamma's jaadi", text: "It starts with the avakaya our grandmother cured in a ceramic jaadi — mustard pounded by hand, mangoes chosen one by one.", image: "/images/products/mango-pickle.jpg" },
  { year: "Recipes", title: "A recipe notebook", text: "Every measure went into a family notebook: gongura for monsoon, karam podis for busy mornings, ariselu for Sankranti.", image: "/images/products/gongura-pickle.jpg" },
  { year: "2024", title: "Flavours of Heritage", text: "We registered Flavours of Heritage with FSSAI and began cooking those recipes in small batches for customers across India.", image: "/images/products/ariselu.jpg" },
  { year: "Today", title: "Still made by hand", text: "Small batches, cold-pressed oils, sun-dried chillies, no preservatives. Every jar is packed to order, the way it always was.", image: "/images/products/nalla-karam.png" },
];

export default async function OurStoryPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-cream">
        <Parallax className="absolute inset-0 -z-10" offset={70}>
          <div className="relative h-[125%] w-full -translate-y-[10%]">
            <Image src="/images/editorial/heritage-jars.png" alt="" fill priority sizes="100vw" className="object-cover opacity-60" />
          </div>
        </Parallax>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/30 via-maroon-ink/60 to-ink" />
        <div className="container-x py-28 sm:py-40">
          <Reveal className="max-w-3xl">
            <p className="eyebrow !text-gold-soft">Our story</p>
            <h1 className="mt-4 font-display text-5xl font-medium leading-[1.02] sm:text-7xl">
              A notebook of recipes, <em className="text-gold-soft">cooked the family way</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-cream/80">Flavours of Heritage is a family kitchen from Andhra Pradesh, bottling the pickles, podis and sweets we grew up on.</p>
          </Reveal>
        </div>
      </section>

      <section className="container-x py-20 sm:py-28">
        <ol className="relative space-y-20 before:absolute before:bottom-0 before:left-4 before:top-0 before:w-px before:bg-line sm:before:left-1/2">
          {CHAPTERS.map((c, i) => (
            <li key={c.year} className="relative grid items-center gap-8 pl-12 sm:grid-cols-2 sm:gap-16 sm:pl-0">
              <span aria-hidden className="absolute left-4 top-2 h-3 w-3 -translate-x-1/2 rounded-full bg-maroon ring-8 ring-cream sm:left-1/2" />
              <Reveal className={i % 2 ? "sm:order-2" : ""}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-[var(--shadow-lift)]">
                  <Image src={c.image} alt="" fill sizes="(min-width:640px) 45vw, 100vw" className="object-cover" />
                </div>
              </Reveal>
              <Reveal delay={0.1} className={i % 2 ? "sm:order-1 sm:text-right" : ""}>
                <p className="font-display text-6xl font-semibold text-gold/80">{c.year}</p>
                <h2 className="mt-2 font-display text-4xl text-ink">{c.title}</h2>
                <p className="mt-4 leading-relaxed text-ink-soft">{c.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-maroon py-20 text-cream">
        <Stagger className="container-x grid grid-cols-2 gap-8 text-center lg:grid-cols-4">
          {[
            { v: products.length, s: "", l: "Recipes in the pantry" },
            { v: categories.length, s: "", l: "Categories" },
            { v: 100, s: "%", l: "Handmade" },
            { v: 0, s: "", l: "Preservatives added" },
          ].map((x) => (
            <StaggerItem key={x.l}>
              <p className="font-display text-6xl font-semibold">
                <AnimatedCounter value={x.v} suffix={x.s} />
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.25em] text-gold-soft">{x.l}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="container-x py-20 text-center">
        <Reveal className="mx-auto max-w-2xl">
          <h2 className="font-display text-5xl">Taste the notebook</h2>
          <p className="mt-4 text-ink-soft">Start with our most-loved jars — avakaya, gongura and nalla karam.</p>
          <Link href="/shop" className="btn-primary mt-8">
            Shop the pantry <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </section>
    </>
  );
}
