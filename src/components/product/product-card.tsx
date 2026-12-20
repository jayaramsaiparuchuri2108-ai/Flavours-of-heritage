"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/cart-context";
import type { Product } from "@/db/schema";
import { cn, formatINR } from "@/lib/utils";
import { RatingStars, SpiceMeter, VariantPills } from "./product-bits";

export function ProductCard({ product, priority, idPrefix = "card" }: { product: Product; priority?: boolean; idPrefix?: string }) {
  const { add } = useCart();
  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState<number>(firstInStock?.id ?? 0);
  const [added, setAdded] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? firstInStock;
  const soldOut = !variant || variant.stock <= 0;
  const image = product.images[0] ?? "";
  const hoverImage = product.images[1];

  const addToCart = () => {
    if (!variant || soldOut) return;
    add({ productId: product.id, variantId: variant.id, slug: product.slug, name: product.name, image, label: variant.label, price: variant.price });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const savings = variant?.compareAtPrice && variant.compareAtPrice > variant.price ? Math.round(((variant.compareAtPrice - variant.price) / variant.compareAtPrice) * 100) : 0;

  return (
    // CSS hover lift (GPU transform) instead of a JS spring per card — grids hold dozens of these.
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-line bg-ivory shadow-[var(--shadow-soft)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift)]">
      <Link href={`/products/${product.slug}`} className="relative block aspect-square overflow-hidden bg-sand" aria-label={product.name}>
        {image && (
          <Image
            src={image}
            alt={product.name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
            className={cn("object-cover transition duration-700 ease-out group-hover:scale-[1.06]", hoverImage && "group-hover:opacity-0")}
          />
        )}
        {hoverImage && <Image src={hoverImage} alt="" fill sizes="(min-width: 1280px) 300px, 50vw" className="scale-105 object-cover opacity-0 transition duration-700 group-hover:scale-100 group-hover:opacity-100" />}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isBestseller && <span className="rounded-full bg-maroon px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cream">Bestseller</span>}
          {product.isNewArrival && <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">New</span>}
        </div>
        {savings > 0 && <span className="absolute right-3 top-3 rounded-full bg-ivory/90 px-2.5 py-1 text-[10px] font-bold text-leaf backdrop-blur">Save {savings}%</span>}
        {soldOut && <span className="absolute inset-x-3 bottom-3 rounded-full bg-ink/80 py-1.5 text-center text-xs font-semibold text-cream">Sold out</span>}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold">{product.category?.name}</p>
          {product.spiceLevel > 0 && <SpiceMeter level={product.spiceLevel} showLabel={false} />}
        </div>
        <Link href={`/products/${product.slug}`} className="mt-1.5">
          <h3 className="font-display text-[1.35rem] font-semibold leading-tight text-ink transition group-hover:text-maroon">{product.name}</h3>
        </Link>
        {product.teluguName && <p className="mt-0.5 text-xs text-ink-muted">{product.teluguName}</p>}
        {product.reviewCount > 0 && (
          <div className="mt-2">
            <RatingStars rating={product.rating} count={product.reviewCount} />
          </div>
        )}

        <div className="mt-4">
          <VariantPills variants={product.variants} selectedId={variant?.id ?? 0} onSelect={setVariantId} groupId={`${idPrefix}-${product.id}`} />
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 pt-1">
          <div className="leading-none">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={variant?.price} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} className="block text-xl font-bold text-maroon">
                {variant ? formatINR(variant.price) : "—"}
              </motion.span>
            </AnimatePresence>
            {variant?.compareAtPrice && variant.compareAtPrice > variant.price ? <span className="text-xs text-ink-muted line-through">{formatINR(variant.compareAtPrice)}</span> : <span className="text-xs text-ink-muted">{variant?.label}</span>}
          </div>
        </div>

        <button
          type="button"
          onClick={addToCart}
          disabled={soldOut}
          className={cn(
            "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-[12.5px] font-bold uppercase tracking-[0.14em] transition active:scale-[0.98]",
            added ? "bg-leaf text-cream" : "bg-ink text-cream hover:bg-maroon",
            soldOut && "bg-line text-ink-muted hover:bg-line",
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={added ? "a" : "b"} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} className="inline-flex items-center gap-2">
              {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              {soldOut ? "Sold out" : added ? "Added" : "Add to cart"}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </article>
  );
}
