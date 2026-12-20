"use client";

import { motion } from "framer-motion";
import { Flame, Star } from "lucide-react";
import type { Variant } from "@/db/schema";
import { cn } from "@/lib/utils";

export function RatingStars({ rating, count, size = "sm" }: { rating: number; count?: number; size?: "sm" | "md" }) {
  const value = rating > 5 ? rating / 10 : rating;
  const icon = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Rated ${value.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`}>
      <span className="inline-flex" aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className={cn(icon, i < Math.round(value) ? "fill-gold text-gold" : "fill-line text-line")} />
        ))}
      </span>
      <span className="text-xs font-medium text-ink-muted">
        {value.toFixed(1)}
        {count ? ` (${count})` : ""}
      </span>
    </span>
  );
}

export function SpiceMeter({ level, showLabel = true }: { level: number; showLabel?: boolean }) {
  const labels = ["Not spicy", "Mild", "Gentle", "Medium", "Hot", "Andhra hot"];
  return (
    <span className="inline-flex items-center gap-2" aria-label={`Spice level ${level} of 5: ${labels[level] ?? ""}`}>
      <span className="inline-flex gap-0.5" aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <motion.span key={i} initial={{ scale: 0.6, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06, type: "spring", stiffness: 300, damping: 15 }}>
            <Flame className={cn("h-4 w-4", i < level ? "fill-saffron text-saffron" : "text-line")} />
          </motion.span>
        ))}
      </span>
      {showLabel && <span className="text-xs font-semibold text-ink-soft">{labels[level] ?? ""}</span>}
    </span>
  );
}

/** Tactile pack-size pills — the active highlight glides between options via layoutId. */
export function VariantPills({
  variants,
  selectedId,
  onSelect,
  groupId,
  size = "sm",
}: {
  variants: Variant[];
  selectedId: number;
  onSelect: (id: number) => void;
  groupId: string;
  size?: "sm" | "lg";
}) {
  return (
    <div role="radiogroup" aria-label="Pack size" className={cn("inline-flex flex-wrap gap-1 rounded-full bg-sand p-1", size === "lg" && "gap-1.5 p-1.5")}>
      {variants.map((v) => {
        const active = v.id === selectedId;
        const soldOut = v.stock <= 0;
        return (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={soldOut}
            onClick={() => onSelect(v.id)}
            className={cn(
              "relative rounded-full font-semibold transition-colors",
              size === "lg" ? "px-5 py-2.5 text-sm" : "min-h-9 px-3 py-2 text-xs sm:min-h-0 sm:py-1.5",
              active ? "text-cream" : "text-ink-soft hover:text-ink",
              soldOut && "line-through opacity-40",
            )}
          >
            {active && <motion.span layoutId={`pill-${groupId}`} className="absolute inset-0 rounded-full bg-maroon shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className="relative">{v.label}</span>
          </button>
        );
      })}
    </div>
  );
}
