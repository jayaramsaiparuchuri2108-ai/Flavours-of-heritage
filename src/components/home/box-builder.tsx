"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Gift, Minus, Plus, RotateCcw, ShoppingBag } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart/cart-context";
import type { Product } from "@/db/schema";
import { cn, formatINR } from "@/lib/utils";

const SLOTS = [
  { x: 50, y: 22 },
  { x: 77, y: 38 },
  { x: 72, y: 70 },
  { x: 42, y: 80 },
  { x: 20, y: 58 },
  { x: 26, y: 28 },
  { x: 50, y: 51 },
];
const MAX_KINDS = SLOTS.length;

function AnimatedPrice({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatINR(v));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { type: "spring", stiffness: 120, damping: 20 });
    return () => c.stop();
  }, [value, mv, reduce]);
  return <motion.span>{text}</motion.span>;
}

export function BoxBuilder({ products }: { products: Product[] }) {
  const { addMany } = useCart();
  const options = useMemo(
    () =>
      products
        .map((p) => ({ p, v: p.variants.find((v) => v.weightGrams === 250 && v.stock > 0) ?? p.variants.find((v) => v.stock > 0) }))
        .filter((o): o is { p: Product; v: NonNullable<typeof o.v> } => !!o.v)
        .slice(0, 10),
    [products],
  );
  const [qty, setQty] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState("");

  const chosen = options.filter((o) => (qty[o.v.id] ?? 0) > 0);
  const total = chosen.reduce((s, o) => s + o.v.price * (qty[o.v.id] ?? 0), 0);
  const jars = chosen.reduce((s, o) => s + (qty[o.v.id] ?? 0), 0);

  const change = (id: number, delta: number) => {
    setNotice("");
    setQty((q) => {
      const cur = q[id] ?? 0;
      const next = Math.max(0, Math.min(6, cur + delta));
      if (cur === 0 && delta > 0 && Object.values(q).filter((n) => n > 0).length >= MAX_KINDS) {
        setNotice(`Your platter holds up to ${MAX_KINDS} different flavours.`);
        return q;
      }
      return { ...q, [id]: next };
    });
  };

  const addBox = () => {
    if (chosen.length === 0) return;
    addMany(
      chosen.map((o) => ({
        item: { productId: o.p.id, variantId: o.v.id, slug: o.p.slug, name: o.p.name, image: o.p.images[0] ?? "", label: o.v.label, price: o.v.price },
        quantity: qty[o.v.id] ?? 1,
      })),
    );
    setQty({});
  };

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
      {/* Platter mockup */}
      <div className="relative mx-auto aspect-square w-full max-w-[520px]">
        <div aria-hidden className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_40%_35%,#8B5A2B_0%,#6B3F1D_60%,#4A2A12_100%)] shadow-[0_50px_90px_-40px_rgba(36,22,18,0.8),inset_0_6px_20px_rgba(255,255,255,0.15)]" />
        <div aria-hidden className="absolute inset-[9%] rounded-full border-2 border-[#C88A2B]/40 bg-[radial-gradient(circle_at_45%_40%,#A0703F_0%,#7A4E26_100%)]" />
        <div aria-hidden className="absolute inset-[9%] rounded-full opacity-30 [background:repeating-radial-gradient(circle_at_50%_50%,transparent_0_9px,rgba(0,0,0,0.18)_10px_11px)]" />

        <AnimatePresence>
          {chosen.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center text-center text-cream/85">
              <Gift className="h-10 w-10 text-gold-soft" aria-hidden />
              <p className="mt-3 max-w-[60%] font-display text-2xl">Tap + to start filling your heritage platter</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {chosen.map((o, i) => {
            const slot = SLOTS[i % SLOTS.length];
            const count = qty[o.v.id] ?? 0;
            return (
              <motion.div
                key={o.v.id}
                layout
                className="absolute h-[24%] w-[24%]"
                style={{ left: `${slot.x}%`, top: `${slot.y}%`, x: "-50%", y: "-50%" }}
                initial={{ scale: 0, y: "-160%", rotate: -30, opacity: 0 }}
                animate={{ scale: 1, y: "-50%", rotate: 0, opacity: 1 }}
                exit={{ scale: 0, opacity: 0, rotate: 20 }}
                transition={{ type: "spring", stiffness: 260, damping: 16 }}
              >
                <div className="relative h-full w-full overflow-hidden rounded-full bg-[#F7EFE5] shadow-[0_14px_24px_-8px_rgba(0,0,0,0.6)] ring-[5px] ring-[#E9D7BF]">
                  {o.p.images[0] && <Image src={o.p.images[0]} alt={o.p.name} fill sizes="130px" className="object-cover" />}
                </div>
                <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} className="absolute -right-1 -top-1 flex h-7 min-w-7 items-center justify-center rounded-full bg-gold px-1.5 text-xs font-bold text-ink shadow">
                  ×{count}
                </motion.span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Picker */}
      <div className="min-w-0">
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {options.map((o) => {
            const count = qty[o.v.id] ?? 0;
            return (
              <li key={o.v.id}>
                <motion.div whileHover={{ y: -2 }} className={cn("flex items-center gap-3 rounded-2xl border bg-ivory p-2.5 transition-colors", count > 0 ? "border-maroon/50 shadow-[var(--shadow-soft)]" : "border-line")}>
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">{o.p.images[0] && <Image src={o.p.images[0]} alt="" fill sizes="56px" className="object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{o.p.name}</span>
                    <span className="text-xs text-ink-muted">
                      {o.v.label} · {formatINR(o.v.price)}
                    </span>
                  </span>
                  <span className="flex items-center gap-1">
                    <button type="button" onClick={() => change(o.v.id, -1)} disabled={count === 0} className="flex h-10 w-10 items-center justify-center rounded-full bg-sand transition sm:h-8 sm:w-8 hover:bg-line disabled:opacity-40" aria-label={`Remove one ${o.p.name}`}>
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold tabular-nums">{count}</span>
                    <button type="button" onClick={() => change(o.v.id, 1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-maroon text-cream sm:h-8 sm:w-8 transition hover:bg-maroon-deep" aria-label={`Add one ${o.p.name}`}>
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </motion.div>
              </li>
            );
          })}
        </ul>
        {notice && (
          <p role="status" className="mt-3 text-sm text-maroon">
            {notice}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink p-5 text-cream">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-gold-soft">
              Your box · {jars} {jars === 1 ? "jar" : "jars"}
            </p>
            <p className="font-display text-4xl font-semibold" aria-live="polite">
              <AnimatedPrice value={total} />
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setQty({})} disabled={jars === 0} className="btn !px-4 text-cream/80 hover:text-cream disabled:opacity-40" aria-label="Clear box">
              <RotateCcw className="h-4 w-4" />
            </button>
            <button type="button" onClick={addBox} disabled={jars === 0} className="btn-gold !px-6">
              <ShoppingBag className="h-4 w-4" /> Add Box to Bag
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
