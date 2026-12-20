"use client";

import { Copy, Eye, EyeOff, ImagePlus, Loader2, Pencil, Plus, Search, Sparkles, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Category, Product } from "@/db/schema";
import { cn, formatINR, slugify } from "@/lib/utils";
import { adminFetch, Badge, DeleteButton, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

/** stockBase = stock when the editor opened; the server applies (stock - stockBase) so sales made meanwhile aren't overwritten. */
type VariantDraft = { id?: number; label: string; weightGrams: number; price: number; compareAtPrice: number | null; sku: string; stock: number; stockBase?: number; sortOrder: number };
type SeoSuggestion = { seoTitle: string; seoDescription: string; keywords: string[]; slug: string; slugAvailable: boolean; slugNote: string; source: "ai" | "fallback" };
type Draft = {
  id?: number;
  name: string;
  slug: string;
  teluguName: string;
  shortDescription: string;
  description: string;
  categoryId: number | null;
  images: string[];
  ingredients: string;
  spiceLevel: number;
  shelfLife: string;
  storage: string;
  tags: string[];
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  isActive: boolean;
  returnsEligible: boolean;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  variants: VariantDraft[];
};

const DEFAULT_VARIANTS = (code: string): VariantDraft[] => [
  { label: "250g", weightGrams: 250, price: 199, compareAtPrice: null, sku: `FOH-${code}-250`, stock: 50, sortOrder: 1 },
  { label: "500g", weightGrams: 500, price: 379, compareAtPrice: 400, sku: `FOH-${code}-500`, stock: 30, sortOrder: 2 },
  { label: "1 Kg", weightGrams: 1000, price: 729, compareAtPrice: 800, sku: `FOH-${code}-1000`, stock: 20, sortOrder: 3 },
];

function emptyDraft(categoryId: number | null): Draft {
  return {
    name: "",
    slug: "",
    teluguName: "",
    shortDescription: "",
    description: "",
    categoryId,
    images: [],
    ingredients: "",
    spiceLevel: 3,
    shelfLife: "",
    storage: "",
    tags: [],
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    isActive: true,
    returnsEligible: false,
    seoTitle: "",
    seoDescription: "",
    seoKeywords: [],
    variants: DEFAULT_VARIANTS("NEW"),
  };
}

function toDraft(p: Product): Draft {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    teluguName: p.teluguName,
    shortDescription: p.shortDescription,
    description: p.description,
    categoryId: p.categoryId,
    images: [...p.images],
    ingredients: p.ingredients,
    spiceLevel: p.spiceLevel,
    shelfLife: p.shelfLife,
    storage: p.storage,
    tags: [...p.tags],
    isFeatured: p.isFeatured,
    isBestseller: p.isBestseller,
    isNewArrival: p.isNewArrival,
    isActive: p.isActive,
    returnsEligible: p.returnsEligible,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    seoKeywords: [...p.seoKeywords],
    variants: p.variants.map((v) => ({ id: v.id, label: v.label, weightGrams: v.weightGrams, price: v.price, compareAtPrice: v.compareAtPrice, sku: v.sku, stock: v.stock, stockBase: v.stock, sortOrder: v.sortOrder })),
  };
}

