"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/utils";
import { useCart } from "./cart-context";

export function FreeShippingProgress({ compact }: { compact?: boolean }) {
  const { subtotal, settings } = useCart();
  const threshold = settings.freeShippingThreshold;
  const pct = Math.min(100, (subtotal / threshold) * 100);
  const remaining = Math.max(0, threshold - subtotal);
  return (
    <div className={compact ? "" : "rounded-2xl bg-sand/70 p-4"}>
      <p className="flex items-center gap-2 text-sm text-ink">
        <Truck className="h-4 w-4 text-maroon" aria-hidden />
        {remaining > 0 ? (
          <span>
            You&apos;re <strong className="text-maroon">{formatINR(remaining)}</strong> away from <strong>free shipping</strong>
          </span>
        ) : (
          <span>
            <strong className="text-leaf">Yay!</strong> Your order ships free.
          </span>
        )}
      </p>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Progress to free shipping">
        <motion.div className="h-full origin-left rounded-full bg-gradient-to-r from-gold to-saffron" initial={false} animate={{ scaleX: pct / 100 }} transition={{ type: "spring", stiffness: 120, damping: 20 }} style={{ width: "100%" }} />
      </div>
    </div>
  );
}

export function CouponInput() {
  const { coupon, couponError, applyCoupon, removeCoupon, discount } = useCart();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (coupon) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-dashed border-gold bg-gold/10 px-3 py-2.5 text-sm">
        <span className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-gold" aria-hidden />
          <strong className="tracking-wider">{coupon.code}</strong>
          {couponError ? <span className="text-xs text-maroon">{couponError}</span> : <span className="text-xs text-leaf">−{formatINR(discount)}</span>}
        </span>
        <button type="button" onClick={removeCoupon} className="text-xs font-semibold text-ink-muted underline hover:text-maroon">
          Remove
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const r = await applyCoupon(code);
        setMsg({ ok: r.ok, text: r.message });
        setBusy(false);
        if (r.ok) setCode("");
      }}
    >
      <label htmlFor="coupon" className="sr-only">
        Coupon code
      </label>
      <div className="flex gap-2">
        <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="input !py-2.5 uppercase tracking-wider" />
        <button type="submit" disabled={busy || !code} className="btn-outline !px-4 !py-2.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
        </button>
      </div>
      {msg && <p className={`mt-1.5 text-xs ${msg.ok ? "text-leaf" : "text-maroon"}`}>{msg.text}</p>}
    </form>
  );
}

export function CartDrawer() {
  const { isOpen, close, items, setQuantity, remove, subtotal, discount, shipping, total, count } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    setTimeout(() => closeRef.current?.focus(), 60);
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [isOpen, close]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close bag" className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={close} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-cream shadow-[-30px_0_60px_-30px_rgba(36,22,18,0.5)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-2xl font-semibold">
                Your Bag <span className="font-sans text-sm font-medium text-ink-muted">({count})</span>
              </h2>
              <button ref={closeRef} type="button" onClick={close} className="rounded-full p-2 hover:bg-sand" aria-label="Close bag">
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-sand">
                  <ShoppingBag className="h-8 w-8 text-maroon" />
                </motion.div>
                <p className="font-display text-2xl">Your bag is waiting to be filled</p>
                <p className="text-sm text-ink-muted">Start with our bestselling avakaya or a jar of nalla karam.</p>
                <Link href="/shop" onClick={close} className="btn-primary mt-2">
                  Explore the pantry
                </Link>
              </div>
            ) : (
              <>
                <div className="px-5 pt-4">
                  <FreeShippingProgress />
                </div>
                <ul className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.variantId}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 40, height: 0, marginTop: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="flex gap-3 rounded-2xl bg-ivory p-3 ring-1 ring-line"
                      >
                        <Link href={`/products/${item.slug}`} onClick={close} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-sand">
                          {item.image && <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{item.name}</p>
                              <p className="text-xs text-ink-muted">{item.label}</p>
                            </div>
                            <button type="button" onClick={() => remove(item.variantId)} className="rounded-full p-1.5 text-ink-muted hover:bg-sand hover:text-maroon" aria-label={`Remove ${item.name}`}>
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <QtyStepper value={item.quantity} onChange={(q) => setQuantity(item.variantId, q)} label={item.name} />
                            <span className="font-semibold text-maroon">{formatINR(item.price * item.quantity)}</span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="space-y-3 border-t border-line bg-ivory px-5 py-4">
                  <CouponInput />
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between text-ink-soft">
                      <dt>Subtotal</dt>
                      <dd>{formatINR(subtotal)}</dd>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-leaf">
                        <dt>Discount</dt>
                        <dd>−{formatINR(discount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between text-ink-soft">
                      <dt>Shipping</dt>
                      <dd>{shipping ? formatINR(shipping) : "Free"}</dd>
                    </div>
                    <div className="flex justify-between pt-1 text-base font-bold">
                      <dt>Total</dt>
                      <dd className="text-maroon">
                        <motion.span key={total} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
                          {formatINR(total)}
                        </motion.span>
                      </dd>
                    </div>
                  </dl>
                  <Link href="/checkout" onClick={close} className="btn-primary w-full !py-3.5 text-base">
                    Checkout securely
                  </Link>
                  <p className="text-center text-[11px] text-ink-muted">COD available · Taxes included</p>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function QtyStepper({ value, onChange, label, min = 0 }: { value: number; onChange: (v: number) => void; label: string; min?: number }) {
  return (
    <div className="inline-flex items-center rounded-full bg-sand p-0.5">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-ivory sm:h-8 sm:w-8" aria-label={`Decrease quantity of ${label}`}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 20} className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-ivory sm:h-8 sm:w-8" aria-label={`Increase quantity of ${label}`}>
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
