"use client";

import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useCart } from "@/components/cart/cart-context";
import { SpiceMeter, VariantPills } from "@/components/product/product-bits";
import type { Product } from "@/db/schema";
import { cn, formatINR } from "@/lib/utils";

const SPRING = { stiffness: 120, damping: 20 };

/** Interactive circular turntable: featured jars orbit a heritage platter; the spotlight panel swaps with AnimatePresence. */
export function Turntable({ products }: { products: Product[] }) {
  const items = products.slice(0, 8);
  const n = items.length;
  const step = 360 / Math.max(n, 1);
  const reduce = useReducedMotion();
  const { add } = useCart();
  const [active, setActive] = useState(0);
  const [turns, setTurns] = useState(0); // cumulative steps so rotation always takes the short way
  const [paused, setPaused] = useState(false);
  const [variantId, setVariantId] = useState<number>(items[0]?.variants[0]?.id ?? 0);

  const rotation = useSpring(0, SPRING);
  const counter = useTransform(rotation, (r) => -r);

  useEffect(() => {
    rotation.set(-turns * step);
  }, [turns, step, rotation]);

  const go = useCallback(
    (dir: number) => {
      setTurns((t) => t + dir);
      setActive((a) => (((a + dir) % n) + n) % n);
    },
    [n],
  );

  const goTo = (i: number) => {
    let diff = i - active;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    go(diff);
  };

  useEffect(() => {
    const p = items[active];
    setVariantId(p?.variants.find((v) => v.stock > 0)?.id ?? p?.variants[0]?.id ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (paused || reduce || n < 2) return;
    const t = setInterval(() => go(1), 5200);
    return () => clearInterval(t);
  }, [paused, reduce, go, n]);

  if (n === 0) return null;
  const product = items[active];
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];

  return (
    <div
      className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      {/* Platter */}
      <div className="relative mx-auto aspect-square w-full max-w-[560px]">
        <div aria-hidden className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_50%_40%,#fff_0%,#F3EBE2_55%,#E8DCCF_100%)] shadow-[inset_0_-20px_60px_rgba(122,28,36,0.12),0_40px_80px_-40px_rgba(36,22,18,0.55)]" />
        <div aria-hidden className="absolute inset-[6%] rounded-full border-[10px] border-[#C88A2B]/25" />
        <div aria-hidden className="absolute inset-[17%] rounded-full border border-dashed border-gold/40" />

        <motion.div className="absolute inset-0" style={{ rotate: rotation, willChange: "transform" }}>
          {items.map((p, i) => {
            const angle = (i * step - 90) * (Math.PI / 180);
            const r = 43; // % radius
            const left = 50 + r * Math.cos(angle);
            const top = 50 + r * Math.sin(angle);
            const isActive = i === active;
            return (
              <motion.button
                key={p.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show ${p.name}`}
                aria-current={isActive}
                className="absolute h-[19%] w-[19%] -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ left: `${left}%`, top: `${top}%`, rotate: counter }}
              >
                <motion.span
                  className={cn("relative block h-full w-full overflow-hidden rounded-full bg-ivory ring-4 transition-[box-shadow]", isActive ? "ring-maroon shadow-[0_12px_30px_-8px_rgba(122,28,36,0.6)]" : "ring-ivory shadow-md")}
                  animate={{ scale: isActive ? 1.22 : 0.92 }}
                  transition={{ type: "spring", ...SPRING }}
                >
                  {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="110px" loading="eager" className="object-cover" />}
                </motion.span>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Centre spotlight jar */}
        <div className="absolute inset-[27%] overflow-hidden rounded-full bg-ivory shadow-[0_30px_60px_-25px_rgba(36,22,18,0.6)] ring-8 ring-ivory">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={product.id}
              className="absolute inset-0"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.25, rotate: 12 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85, rotate: -12 }}
              transition={{ type: "spring", ...SPRING }}
            >
              {product.images[0] && <Image src={product.images[0]} alt={product.name} fill sizes="300px" className="object-cover" />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Floating flavour chips */}
        <AnimatePresence mode="popLayout">
          {product.tags.slice(0, 3).map((tag, i) => (
            <motion.span
              key={`${product.id}-${tag}`}
              className="absolute z-10 rounded-full bg-ivory/90 px-3 py-1.5 text-[11px] font-semibold capitalize text-ink shadow-lg ring-1 ring-line backdrop-blur"
              style={{ left: ["2%", "72%", "64%"][i], top: ["58%", "18%", "82%"][i] }}
              initial={{ opacity: 0, y: 12, scale: 0.8 }}
              animate={reduce ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: [0, -6, 0], scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ delay: 0.15 * i, y: { duration: 3 + i, repeat: Infinity, ease: "easeInOut" } }}
            >
              <span className="mr-1 text-saffron">●</span>
              {tag}
            </motion.span>
          ))}
        </AnimatePresence>

        <div className="absolute inset-x-0 -bottom-2 flex justify-center gap-3">
          <button type="button" onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory shadow-md ring-1 ring-line transition hover:bg-maroon hover:text-cream" aria-label="Previous product">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory shadow-md ring-1 ring-line transition hover:bg-maroon hover:text-cream" aria-label="Next product">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Spotlight details */}
      <div aria-live="polite" className="min-h-[380px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: reduce ? 0 : 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -16 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow">
              {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")} · {product.category?.name}
            </p>
            <h3 className="mt-3 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">{product.name}</h3>
            {product.teluguName && <p className="mt-1 text-lg text-gold">{product.teluguName}</p>}
            <p className="mt-5 max-w-lg leading-relaxed text-ink-soft">{product.description || product.shortDescription}</p>
            {product.spiceLevel > 0 && (
              <div className="mt-5">
                <SpiceMeter level={product.spiceLevel} />
              </div>
            )}
            <div className="mt-6">
              <VariantPills variants={product.variants} selectedId={variant?.id ?? 0} onSelect={setVariantId} groupId="turntable" size="lg" />
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={variant?.price} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="font-display text-4xl font-semibold text-maroon">
                  {variant ? formatINR(variant.price) : ""}
                </motion.span>
              </AnimatePresence>
              <button
                type="button"
                disabled={!variant || variant.stock <= 0}
                onClick={() =>
                  variant &&
                  add({ productId: product.id, variantId: variant.id, slug: product.slug, name: product.name, image: product.images[0] ?? "", label: variant.label, price: variant.price })
                }
                className="btn-primary !px-7"
              >
                <ShoppingBag className="h-4 w-4" /> Add to Bag
              </button>
              <Link href={`/products/${product.slug}`} className="text-sm font-semibold text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-maroon">
                View details
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-10 flex gap-1.5" role="tablist" aria-label="Featured products">
          {items.map((p, i) => (
            <button key={p.id} type="button" role="tab" aria-selected={i === active} aria-label={p.name} onClick={() => goTo(i)} className="group py-2">
              <span className={cn("block h-1 rounded-full transition-all duration-500", i === active ? "w-10 bg-maroon" : "w-4 bg-line group-hover:bg-gold")} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