export function ProductsManager({ products, categories, editId }: { products: Product[]; categories: Category[]; editId?: number }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy } = useMutation();

  useEffect(() => {
    if (!editId) return;
    const p = products.find((x) => x.id === editId);
    if (p) setDraft(toDraft(p));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => (cat === "all" || String(p.categoryId) === cat) && (!t || p.name.toLowerCase().includes(t) || p.slug.includes(t) || p.variants.some((v) => v.sku.toLowerCase().includes(t))));
  }, [products, q, cat]);

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} products · ${products.reduce((s, p) => s + p.variants.length, 0)} pack variants`}
        actions={
          <div className="flex flex-wrap gap-2">
            <BulkSeoButton products={products} />
            <button type="button" onClick={() => setDraft(emptyDraft(categories[0]?.id ?? null))} className="btn-primary">
              <Plus className="h-4 w-4" /> Add product
            </button>
          </div>
        }
      />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, slug or SKU" className="input !pl-10" aria-label="Search products" />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="input sm:!w-56" aria-label="Filter by category">
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {list.length === 0 ? (
          <EmptyState title="No products found" text="Try a different search or add a new product." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand/50 text-left text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Packs & price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold">Flags</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((p) => {
                  const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                  const low = p.variants.some((v) => v.stock <= 10);
                  return (
                    <tr key={p.id} className={cn("hover:bg-sand/40", !p.isActive && "opacity-60")}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}</span>
                          <span className="min-w-0">
                            <button type="button" onClick={() => setDraft(toDraft(p))} className="block truncate text-left font-semibold hover:text-maroon">
                              {p.name}
                            </button>
                            <span className="text-xs text-ink-muted">/{p.slug}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{p.category?.name ?? <Badge tone="warn">None</Badge>}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {p.variants.map((v) => (
                            <span key={v.id} className="rounded-md bg-sand px-1.5 py-0.5 text-[11px]">
                              {v.label} · {formatINR(v.price)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={stock === 0 ? "bad" : low ? "warn" : "good"}>{stock} units</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {!p.isActive && <Badge>Hidden</Badge>}
                          {p.isFeatured && <Badge tone="brand">Featured</Badge>}
                          {p.isBestseller && <Badge tone="brand">Bestseller</Badge>}
                          {p.isNewArrival && <Badge tone="warn">New</Badge>}
                          {p.returnsEligible && <Badge tone="good">Returns</Badge>}
                          {!p.seoTitle && <Badge>No SEO</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link href={`/products/${p.slug}`} target="_blank" className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-ink" aria-label={`View ${p.name} on store`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button type="button" onClick={() => setDraft({ ...toDraft(p), id: undefined, name: `${p.name} (copy)`, slug: `${p.slug}-copy`, variants: toDraft(p).variants.map((v) => ({ ...v, id: undefined, stockBase: undefined, sku: `${v.sku}-C` })) })} className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-ink" aria-label={`Duplicate ${p.name}`}>
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => run(() => adminFetch(`/api/admin/products/${p.id}`, "PUT", { ...toDraft(p), isActive: !p.isActive }))}
                            className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-ink"
                            aria-label={p.isActive ? `Hide ${p.name}` : `Show ${p.name}`}
                          >
                            {p.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button type="button" onClick={() => setDraft(toDraft(p))} className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-maroon" aria-label={`Edit ${p.name}`}>
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <ProductEditor draft={draft} categories={categories} onClose={() => setDraft(null)} />
    </>
  );
}

function ProductEditor({ draft: initial, categories, onClose }: { draft: Draft | null; categories: Category[]; onClose: () => void }) {
  const [d, setD] = useState<Draft | null>(initial);
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [imageInput, setImageInput] = useState("");
  const [kwInput, setKwInput] = useState("");
  const [seoBusy, setSeoBusy] = useState(false);
  const [seo, setSeo] = useState<SeoSuggestion | null>(null);
  const [seoError, setSeoError] = useState<string | null>(null);
  const { run, busy, error, setError } = useMutation();

  useEffect(() => {
    setD(initial);
    setSlugTouched(!!initial?.id);
    setError(null);
    setSeo(null);
    setSeoError(null);
  }, [initial, setError]);

  if (!d) return <Drawer open={false} onClose={onClose} title="">{null}</Drawer>;

  const up = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => (x ? { ...x, [k]: v } : x));
  const upVariant = (i: number, patch: Partial<VariantDraft>) => setD((x) => (x ? { ...x, variants: x.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) } : x));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!d) return;
    const payload = { ...d, id: undefined };
    const ok = await run(() => (d.id ? adminFetch(`/api/admin/products/${d.id}`, "PUT", payload) : adminFetch("/api/admin/products", "POST", payload)));
    if (ok) onClose();
  }

  async function generateSeo() {
    if (!d) return;
    if (d.name.trim().length < 2) return setSeoError("Enter the product name first.");
    setSeoBusy(true);
    setSeoError(null);
    try {
      const res = await adminFetch<SeoSuggestion>("/api/admin/seo/generate", "POST", {
        productId: d.id,
        name: d.name,
        teluguName: d.teluguName || undefined,
        categoryId: d.categoryId,
        shortDescription: d.shortDescription || undefined,
        ingredients: d.ingredients || undefined,
        packs: d.variants.map((v) => v.label).filter(Boolean),
        tags: d.tags,
      });
      setSeo(res);
      setD((x) => (x ? { ...x, seoTitle: res.seoTitle, seoDescription: res.seoDescription, seoKeywords: res.keywords, ...(!x.id && !slugTouched ? { slug: res.slug } : {}) } : x));
    } catch (e) {
      setSeoError(e instanceof Error ? e.message : "Couldn't generate SEO.");
    } finally {
      setSeoBusy(false);
    }
  }

  async function remove() {
    if (!d?.id) return;
    const ok = await run(() => adminFetch(`/api/admin/products/${d.id}`, "DELETE"));
    if (ok) onClose();
  }

  return (
    <Drawer
      open={!!initial}
      onClose={onClose}
      wide
      title={d.id ? "Edit product" : "New product"}
      footer={
        <div className="flex items-center justify-between gap-3">
          {d.id ? <DeleteButton onConfirm={remove} label="Delete product" busy={busy} /> : <span />}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <SaveButton form="product-form" busy={busy}>
              {d.id ? "Save changes" : "Create product"}
            </SaveButton>
          </div>
        </div>
      }
    >
      <form id="product-form" onSubmit={save} className="space-y-8">
        <ErrorNote error={error} />
        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="p-name" className="sm:col-span-2">
            <input
              id="p-name"
              required
              value={d.name}
              onChange={(e) => {
                up("name", e.target.value);
                if (!slugTouched) up("slug", slugify(e.target.value));
              }}
              className="input"
            />
          </Field>
          <Field label="URL slug" htmlFor="p-slug" hint="flavoursofheritage.com/products/your-slug">
            <input
              id="p-slug"
              required
              value={d.slug}
              onChange={(e) => {
                setSlugTouched(true);
                up("slug", slugify(e.target.value));
              }}
              className="input"
            />
          </Field>
          <Field label="Telugu name" htmlFor="p-tel">
            <input id="p-tel" value={d.teluguName} onChange={(e) => up("teluguName", e.target.value)} className="input" />
          </Field>
          <Field label="Category" htmlFor="p-cat">
            <select id="p-cat" value={d.categoryId ?? ""} onChange={(e) => up("categoryId", e.target.value ? Number(e.target.value) : null)} className="input">
              <option value="">— Uncategorised —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`Spice level · ${d.spiceLevel}/5`} htmlFor="p-spice">
            <input id="p-spice" type="range" min={0} max={5} value={d.spiceLevel} onChange={(e) => up("spiceLevel", Number(e.target.value))} className="mt-3 w-full accent-maroon" />
          </Field>
          <Field label="Short description" htmlFor="p-short" className="sm:col-span-2" hint="Shown on cards and search results.">
            <input id="p-short" value={d.shortDescription} onChange={(e) => up("shortDescription", e.target.value)} className="input" maxLength={300} />
          </Field>
          <Field label="Full description / story" htmlFor="p-desc" className="sm:col-span-2">
            <textarea id="p-desc" rows={4} value={d.description} onChange={(e) => up("description", e.target.value)} className="input" />
          </Field>
          <Field label="Ingredients" htmlFor="p-ing" className="sm:col-span-2">
            <textarea id="p-ing" rows={2} value={d.ingredients} onChange={(e) => up("ingredients", e.target.value)} className="input" />
          </Field>
          <Field label="Shelf life" htmlFor="p-shelf">
            <input id="p-shelf" value={d.shelfLife} onChange={(e) => up("shelfLife", e.target.value)} className="input" placeholder="6 months from packing" />
          </Field>
          <Field label="Storage" htmlFor="p-store">
            <input id="p-store" value={d.storage} onChange={(e) => up("storage", e.target.value)} className="input" placeholder="Use a dry spoon…" />
          </Field>
        </section>

        <section>
          <p className="label">Visibility & merchandising</p>
          <div className="grid gap-3 rounded-2xl bg-ivory p-4 ring-1 ring-line sm:grid-cols-2">
            <Switch label="Active (visible in store)" checked={d.isActive} onChange={(v) => up("isActive", v)} />
            <Switch label="Featured (home turntable)" checked={d.isFeatured} onChange={(v) => up("isFeatured", v)} />
            <Switch label="Bestseller" checked={d.isBestseller} onChange={(v) => up("isBestseller", v)} />
            <Switch label="New arrival" checked={d.isNewArrival} onChange={(v) => up("isNewArrival", v)} />
            <Switch label="Eligible for wrong-item returns" checked={d.returnsEligible} onChange={(v) => up("returnsEligible", v)} />
          </div>
          <p className="mt-1.5 text-[11px] text-ink-muted">Customers can report a wrong product only for eligible products, within 7 days of delivery.</p>
        </section>

        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="label !mb-0">Search engine listing</p>
            <button type="button" onClick={generateSeo} disabled={seoBusy} className="inline-flex items-center gap-1.5 rounded-full bg-maroon/10 px-3.5 py-1.5 text-xs font-semibold text-maroon transition hover:bg-maroon hover:text-cream disabled:opacity-60">
              {seoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Generate SEO with AI
            </button>
          </div>
          <div className="space-y-4 rounded-2xl bg-ivory p-4 ring-1 ring-line">
            {seoError && <p role="alert" className="text-sm text-maroon">{seoError}</p>}
            {seo && (
              <div className="rounded-xl bg-sand/60 p-3 text-xs text-ink-soft" role="status">
                <p>
                  {seo.source === "ai" ? "Written by Claude" : "Generated from the product details (no AI key configured)"} — review before saving.
                </p>
                {seo.slug !== d.slug && (
                  <p className="mt-2">
                    Suggested URL: <code className="font-semibold text-ink">/products/{seo.slug}</code>{" "}
                    <button type="button" onClick={() => { setSlugTouched(true); up("slug", seo.slug); }} className="font-semibold text-maroon underline">
                      Use this slug
                    </button>
                  </p>
                )}
                {seo.slugNote && <p className="mt-1 text-amber-800">{seo.slugNote}</p>}
              </div>
            )}
            <Field label={`SEO title · ${d.seoTitle.length}/60`} htmlFor="p-seo-t" hint="Leave blank to use the product name.">
              <input id="p-seo-t" value={d.seoTitle} maxLength={70} onChange={(e) => up("seoTitle", e.target.value)} className={cn("input", d.seoTitle.length > 60 && "!border-amber-400")} />
            </Field>
            <Field label={`Meta description · ${d.seoDescription.length}/155`} htmlFor="p-seo-d" hint="Leave blank to use the short description.">
              <textarea id="p-seo-d" rows={2} value={d.seoDescription} maxLength={170} onChange={(e) => up("seoDescription", e.target.value)} className={cn("input", d.seoDescription.length > 155 && "!border-amber-400")} />
            </Field>
            <div>
              <p className="label">Keywords</p>
              <div className="flex flex-wrap gap-1.5">
                {d.seoKeywords.map((k) => (
                  <span key={k} className="chip">
                    {k}
                    <button type="button" onClick={() => up("seoKeywords", d.seoKeywords.filter((x) => x !== k))} aria-label={`Remove keyword ${k}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                value={kwInput}
                onChange={(e) => setKwInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === ",") && kwInput.trim()) {
                    e.preventDefault();
                    const k = kwInput.trim().toLowerCase();
                    if (!d.seoKeywords.includes(k) && d.seoKeywords.length < 15) up("seoKeywords", [...d.seoKeywords, k]);
                    setKwInput("");
                  }
                }}
                placeholder="Type a keyword and press Enter"
                className="input mt-2"
                aria-label="Add keyword"
              />
            </div>
            <div className="rounded-xl border border-line bg-cream p-3" aria-label="Search result preview">
              <p className="truncate text-[11px] text-ink-muted">flavoursofheritage.com › products › {d.slug || "…"}</p>
              <p className="truncate text-base text-[#1a0dab]">{d.seoTitle || d.name || "Product title"}</p>
              <p className="line-clamp-2 text-xs text-ink-soft">{d.seoDescription || d.shortDescription || "Meta description"}</p>
            </div>
          </div>
        </section>

        <section>
          <p className="label">Images (URLs, first is the main image)</p>
          <div className="flex flex-wrap gap-3">
            {d.images.map((src, i) => (
              <div key={src + i} className="group relative h-24 w-24 overflow-hidden rounded-xl bg-sand ring-1 ring-line">
                <Image src={src} alt="" fill sizes="96px" className="object-cover" unoptimized={!src.startsWith("/")} />
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/60 p-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                  <button type="button" disabled={i === 0} onClick={() => up("images", [d.images[i], ...d.images.filter((_, j) => j !== i)])} className="rounded px-1 text-[10px] font-bold text-cream disabled:opacity-40">
                    Main
                  </button>
                  <button type="button" onClick={() => up("images", d.images.filter((_, j) => j !== i))} className="rounded p-0.5 text-cream" aria-label="Remove image">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-maroon px-1 text-[9px] font-bold text-cream">MAIN</span>}
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input value={imageInput} onChange={(e) => setImageInput(e.target.value)} placeholder="/images/products/mango-pickle.jpg or https://…" className="input" aria-label="Image URL" />
            <button
              type="button"
              onClick={() => {
                const v = imageInput.trim();
                if (v && (v.startsWith("/") || v.startsWith("https://"))) {
                  up("images", [...d.images, v]);
                  setImageInput("");
                }
              }}
              className="btn-outline shrink-0 !px-4"
            >
              <ImagePlus className="h-4 w-4" /> Add
            </button>
          </div>
          <p className="mt-1 text-[11px] text-ink-muted">Use a path under /public (e.g. /images/products/…) or a full https:// URL.</p>
        </section>

        <section>
          <p className="label">Tags</p>
          <div className="flex flex-wrap gap-1.5">
            {d.tags.map((t) => (
              <span key={t} className="chip">
                {t}
                <button type="button" onClick={() => up("tags", d.tags.filter((x) => x !== t))} aria-label={`Remove tag ${t}`}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === ",") && tagInput.trim()) {
                e.preventDefault();
                const t = tagInput.trim().toLowerCase();
                if (!d.tags.includes(t)) up("tags", [...d.tags, t]);
                setTagInput("");
              }
            }}
            placeholder="Type a tag and press Enter"
            className="input mt-2"
            aria-label="Add tag"
          />
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="label !mb-0">Pack variants</p>
            <button
              type="button"
              onClick={() => up("variants", [...d.variants, { label: "", weightGrams: 0, price: 0, compareAtPrice: null, sku: "", stock: 0, sortOrder: d.variants.length + 1 }])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-maroon"
            >
              <Plus className="h-3.5 w-3.5" /> Add variant
            </button>
          </div>
          <div className="space-y-3">
            {d.variants.map((v, i) => (
              <div key={v.id ?? `new-${i}`} className="grid grid-cols-2 gap-2 rounded-2xl bg-ivory p-3 ring-1 ring-line sm:grid-cols-[1fr_1fr_1fr_1fr_1.4fr_0.8fr_auto]">
                <Field label="Label" htmlFor={`v-l-${i}`}>
                  <input id={`v-l-${i}`} required value={v.label} onChange={(e) => upVariant(i, { label: e.target.value })} className="input !px-3 !py-2" placeholder="250g" />
                </Field>
                <Field label="Grams" htmlFor={`v-g-${i}`}>
                  <input id={`v-g-${i}`} type="number" min={0} value={v.weightGrams} onChange={(e) => upVariant(i, { weightGrams: Number(e.target.value) })} className="input !px-3 !py-2" />
                </Field>
                <Field label="Price ₹" htmlFor={`v-p-${i}`}>
                  <input id={`v-p-${i}`} type="number" min={1} required value={v.price} onChange={(e) => upVariant(i, { price: Number(e.target.value) })} className="input !px-3 !py-2" />
                </Field>
                <Field label="MRP ₹" htmlFor={`v-c-${i}`}>
                  <input id={`v-c-${i}`} type="number" min={0} value={v.compareAtPrice ?? ""} onChange={(e) => upVariant(i, { compareAtPrice: e.target.value ? Number(e.target.value) : null })} className="input !px-3 !py-2" placeholder="—" />
                </Field>
                <Field label="SKU" htmlFor={`v-s-${i}`}>
                  <input id={`v-s-${i}`} required value={v.sku} onChange={(e) => upVariant(i, { sku: e.target.value.toUpperCase() })} className="input !px-3 !py-2" />
                </Field>
                <Field label="Stock" htmlFor={`v-st-${i}`}>
                  <input id={`v-st-${i}`} type="number" min={0} value={v.stock} onChange={(e) => upVariant(i, { stock: Number(e.target.value) })} className={cn("input !px-3 !py-2", v.stock <= 10 && "!border-amber-400")} />
                </Field>
                <div className="flex items-end">
                  <button type="button" disabled={d.variants.length <= 1} onClick={() => up("variants", d.variants.filter((_, j) => j !== i))} className="rounded-full p-2.5 text-ink-muted hover:bg-maroon/10 hover:text-maroon disabled:opacity-30" aria-label="Remove variant">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </form>
    </Drawer>
  );
}

/** Fills missing SEO fields for every product, 5 per request, with progress. Never changes slugs. */
function BulkSeoButton({ products }: { products: Product[] }) {
  const router = useRouter();
  const [state, setState] = useState<{ done: number; total: number; updated: number; failed: number } | null>(null);
  const missing = products.filter((p) => !p.seoTitle || !p.seoDescription || p.seoKeywords.length === 0);
  const running = state !== null && state.done < state.total;

  async function start() {
    if (!missing.length || running) return;
    if (!window.confirm(`Generate SEO title, description and keywords for ${missing.length} product(s) that are missing them? Existing values and URLs are not changed.`)) return;
    const ids = missing.map((p) => p.id);
    const tally = { done: 0, total: ids.length, updated: 0, failed: 0 };
    setState({ ...tally });
    for (let i = 0; i < ids.length; i += 5) {
      const chunk = ids.slice(i, i + 5);
      try {
        const res = await adminFetch<{ results: { status: string }[] }>("/api/admin/seo/bulk", "POST", { ids: chunk, onlyMissing: true });
        tally.updated += res.results.filter((r) => r.status === "updated").length;
        tally.failed += res.results.filter((r) => r.status === "failed").length;
      } catch {
        tally.failed += chunk.length;
      }
      tally.done += chunk.length;
      setState({ ...tally });
    }
    router.refresh();
  }

  if (state && !running) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-leaf/10 px-3.5 py-2 text-xs font-semibold text-leaf" role="status">
        SEO filled for {state.updated} product(s){state.failed ? ` · ${state.failed} failed` : ""}
        <button type="button" onClick={() => setState(null)} aria-label="Dismiss">
          <X className="h-3.5 w-3.5" />
        </button>
      </span>
    );
  }
  return (
    <button type="button" onClick={start} disabled={running || missing.length === 0} className="btn-outline !py-2.5 text-sm disabled:opacity-50" title={missing.length ? undefined : "Every product has SEO fields"}>
      {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
      {running ? `Generating ${state!.done}/${state!.total}…` : `Fill missing SEO (${missing.length})`}
    </button>
  );
}
