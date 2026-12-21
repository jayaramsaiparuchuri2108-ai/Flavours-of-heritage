"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Users, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Recipe } from "@/db/schema";
import { cn } from "@/lib/utils";

type ProductRef = { slug: string; name: string };

export function RecipeBrowser({ recipes, products = [], showFilters = false, limit }: { recipes: Recipe[]; products?: ProductRef[]; showFilters?: boolean; limit?: number }) {
  const categories = useMemo(() => ["All", ...Array.from(new Set(recipes.map((r) => r.category)))], [recipes]);
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState<Recipe | null>(null);
  const list = recipes.filter((r) => filter === "All" || r.category === filter).slice(0, limit ?? recipes.length);

  return (
    <>
      {showFilters && (
        <div role="tablist" aria-label="Recipe categories" className="mb-10 flex flex-wrap justify-center gap-2">
          {categories.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={filter === c} onClick={() => setFilter(c)} className={cn("relative rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", filter === c ? "text-cream" : "bg-ivory text-ink-soft ring-1 ring-line hover:text-ink")}>
              {filter === c && <motion.span layoutId="recipe-filter" className="absolute inset-0 rounded-full bg-maroon" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
      )}
      <motion.ul layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((r, i) => (
            <motion.li key={r.id} layout initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: (i % 3) * 0.08, duration: 0.5 }}>
              <a
                href={`/recipes/${r.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  setOpen(r);
                }}
                className="group block w-full overflow-hidden rounded-[1.5rem] bg-ivory text-left ring-1 ring-line transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
              >
                <span className="relative block aspect-[4/3] overflow-hidden bg-sand">
                  {r.image && <Image src={r.image} alt={r.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />}
                  <span className="absolute left-4 top-4 rounded-full bg-ivory/90 px-3 py-1 text-[11px] font-semibold text-ink backdrop-blur">{r.category}</span>
                </span>
                <span className="block p-5">
                  <span className="block font-display text-2xl font-semibold text-ink group-hover:text-maroon">{r.title}</span>
                  <span className="mt-2 line-clamp-2 block text-sm text-ink-soft">{r.excerpt}</span>
                  <span className="mt-4 flex items-center gap-4 text-xs text-ink-muted">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {r.prepTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> Serves {r.serves}
                    </span>
                    <span className="ml-auto flex items-center gap-1 font-semibold text-maroon">
                      View recipe <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                    </span>
                  </span>
                </span>
              </a>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <RecipeModal recipe={open} onClose={() => setOpen(null)} products={products} />
    </>
  );
}

function RecipeModal({ recipe, onClose, products }: { recipe: Recipe | null; onClose: () => void; products: ProductRef[] }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!recipe) return;
    document.body.style.overflow = "hidden";
    setTimeout(() => closeRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [recipe, onClose]);

  const linked = recipe ? products.filter((p) => recipe.productSlugs.includes(p.slug)) : [];

  return (
    <AnimatePresence>
      {recipe && (
        <motion.div className="fixed inset-0 z-[65] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close recipe" className="absolute inset-0 bg-ink/55 backdrop-blur-sm" onClick={onClose} />
          <motion.article
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipe-title"
            className="relative max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-t-[2rem] bg-cream shadow-2xl sm:rounded-[2rem]"
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <div className="relative aspect-[16/8] bg-sand">
              {recipe.image && <Image src={recipe.image} alt="" fill sizes="768px" className="object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
              <button ref={closeRef} type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full bg-ivory/90 p-2 text-ink backdrop-blur hover:bg-ivory" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
              <div className="absolute bottom-5 left-6 right-6 text-cream">
                <p className="eyebrow !text-gold-soft">{recipe.category}</p>
                <h3 id="recipe-title" className="mt-1 font-display text-4xl font-semibold">
                  {recipe.title}
                </h3>
              </div>
            </div>
            <div className="grid gap-8 p-6 sm:grid-cols-[1fr_1.4fr] sm:p-8">
              <div>
                <p className="flex gap-4 text-sm text-ink-muted">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" /> {recipe.prepTime}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-4 w-4" /> Serves {recipe.serves}
                  </span>
                </p>
                <h4 className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">Ingredients</h4>
                <ul className="mt-3 space-y-2 text-sm text-ink">
                  {recipe.ingredients.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                      {i}
                    </li>
                  ))}
                </ul>
                {linked.length > 0 && (
                  <div className="mt-6 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">Made with</p>
                    {linked.map((p) => (
                      <Link key={p.slug} href={`/products/${p.slug}`} className="flex items-center justify-between rounded-xl bg-ivory px-4 py-3 text-sm font-semibold ring-1 ring-line hover:text-maroon">
                        {p.name} <ArrowRight className="h-4 w-4" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="text-ink-soft">{recipe.excerpt}</p>
                <h4 className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">Method</h4>
                <ol className="mt-3 space-y-4">
                  {recipe.steps.map((s, i) => (
                    <li key={i} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-maroon font-display text-lg text-cream">{i + 1}</span>
                      <span className="pt-1 text-sm leading-relaxed text-ink">{s}</span>
                    </li>
                  ))}
                </ol>
                <Link href={`/recipes/${recipe.slug}`} className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-maroon underline">
                  Open the full recipe page <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
