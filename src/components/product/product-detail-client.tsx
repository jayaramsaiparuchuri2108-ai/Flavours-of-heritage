"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, MapPin, ShoppingBag, Star, Zap } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/cart-context";
import { QtyStepper } from "@/components/cart/cart-drawer";
import type { Product } from "@/db/schema";
import { cn, deliveryEstimate, formatINR } from "@/lib/utils";
import { VariantPills } from "./product-bits";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const list = images.length ? images : ["/images/brand/logo-white-bg.png"];
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {list.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto sm:w-20 sm:flex-col">
          {list.map((src, i) => (
            <button key={src + i} type="button" onClick={() => setActive(i)} aria-label={`View image ${i + 1}`} aria-pressed={i === active} className={cn("relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-sand ring-2 transition sm:w-20", i === active ? "ring-maroon" : "ring-transparent hover:ring-line")}>
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-[1.75rem] bg-sand ring-1 ring-line"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={active} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
            <Image
              src={list[active]}
              alt={`${name} — image ${active + 1}`}
              fill
              priority
              sizes="(min-width:1024px) 45vw, 100vw"
              className="object-cover transition-transform duration-300"
              style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function AddToCartPanel({ product }: { product: Product }) {
  const { add } = useCart();
  const router = useRouter();
  const first = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(first?.id ?? 0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? first;
  const soldOut = !variant || variant.stock <= 0;

  const item = variant && { productId: product.id, variantId: variant.id, slug: product.slug, name: product.name, image: product.images[0] ?? "", label: variant.label, price: variant.price };

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-3">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={variant?.price} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} className="font-display text-5xl font-semibold text-maroon">
            {variant ? formatINR(variant.price * qty) : "—"}
          </motion.span>
        </AnimatePresence>
        {variant?.compareAtPrice && variant.compareAtPrice > variant.price && (
          <span className="mb-2 text-lg text-ink-muted line-through">{formatINR(variant.compareAtPrice * qty)}</span>
        )}
        <span className="mb-2.5 text-xs text-ink-muted">incl. of all taxes</span>
      </div>

      <div>
        <p className="label">Choose pack size</p>
        <VariantPills variants={product.variants} selectedId={variant?.id ?? 0} onSelect={(id) => setVariantId(id)} groupId="pdp" size="lg" />
        {variant && variant.stock > 0 && variant.stock <= 8 && <p className="mt-2 text-xs font-semibold text-saffron">Only {variant.stock} left in this batch</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} onChange={(v) => setQty(Math.max(1, Math.min(v, variant?.stock ?? 1, 20)))} label={product.name} min={1} />
        <button
          type="button"
          disabled={soldOut}
          onClick={() => {
            if (!item) return;
            add(item, qty);
            setAdded(true);
            setTimeout(() => setAdded(false), 1800);
          }}
          className={cn("btn flex-1 !py-3.5 text-[15px]", added ? "bg-leaf text-cream" : "bg-maroon text-cream hover:bg-maroon-deep")}
        >
          {added ? <Check className="h-5 w-5" /> : <ShoppingBag className="h-5 w-5" />}
          {soldOut ? "Sold out" : added ? "Added to bag" : "Add to bag"}
        </button>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => {
            if (!item) return;
            add(item, qty, { silent: true });
            router.push("/checkout");
          }}
          className="btn-gold flex-1 !py-3.5 text-[15px]"
        >
          <Zap className="h-5 w-5" /> Buy now
        </button>
      </div>
    </div>
  );
}

const PIN_KEY = "foh-pincode";

export function PincodeChecker() {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PIN_KEY);
      if (saved) {
        setPin(saved);
        setResult(deliveryEstimate(saved));
      }
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const r = deliveryEstimate(pin.trim());
        setResult(r);
        if (r.ok) {
          try {
            localStorage.setItem(PIN_KEY, pin.trim());
          } catch {
            /* ignore */
          }
        }
      }}
      className="rounded-2xl bg-ivory p-4 ring-1 ring-line"
    >
      <label htmlFor="pincode" className="flex items-center gap-2 text-sm font-semibold">
        <MapPin className="h-4 w-4 text-maroon" aria-hidden /> Check delivery
      </label>
      <div className="mt-3 flex gap-2">
        <input id="pincode" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Enter pincode" className="input !py-2.5" />
        <button type="submit" className="btn-outline !px-5 !py-2.5">
          Check
        </button>
      </div>
      {result && (
        <p role="status" className={cn("mt-2 text-sm", result.ok ? "text-leaf" : "text-maroon")}>
          {result.message}
          {result.ok && " · COD available"}
        </p>
      )}
    </form>
  );
}

export function ReviewForm({ productId, signedIn }: { productId: number; signedIn: boolean }) {
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [location, setLocation] = useState("");
  const [state, setState] = useState<{ busy: boolean; msg?: string; ok?: boolean }>({ busy: false });

  if (!signedIn) {
    return (
      <div className="rounded-2xl bg-sand/70 p-5 text-sm text-ink-soft">
        <a href="/sign-in" className="font-semibold text-maroon underline">
          Sign in
        </a>{" "}
        to share your review of this jar.
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ busy: true });
        try {
          const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, rating, comment, location }) });
          const data = (await res.json()) as { message?: string; error?: string };
          if (!res.ok) throw new Error(data.error);
          setState({ busy: false, ok: true, msg: data.message });
          setComment("");
        } catch (err) {
          setState({ busy: false, ok: false, msg: err instanceof Error && err.message ? err.message : "Couldn't submit your review." });
        }
      }}
      className="card space-y-4 p-5"
    >
      <p className="font-display text-2xl">Write a review</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} className="p-0.5">
            <Star className={cn("h-7 w-7 transition", n <= (hover || rating) ? "fill-gold text-gold" : "text-line")} />
          </button>
        ))}
      </div>
      <div>
        <label htmlFor="review-comment" className="label">
          Your review
        </label>
        <textarea id="review-comment" required minLength={10} rows={4} value={comment} onChange={(e) => setComment(e.target.value)} className="input" placeholder="How did it taste? What did you pair it with?" />
      </div>
      <div>
        <label htmlFor="review-location" className="label">
          City (optional)
        </label>
        <input id="review-location" value={location} onChange={(e) => setLocation(e.target.value)} className="input" placeholder="Hyderabad" />
      </div>
      <button type="submit" disabled={state.busy} className="btn-primary">
        {state.busy && <Loader2 className="h-4 w-4 animate-spin" />} Submit review
      </button>
      {state.msg && <p className={cn("text-sm", state.ok ? "text-leaf" : "text-maroon")}>{state.msg}</p>}
    </form>
  );
}
