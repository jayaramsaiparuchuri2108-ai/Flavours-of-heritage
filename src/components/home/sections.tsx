"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Candy, Cookie, Drumstick, Flame, Leaf, Quote, Soup, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/cart-context";
import { AnimatedCounter, Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";
import { ProductCard } from "@/components/product/product-card";
import { RatingStars } from "@/components/product/product-bits";
import type { Category, Product, Review } from "@/db/schema";
import { cn, formatINR } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, intro, align = "center", action }: { eyebrow: string; title: React.ReactNode; intro?: string; align?: "center" | "left"; action?: React.ReactNode }) {
  return (
    <Reveal className={cn("mb-10 sm:mb-14", align === "center" ? "mx-auto max-w-2xl text-center" : "flex flex-wrap items-end justify-between gap-6")}>
      <div className={align === "left" ? "max-w-2xl" : ""}>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 font-display text-4xl font-medium leading-[1.05] text-ink sm:text-5xl">{title}</h2>
        {intro && <p className="mt-4 text-base leading-relaxed text-ink-soft">{intro}</p>}
      </div>
      {action}
    </Reveal>
  );
}

/* ------------------------------ Collections ------------------------------ */

export function CollectionsGrid({ categories }: { categories: (Category & { count: number })[] }) {
  return (
    <Stagger className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[260px] sm:gap-4 lg:grid-cols-4">
      {categories.map((c, i) => (
        <StaggerItem key={c.slug} className={cn(i === 0 && "col-span-2 row-span-2", i === 5 && "col-span-2 lg:col-span-4")}>
          <Link href={`/shop?category=${c.slug}`} className="group relative block h-full overflow-hidden rounded-[1.6rem] bg-sand">
            {c.image && <Image src={c.image} alt="" fill sizes={i === 0 ? "(min-width:1024px) 50vw, 100vw" : i === 5 ? "(min-width:1280px) 1280px, 100vw" : "(min-width:1024px) 25vw, 50vw"} className="object-cover transition duration-[1.2s] ease-out group-hover:scale-110" />}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-cream sm:p-6">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-soft">{c.count} products</p>
                <h3 className={cn("mt-1 text-balance font-display font-semibold leading-[1.1]", i === 0 ? "text-[2.1rem] sm:text-5xl" : "text-[1.35rem] sm:text-[1.7rem]")}>{c.name}</h3>
                {i === 0 && <p className="mt-2 line-clamp-2 max-w-sm text-sm text-cream/80">{c.description}</p>}
              </div>
              <span className={cn("h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream/15 backdrop-blur transition group-hover:rotate-45 group-hover:bg-gold group-hover:text-ink", i === 0 || i === 5 ? "flex" : "hidden sm:flex")}>
                <ArrowUpRight className="h-5 w-5" />
              </span>
            </div>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/* --------------------------- Category shortcuts --------------------------- */

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "veg-pickles": Leaf,
  "non-veg-pickles": Drumstick,
  "karam-podis": Flame,
  "spice-powders": Soup,
  sweets: Candy,
  kharas: Cookie,
};

export function CategoryShortcuts({ categories }: { categories: Category[] }) {
  return (
    <Stagger className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
      <StaggerItem className="shrink-0">
        <ShortcutChip href="/shop" label="All products" Icon={Sparkles} />
      </StaggerItem>
      {categories.slice(0, 5).map((c) => (
        <StaggerItem key={c.slug} className="shrink-0">
          <ShortcutChip href={`/shop?category=${c.slug}`} label={c.name} Icon={ICONS[c.slug] ?? Sparkles} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

function ShortcutChip({ href, label, Icon }: { href: string; label: string; Icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Link href={href} className="group flex min-w-[150px] items-center gap-3 rounded-2xl border border-line bg-ivory px-4 py-3.5 transition hover:-translate-y-0.5 hover:border-maroon/40 hover:shadow-[var(--shadow-soft)]">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-maroon transition group-hover:bg-maroon group-hover:text-cream">
        <Icon className="h-5 w-5" />
      </span>
      <span className="text-sm font-semibold text-ink">{label}</span>
    </Link>
  );
}

/* ------------------------------ Offer ribbon ------------------------------ */

export function OfferRibbon() {
  const { subtotal, settings, hydrated } = useCart();
  const threshold = settings.freeShippingThreshold;
  const pct = hydrated ? Math.min(100, (subtotal / threshold) * 100) : 0;
  const remaining = Math.max(0, threshold - subtotal);
  return (
    <Reveal>
      <div className="relative overflow-hidden rounded-[1.6rem] bg-[linear-gradient(110deg,#7A1C24_0%,#5a1219_45%,#241612_100%)] p-6 text-cream sm:p-8">
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(232,111,36,0.45),transparent_65%)]" />
        <div className="relative grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <p className="eyebrow !text-gold-soft">Today&apos;s offer</p>
            <p className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
              {remaining > 0 && hydrated && subtotal > 0 ? (
                <>
                  Add <span className="text-gold-soft">{formatINR(remaining)}</span> more for free shipping
                </>
              ) : subtotal >= threshold && hydrated ? (
                <>You&apos;ve unlocked free shipping ✦</>
              ) : (
                <>Free shipping on orders above {formatINR(threshold)}</>
              )}
            </p>
            <p className="mt-2 text-sm text-cream/75">Cash on Delivery available · Use WELCOME10 for 10% off your first order.</p>
          </div>
          <div>
            <div className="flex justify-between text-xs font-semibold text-cream/70">
              <span>{formatINR(hydrated ? subtotal : 0)}</span>
              <span>{formatINR(threshold)}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-cream/15">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-gold via-saffron to-gold-soft" initial={{ width: 0 }} whileInView={{ width: `${Math.max(pct, 4)}%` }} viewport={{ once: false }} transition={{ type: "spring", stiffness: 80, damping: 20 }} />
            </div>
            <Link href="/shop" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-soft hover:text-cream">
              Keep shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

/* ------------------------------ Product tabs ------------------------------ */

export function ProductTabs({ bestSellers, newArrivals }: { bestSellers: Product[]; newArrivals: Product[] }) {
  const tabs = [
    { key: "best", label: "Best Sellers", items: bestSellers },
    { key: "new", label: "New Arrivals", items: newArrivals },
  ];
  const [tab, setTab] = useState("best");
  const current = tabs.find((t) => t.key === tab) ?? tabs[0];
  return (
    <div>
      <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">From our kitchen</p>
          <h2 className="mt-3 font-display text-4xl font-medium text-ink sm:text-5xl">Loved by families, made in small batches</h2>
        </div>
        <div role="tablist" aria-label="Product collections" className="inline-flex rounded-full bg-sand p-1">
          {tabs.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} type="button" onClick={() => setTab(t.key)} className={cn("relative rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", tab === t.key ? "text-cream" : "text-ink-soft hover:text-ink")}>
              {tab === t.key && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-maroon" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </Reveal>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {current.items.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} idPrefix={`tab-${tab}`} />
          ))}
        </motion.div>
      </AnimatePresence>
      <div className="mt-10 text-center">
        <Link href="/shop" className="btn-outline">
          View all products <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------- Craft story ------------------------------ */

export function CraftStory({ productCount, categoryCount }: { productCount: number; categoryCount: number }) {
  // Only figures that come from the live catalogue or describe how every jar is made.
  const stats = [
    { value: productCount, suffix: "", label: "Recipes in the pantry" },
    { value: categoryCount, suffix: "", label: "Categories" },
    { value: 100, suffix: "%", label: "Handmade" },
    { value: 0, suffix: "", label: "Preservatives added" },
  ];
  const steps = [
    { n: "01", title: "Sourced at the mandi", text: "Guntur chillies, Rajahmundry mangoes and Godavari gongura — picked by hand each season." },
    { n: "02", title: "Sun-cured & stone-ground", text: "Spices are dried on terraces and ground on stone, never rushed through industrial mills." },
    { n: "03", title: "Packed fresh to order", text: "Small batches, cold-pressed oils and leak-proof jars — sealed the day they ship." },
  ];
  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
      <div className="relative">
        <Parallax className="relative aspect-[4/5] rounded-[2rem]" offset={50}>
          <Image src="/images/editorial/heritage-jars.png" alt="Ceramic jaadis of homemade pickle" fill sizes="(min-width:1024px) 45vw, 100vw" className="scale-[1.15] object-cover" />
        </Parallax>
        <Reveal delay={0.2} className="absolute -bottom-8 right-3 w-40 overflow-hidden rounded-3xl border-[6px] border-cream shadow-[var(--shadow-lift)] sm:-right-4 sm:w-56 lg:-right-8 lg:w-60">
          <div className="relative aspect-square">
            <Image src="/images/editorial/spice-banner.jpg" alt="Freshly ground spice powders" fill sizes="240px" className="object-cover" />
          </div>
        </Reveal>
        <div className="absolute -left-3 top-8 rounded-2xl bg-maroon px-5 py-4 text-cream shadow-xl sm:-left-6">
          <p className="font-display text-3xl font-semibold leading-none">Small batch</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-soft">Packed to order</p>
        </div>
      </div>

      <div className="flex flex-col justify-center">
        <Reveal>
          <p className="eyebrow">The craft</p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-[1.05] sm:text-5xl">
            Slow food, the way <em className="text-maroon">Andhra kitchens</em> always made it.
          </h2>
          <p className="mt-5 leading-relaxed text-ink-soft">
            Flavours of Heritage began with a notebook of recipes from our grandmother&apos;s kitchen. Every jar still follows those pages — the right mango, the right sun, the right
            patience.
          </p>
        </Reveal>
        <Stagger className="mt-8 space-y-5">
          {steps.map((s) => (
            <StaggerItem key={s.n} className="flex gap-5 border-b border-line pb-5 last:border-0">
              <span className="font-display text-3xl font-semibold text-gold">{s.n}</span>
              <div>
                <h3 className="text-lg font-semibold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
        <Stagger className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <StaggerItem key={s.label} className="rounded-2xl bg-ivory p-4 text-center ring-1 ring-line">
              <p className="font-display text-3xl font-semibold text-maroon">
                <AnimatedCounter value={s.value} suffix={s.suffix} />
              </p>
              <p className="mt-1 text-[11px] font-medium leading-tight text-ink-muted">{s.label}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-8">
          <Link href="/our-story" className="btn-primary">
            Read our story <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>
    </div>
  );
}

/* ------------------------------ Testimonials ------------------------------ */

function relativeDate(value: Date | string) {
  const d = new Date(value);
  const days = Math.round((Date.now() - d.getTime()) / 86_400_000);
  const rtf = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
  if (days < 1) return "today";
  if (days < 30) return rtf.format(-days, "day");
  if (days < 365) return rtf.format(-Math.round(days / 30), "month");
  return rtf.format(-Math.round(days / 365), "year");
}

export function Testimonials({ reviews, googleReviewUrl }: { reviews: Review[]; googleReviewUrl?: string }) {
  const cta = googleReviewUrl ? (
    <div className="container-x mt-8 flex justify-center">
      <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-outline">
        <Star className="h-4 w-4 fill-gold text-gold" aria-hidden /> Leave us a review on Google <ArrowUpRight className="h-4 w-4" aria-hidden />
      </a>
    </div>
  ) : null;
  if (reviews.length === 0) return cta;
  // Short lists don't need a marquee; repeat only when there's enough to scroll.
  const marquee = reviews.length >= 3;
  const loop = marquee ? [...reviews, ...reviews] : reviews;
  return (
    <>
      <div className="relative overflow-hidden">
        {marquee && <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-cream to-transparent sm:w-32" />}
        {marquee && <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-cream to-transparent sm:w-32" />}
        <ul className={cn("flex gap-5 py-4", marquee ? "w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:animate-none" : "container-x flex-wrap justify-center")}>
          {loop.map((r, i) => {
            const date = r.publishedAt ?? r.createdAt;
            return (
              <li key={`${r.id}-${i}`} aria-hidden={i >= reviews.length} className={cn("w-[320px] shrink-0 sm:w-[380px]", i >= reviews.length && "motion-reduce:hidden")}>
                <figure className="card flex h-full flex-col p-6">
                  <div className="flex items-center justify-between gap-3">
                    <RatingStars rating={r.rating} />
                    {r.source === "google" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                        <Quote className="h-3 w-3 text-gold" aria-hidden /> Google Review
                      </span>
                    )}
                  </div>
                  {r.comment && <blockquote className="mt-3 line-clamp-6 font-display text-xl leading-snug text-ink">“{r.comment}”</blockquote>}
                  <figcaption className="mt-auto flex items-center gap-3 pt-5">
                    {r.authorPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.authorPhotoUrl} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-maroon font-display text-lg text-cream">{r.name.charAt(0)}</span>
                    )}
                    <span className="min-w-0">
                      {r.authorUrl ? (
                        <a href={r.authorUrl} target="_blank" rel="noopener noreferrer" tabIndex={i >= reviews.length ? -1 : undefined} className="block truncate text-sm font-semibold hover:underline">
                          {r.name}
                        </a>
                      ) : (
                        <span className="block truncate text-sm font-semibold">{r.name}</span>
                      )}
                      <time dateTime={new Date(date).toISOString()} title={new Date(date).toDateString()} suppressHydrationWarning className="text-xs text-ink-muted">
                        {[r.location, relativeDate(date)].filter(Boolean).join(" · ")}
                      </time>
                    </span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
      {cta}
    </>
  );
}
