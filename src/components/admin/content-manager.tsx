"use client";

import { motion } from "framer-motion";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Recipe, Review, StoreSettingsData } from "@/db/schema";
import { cn, formatDate, slugify } from "@/lib/utils";
import { adminFetch, Badge, DeleteButton, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

type ReviewRow = Review & { productName: string | null };
type Tab = "settings" | "recipes" | "reviews";

export function ContentManager({ settings, recipes, reviews, productOptions }: { settings: StoreSettingsData; recipes: Recipe[]; reviews: ReviewRow[]; productOptions: { slug: string; name: string }[] }) {
  const [tab, setTab] = useState<Tab>("settings");
  const pending = reviews.filter((r) => !r.isApproved).length;
  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: "settings", label: "Store & hero" },
    { key: "recipes", label: "Recipes" },
    { key: "reviews", label: "Reviews", badge: pending },
  ];
  return (
    <>
      <PageHeader title="Content & Settings" description="Hero media, announcements, shipping rules, recipes and customer reviews." />
      <div role="tablist" className="mb-6 inline-flex rounded-full bg-sand p-1">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={cn("relative rounded-full px-5 py-2 text-sm font-semibold", tab === t.key ? "text-cream" : "text-ink-soft hover:text-ink")}>
            {tab === t.key && <motion.span layoutId="content-tab" className="absolute inset-0 rounded-full bg-maroon" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
            <span className="relative">
              {t.label}
              {t.badge ? <span className="ml-1.5 rounded-full bg-gold px-1.5 text-[10px] text-ink">{t.badge}</span> : null}
            </span>
          </button>
        ))}
      </div>
      {tab === "settings" && <SettingsForm initial={settings} />}
      {tab === "recipes" && <RecipesPanel recipes={recipes} productOptions={productOptions} />}
      {tab === "reviews" && <ReviewsPanel reviews={reviews} />}
    </>
  );
}

