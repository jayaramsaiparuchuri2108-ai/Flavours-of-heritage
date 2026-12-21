"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import type { Category, Product } from "@/db/schema";
import { cn, formatINR } from "@/lib/utils";

type Sort = "popularity" | "newest" | "price-asc" | "price-desc";
const SORTS: { value: Sort; label: string }[] = [
  { value: "popularity", label: "Popularity" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

const minPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price));

export function ShopCatalog({ products, categories, initialCategories, initialQuery }: { products: Product[]; categories: Category[]; initialCategories: string[]; initialQuery: string }) {
  const ceiling = useMemo(() => Math.max(500, Math.ceil(Math.max(...products.map(minPrice), 0) / 100) * 100), [products]);

  const [q, setQ] = useState(initialQuery);
  const [selected, setSelected] = useState<string[]>(initialCategories);
  const [sort, setSort] = useState<Sort>("popularity");
  const [maxPrice, setMaxPrice] = useState(ceiling);
  const [inStock, setInStock] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [drawer, setDrawer] = useState(false);

  const initialKey = initialCategories.join(",");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setSelected(initialKey ? initialKey.split(",") : []), [initialKey]);
  useEffect(() => setQ(initialQuery), [initialQuery]);

  // Keep the URL shareable
  useEffect(() => {
    // Single categories have their own page (/shop/<slug>); other combinations and searches are /shop?….
    const params = new URLSearchParams();
    if (selected.length === 1 && !q.trim()) {
      const next = `/shop/${selected[0]}`;
      const t = setTimeout(() => window.history.replaceState(null, "", next), 250);
      return () => clearTimeout(t);
    }
    if (selected.length) params.set("category", selected.join(","));
    if (q.trim()) params.set("q", q.trim());
    const next = params.toString() ? `/shop?${params}` : "/shop";
    const t = setTimeout(() => window.history.replaceState(null, "", next), 250);
    return () => clearTimeout(t);
  }, [selected, q]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  // Replay the entrance only for deliberate filter changes, not on every keystroke or slider tick.
  const gridKey = `${selected.join(",")}|${sort}|${inStock}|${featuredOnly}`;

  const filtered = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let list = products.filter((p) => {
      if (selected.length && !selected.includes(p.category?.slug ?? "")) return false;
      if (minPrice(p) > maxPrice) return false;
      if (inStock && !p.variants.some((v) => v.stock > 0)) return false;
      if (featuredOnly && !(p.isFeatured || p.isBestseller)) return false;
      if (terms.length) {
        const hay = [p.name, p.teluguName, p.shortDescription, p.category?.name ?? "", ...p.tags].join(" ").toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      switch (sort) {
        case "newest":
          return +new Date(b.createdAt) - +new Date(a.createdAt);
        case "price-asc":
          return minPrice(a) - minPrice(b);
        case "price-desc":
          return minPrice(b) - minPrice(a);
        default:
          return b.popularity - a.popularity;
      }
    });
    return list;
  }, [products, selected, maxPrice, inStock, featuredOnly, q, sort]);

  const toggleCat = (slug: string) => setSelected((s) => (s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug]));
  const reset = () => {
    setSelected([]);
    setQ("");
    setMaxPrice(ceiling);
    setInStock(false);
    setFeaturedOnly(false);
    setSort("popularity");
  };
  const activeCount = selected.length + (maxPrice < ceiling ? 1 : 0) + (inStock ? 1 : 0) + (featuredOnly ? 1 : 0);

  const filters = (
    <div className="space-y-7">
      <fieldset>
        <legend className="label">Category</legend>
        <div className="mt-2 space-y-1">
          {categories.map((c) => (
            <label key={c.slug} className="flex cursor-pointer items-center justify-between rounded-xl px-2 py-2 text-sm hover:bg-sand">
              <span className="flex items-center gap-2.5">
                <input type="checkbox" checked={selected.includes(c.slug)} onChange={() => toggleCat(c.slug)} className="h-4 w-4 rounded accent-maroon" />
                {c.name}
              </span>
              <span className="text-xs text-ink-muted">{products.filter((p) => p.category?.slug === c.slug).length}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="price-range" className="label flex justify-between">
          <span>Max price</span>
          <span className="normal-case tracking-normal text-maroon">{formatINR(maxPrice)}</span>
        </label>
        <input id="price-range" type="range" min={100} max={ceiling} step={10} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="mt-2 w-full accent-maroon" />
        <div className="mt-1 flex justify-between text-xs text-ink-muted">
          <span>₹100</span>
          <span>{formatINR(ceiling)}</span>
        </div>
      </div>
      <div className="space-y-3">
        <Toggle label="In stock only" checked={inStock} onChange={setInStock} />
        <Toggle label="Featured & bestsellers" checked={featuredOnly} onChange={setFeaturedOnly} />
      </div>
      {activeCount > 0 && (
        <button type="button" onClick={reset} className="text-sm font-semibold text-maroon underline underline-offset-4">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      {/* Category tabs */}
      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Categories">
        <TabPill active={selected.length === 0} onClick={() => setSelected([])}>
          All
        </TabPill>
        {categories.map((c) => (
          <TabPill key={c.slug} active={selected.length === 1 && selected[0] === c.slug} onClick={() => setSelected([c.slug])}>
            {c.name}
          </TabPill>
        ))}
      </div>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pickles, podis, sweets…" className="input !rounded-full !pl-11" aria-label="Search products" />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setDrawer(true)} className="btn-outline !py-3 lg:hidden">
            <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && <span className="rounded-full bg-maroon px-1.5 text-[11px] text-cream">{activeCount}</span>}
          </button>
          <label className="sr-only" htmlFor="sort">
            Sort by
          </label>
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="input !w-auto !rounded-full !py-3 pr-10">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                Sort: {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-28">{filters}</div>
        </aside>

        <div>
          <p className="mb-4 text-sm text-ink-muted" aria-live="polite">
            Showing <strong className="text-ink">{filtered.length}</strong> of {products.length} products
          </p>
          {filtered.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="font-display text-3xl">No jars match those filters</p>
              <p className="text-sm text-ink-muted">Try removing a filter or searching for something else.</p>
              <button type="button" onClick={reset} className="btn-primary mt-2">
                Reset filters
              </button>
            </div>
          ) : (
            // Plain CSS entrance: animating `layout` on every card made the browser re-measure
            // the whole grid on each filter change. Re-keying on the filter replays the fade.
            <div key={gridKey} className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {filtered.map((p, i) => (
                <div key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                  <ProductCard product={p} priority={i < 3} idPrefix="shop" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Close filters" className="absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              className="absolute inset-x-0 bottom-0 max-h-[85svh] overflow-y-auto rounded-t-[2rem] bg-cream p-6"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-3xl">Filters</h2>
                <button type="button" onClick={() => setDrawer(false)} className="rounded-full p-2 hover:bg-sand" aria-label="Close filters">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filters}
              <button type="button" onClick={() => setDrawer(false)} className="btn-primary mt-8 w-full">
                Show {filtered.length} products
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TabPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="tab" aria-selected={active} onClick={onClick} className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", active ? "text-cream" : "bg-ivory text-ink-soft ring-1 ring-line hover:text-ink")}>
      {active && <motion.span layoutId="shop-tab" className="absolute inset-0 rounded-full bg-maroon" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
      <span className="relative">{children}</span>
    </button>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      {label}
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-maroon" : "bg-line")}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }} className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-ivory shadow", checked ? "right-0.5" : "left-0.5")} />
        <span className="sr-only">{label}</span>
      </button>
    </label>
  );
}
