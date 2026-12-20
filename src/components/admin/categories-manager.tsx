"use client";

import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Category } from "@/db/schema";
import { slugify } from "@/lib/utils";
import { adminFetch, DeleteButton, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, useMutation } from "./ui";

type Draft = { id?: number; name: string; slug: string; description: string; image: string; sortOrder: number };

export function CategoriesManager({ categories, counts }: { categories: Category[]; counts: Record<number, number> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy, error, setError } = useMutation();

  const payload = (c: Category | Draft) => ({ name: c.name, slug: c.slug, description: c.description, image: c.image, sortOrder: c.sortOrder });

  async function move(index: number, dir: -1 | 1) {
    const a = categories[index];
    const b = categories[index + dir];
    if (!a || !b) return;
    await run(async () => {
      await adminFetch(`/api/admin/categories/${a.id}`, "PUT", { ...payload(a), sortOrder: b.sortOrder === a.sortOrder ? a.sortOrder + dir : b.sortOrder });
      await adminFetch(`/api/admin/categories/${b.id}`, "PUT", { ...payload(b), sortOrder: a.sortOrder });
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const ok = await run(() => (draft.id ? adminFetch(`/api/admin/categories/${draft.id}`, "PUT", payload(draft)) : adminFetch("/api/admin/categories", "POST", payload(draft))));
    if (ok) setDraft(null);
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organise the storefront collections and their order."
        actions={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setError(null);
              setDraft({ name: "", slug: "", description: "", image: "", sortOrder: (categories.at(-1)?.sortOrder ?? 0) + 1 });
            }}
          >
            <Plus className="h-4 w-4" /> Add category
          </button>
        }
      />
      {!draft && <ErrorNote error={error} />}
      <Panel className="mt-4">
        {categories.length === 0 ? (
          <EmptyState title="No categories yet" />
        ) : (
          <ul className="divide-y divide-line">
            {categories.map((c, i) => (
              <li key={c.id} className="flex items-center gap-4 px-5 py-3">
                <div className="flex flex-col">
                  <button type="button" disabled={i === 0 || busy} onClick={() => move(i, -1)} className="rounded p-1 text-ink-muted hover:bg-sand disabled:opacity-30" aria-label={`Move ${c.name} up`}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" disabled={i === categories.length - 1 || busy} onClick={() => move(i, 1)} className="rounded p-1 text-ink-muted hover:bg-sand disabled:opacity-30" aria-label={`Move ${c.name} down`}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">{c.image && <Image src={c.image} alt="" fill sizes="56px" className="object-cover" unoptimized={!c.image.startsWith("/")} />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name}</p>
                  <p className="truncate text-xs text-ink-muted">
                    /{c.slug} · {counts[c.id] ?? 0} products · order {c.sortOrder}
                  </p>
                </div>
                <button type="button" onClick={() => setDraft({ ...payload(c), id: c.id })} className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-maroon" aria-label={`Edit ${c.name}`}>
                  <Pencil className="h-4 w-4" />
                </button>
                <DeleteButton busy={busy} onConfirm={() => run(() => adminFetch(`/api/admin/categories/${c.id}`, "DELETE"))} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Drawer
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit category" : "New category"}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDraft(null)} className="btn-outline">
              Cancel
            </button>
            <SaveButton form="cat-form" busy={busy} />
          </div>
        }
      >
        {draft && (
          <form id="cat-form" onSubmit={save} className="space-y-4">
            <ErrorNote error={error} />
            <Field label="Name" htmlFor="c-name">
              <input id="c-name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value, slug: draft.id ? draft.slug : slugify(e.target.value) })} className="input" />
            </Field>
            <Field label="Slug" htmlFor="c-slug">
              <input id="c-slug" required value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })} className="input" />
            </Field>
            <Field label="Description" htmlFor="c-desc">
              <textarea id="c-desc" rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="input" />
            </Field>
            <Field label="Image URL" htmlFor="c-img" hint="/images/products/… or https://…">
              <input id="c-img" value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })} className="input" />
            </Field>
            <Field label="Sort order" htmlFor="c-sort">
              <input id="c-sort" type="number" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })} className="input" />
            </Field>
          </form>
        )}
      </Drawer>
    </>
  );
}