function SettingsForm({ initial }: { initial: StoreSettingsData }) {
  const [s, setS] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { run, busy, error } = useMutation();
  const up = <K extends keyof StoreSettingsData>(k: K, v: StoreSettingsData[K]) => {
    setSaved(false);
    setS((x) => ({ ...x, [k]: v }));
  };

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await run(() => adminFetch("/api/admin/settings", "PUT", { ...s, announcements: s.announcements.filter((a) => a.trim()) }));
        if (ok) setSaved(true);
      }}
      className="space-y-6"
    >
      <ErrorNote error={error} />
      <Panel title="Hero banner">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Hero video URL" htmlFor="s-vid" hint="Drop an MP4 at public/videos/pickle-making.mp4 or paste an https:// link">
            <input id="s-vid" value={s.heroVideoUrl} onChange={(e) => up("heroVideoUrl", e.target.value)} className="input" />
          </Field>
          <Field label="Fallback / poster image" htmlFor="s-img">
            <input id="s-img" value={s.heroImageUrl} onChange={(e) => up("heroImageUrl", e.target.value)} className="input" />
          </Field>
          <Field label="Eyebrow" htmlFor="s-eye" className="sm:col-span-2">
            <input id="s-eye" value={s.heroEyebrow} onChange={(e) => up("heroEyebrow", e.target.value)} className="input" />
          </Field>
          <Field label="Headline" htmlFor="s-title" className="sm:col-span-2">
            <input id="s-title" required value={s.heroTitle} onChange={(e) => up("heroTitle", e.target.value)} className="input font-display text-lg" />
          </Field>
          <Field label="Subtitle" htmlFor="s-sub" className="sm:col-span-2">
            <textarea id="s-sub" rows={2} value={s.heroSubtitle} onChange={(e) => up("heroSubtitle", e.target.value)} className="input" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Announcement bar"
        action={
          <button type="button" onClick={() => up("announcements", [...s.announcements, ""])} className="inline-flex items-center gap-1 text-xs font-semibold text-maroon">
            <Plus className="h-3.5 w-3.5" /> Add message
          </button>
        }
      >
        <ul className="space-y-2 p-5">
          {s.announcements.map((a, i) => (
            <li key={i} className="flex gap-2">
              <input value={a} onChange={(e) => up("announcements", s.announcements.map((x, j) => (j === i ? e.target.value : x)))} className="input" aria-label={`Announcement ${i + 1}`} maxLength={140} />
              <button type="button" onClick={() => up("announcements", s.announcements.filter((_, j) => j !== i))} className="rounded-full p-2.5 text-ink-muted hover:bg-maroon/10 hover:text-maroon" aria-label="Remove announcement">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
          {s.announcements.length === 0 && <li className="text-sm text-ink-muted">No messages — the bar is hidden.</li>}
        </ul>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Shipping & payments">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Free shipping above (₹)" htmlFor="s-free">
              <input id="s-free" type="number" min={0} value={s.freeShippingThreshold} onChange={(e) => up("freeShippingThreshold", Number(e.target.value))} className="input" />
            </Field>
            <Field label="Flat shipping fee (₹)" htmlFor="s-fee">
              <input id="s-fee" type="number" min={0} value={s.shippingFee} onChange={(e) => up("shippingFee", Number(e.target.value))} className="input" />
            </Field>
            <Field label="COD fee (₹)" htmlFor="s-cod">
              <input id="s-cod" type="number" min={0} value={s.codFee} onChange={(e) => up("codFee", Number(e.target.value))} className="input" />
            </Field>
            <div className="flex items-end pb-2">
              <Switch label="Cash on Delivery enabled" checked={s.codEnabled} onChange={(v) => up("codEnabled", v)} />
            </div>
          </div>
        </Panel>
        <Panel title="Support & social">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="WhatsApp number" htmlFor="s-wa" hint="Digits with country code, e.g. 919492715045">
              <input id="s-wa" value={s.whatsappNumber} onChange={(e) => up("whatsappNumber", e.target.value.replace(/\D/g, ""))} className="input" />
            </Field>
            <Field label="Support phone" htmlFor="s-ph">
              <input id="s-ph" value={s.supportPhone} onChange={(e) => up("supportPhone", e.target.value)} className="input" />
            </Field>
            <Field label="Support email" htmlFor="s-em">
              <input id="s-em" type="email" value={s.supportEmail} onChange={(e) => up("supportEmail", e.target.value)} className="input" />
            </Field>
            <Field label="Instagram URL" htmlFor="s-ig">
              <input id="s-ig" value={s.instagramUrl} onChange={(e) => up("instagramUrl", e.target.value)} className="input" placeholder="https://instagram.com/…" />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-2xl bg-ivory/90 p-3 shadow-lg ring-1 ring-line backdrop-blur">
        {saved && <span className="text-sm text-leaf">Saved — live on the storefront.</span>}
        <SaveButton busy={busy}>Save settings</SaveButton>
      </div>
    </form>
  );
}

type RecipeDraft = { id?: number; title: string; slug: string; excerpt: string; image: string; category: string; prepTime: string; serves: number; ingredients: string; steps: string; productSlugs: string[]; isPublished: boolean; sortOrder: number };

function RecipesPanel({ recipes, productOptions }: { recipes: Recipe[]; productOptions: { slug: string; name: string }[] }) {
  const [d, setD] = useState<RecipeDraft | null>(null);
  const { run, busy, error, setError } = useMutation();
  const toDraft = (r: Recipe): RecipeDraft => ({ ...r, ingredients: r.ingredients.join("\n"), steps: r.steps.join("\n") });
  const payload = (x: RecipeDraft) => ({
    ...x,
    id: undefined,
    ingredients: x.ingredients.split("\n").map((l) => l.trim()).filter(Boolean),
    steps: x.steps.split("\n").map((l) => l.trim()).filter(Boolean),
  });

  return (
    <>
      <Panel
        title={`${recipes.length} recipes`}
        action={
          <button
            type="button"
            className="btn-primary !px-4 !py-2"
            onClick={() => {
              setError(null);
              setD({ title: "", slug: "", excerpt: "", image: "", category: "Everyday", prepTime: "15 min", serves: 2, ingredients: "", steps: "", productSlugs: [], isPublished: true, sortOrder: recipes.length });
            }}
          >
            <Plus className="h-4 w-4" /> Add recipe
          </button>
        }
      >
        {recipes.length === 0 ? (
          <EmptyState title="No recipes yet" />
        ) : (
          <ul className="divide-y divide-line">
            {recipes.map((r) => (
              <li key={r.id} className="flex items-center gap-4 px-5 py-3">
                <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-sand">{r.image && <Image src={r.image} alt="" fill sizes="80px" className="object-cover" unoptimized={!r.image.startsWith("/")} />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-xs text-ink-muted">
                    {r.category} · {r.prepTime} · serves {r.serves}
                  </p>
                </div>
                {!r.isPublished && <Badge>Draft</Badge>}
                <button type="button" onClick={() => setD(toDraft(r))} className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-maroon" aria-label={`Edit ${r.title}`}>
                  <Pencil className="h-4 w-4" />
                </button>
                <DeleteButton busy={busy} onConfirm={() => run(() => adminFetch(`/api/admin/recipes/${r.id}`, "DELETE"))} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Drawer
        open={!!d}
        onClose={() => setD(null)}
        wide
        title={d?.id ? "Edit recipe" : "New recipe"}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setD(null)} className="btn-outline">
              Cancel
            </button>
            <SaveButton form="recipe-form" busy={busy} />
          </div>
        }
      >
        {d && (
          <form
            id="recipe-form"
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(() => (d.id ? adminFetch(`/api/admin/recipes/${d.id}`, "PUT", payload(d)) : adminFetch("/api/admin/recipes", "POST", payload(d))));
              if (ok) setD(null);
            }}
          >
            <div className="sm:col-span-2">
              <ErrorNote error={error} />
            </div>
            <Field label="Title" htmlFor="r-title" className="sm:col-span-2">
              <input id="r-title" required value={d.title} onChange={(e) => setD({ ...d, title: e.target.value, slug: d.id ? d.slug : slugify(e.target.value) })} className="input" />
            </Field>
            <Field label="Slug" htmlFor="r-slug">
              <input id="r-slug" required value={d.slug} onChange={(e) => setD({ ...d, slug: slugify(e.target.value) })} className="input" />
            </Field>
            <Field label="Category" htmlFor="r-cat" hint="Used for the recipe filters, e.g. Rice, Breakfast">
              <input id="r-cat" required value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} className="input" />
            </Field>
            <Field label="Prep time" htmlFor="r-time">
              <input id="r-time" value={d.prepTime} onChange={(e) => setD({ ...d, prepTime: e.target.value })} className="input" />
            </Field>
            <Field label="Serves" htmlFor="r-serves">
              <input id="r-serves" type="number" min={1} value={d.serves} onChange={(e) => setD({ ...d, serves: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Image URL" htmlFor="r-img" className="sm:col-span-2">
              <input id="r-img" value={d.image} onChange={(e) => setD({ ...d, image: e.target.value })} className="input" />
            </Field>
            <Field label="Excerpt" htmlFor="r-ex" className="sm:col-span-2">
              <textarea id="r-ex" rows={2} value={d.excerpt} onChange={(e) => setD({ ...d, excerpt: e.target.value })} className="input" />
            </Field>
            <Field label="Ingredients (one per line)" htmlFor="r-ing">
              <textarea id="r-ing" rows={7} value={d.ingredients} onChange={(e) => setD({ ...d, ingredients: e.target.value })} className="input" />
            </Field>
            <Field label="Steps (one per line)" htmlFor="r-steps">
              <textarea id="r-steps" rows={7} value={d.steps} onChange={(e) => setD({ ...d, steps: e.target.value })} className="input" />
            </Field>
            <Field label="Linked products" htmlFor="r-prod" className="sm:col-span-2" hint="Hold Ctrl / Cmd to select several">
              <select id="r-prod" multiple value={d.productSlugs} onChange={(e) => setD({ ...d, productSlugs: Array.from(e.target.selectedOptions).map((o) => o.value) })} className="input h-36">
                {productOptions.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sort order" htmlFor="r-sort">
              <input id="r-sort" type="number" value={d.sortOrder} onChange={(e) => setD({ ...d, sortOrder: Number(e.target.value) })} className="input" />
            </Field>
            <div className="flex items-end pb-2">
              <Switch label="Published" checked={d.isPublished} onChange={(v) => setD({ ...d, isPublished: v })} />
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}

function ReviewsPanel({ reviews }: { reviews: ReviewRow[] }) {
  const [filter, setFilter] = useState<"all" | "pending" | "featured">("pending");
  const { run, busy, error } = useMutation();
  const list = reviews.filter((r) => (filter === "pending" ? !r.isApproved : filter === "featured" ? r.isFeatured : true));
  return (
    <Panel
      title="Customer reviews"
      action={
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="input !w-auto !py-1.5 text-xs" aria-label="Filter reviews">
          <option value="pending">Awaiting approval</option>
          <option value="featured">Featured on homepage</option>
          <option value="all">All reviews</option>
        </select>
      }
    >
      <div className="px-5 pt-4">
        <ErrorNote error={error} />
      </div>
      {list.length === 0 ? (
        <EmptyState title="Nothing here" text={filter === "pending" ? "All reviews are moderated." : undefined} />
      ) : (
        <ul className="divide-y divide-line">
          {list.map((r) => (
            <li key={r.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[1fr_auto]">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{r.name}</span>
                  {r.location && <span className="text-ink-muted">· {r.location}</span>}
                  <span className="inline-flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={cn("h-3.5 w-3.5", i < r.rating ? "fill-gold text-gold" : "text-line")} />
                    ))}
                  </span>
                  <span className="text-xs text-ink-muted">{formatDate(r.createdAt)}</span>
                  {r.productName ? <Badge>{r.productName}</Badge> : <Badge tone="brand">Store review</Badge>}
                  {!r.isApproved && <Badge tone="warn">Pending</Badge>}
                </div>
                <p className="mt-1.5 text-sm text-ink-soft">{r.comment}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Switch label="Approved" checked={r.isApproved} disabled={busy} onChange={(v) => run(() => adminFetch(`/api/admin/reviews/${r.id}`, "PATCH", { isApproved: v }))} />
                <Switch label="Featured" checked={r.isFeatured} disabled={busy} onChange={(v) => run(() => adminFetch(`/api/admin/reviews/${r.id}`, "PATCH", { isFeatured: v, ...(v ? { isApproved: true } : {}) }))} />
                <DeleteButton busy={busy} onConfirm={() => run(() => adminFetch(`/api/admin/reviews/${r.id}`, "DELETE"))} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
