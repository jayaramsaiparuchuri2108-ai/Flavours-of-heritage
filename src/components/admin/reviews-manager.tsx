"use client";

import { Check, ExternalLink, Plus, RefreshCw, Star, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Review } from "@/db/schema";
import { cn, formatDate } from "@/lib/utils";
import { adminFetch, Badge, DeleteButton, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

type Row = Review & { productName: string | null };
type SourceFilter = "all" | "google" | "website";
type StatusFilter = "pending" | "approved" | "rejected" | "featured" | "all";
type SyncResult = { placeName: string; fetched: number; added: number; updated: number; googleRating: number | null; googleRatingCount: number | null };

export function ReviewsManager({ reviews, googleReviewUrl, setup }: { reviews: Row[]; googleReviewUrl: string; setup: { placeConfigured: boolean; keyConfigured: boolean } }) {
  const [source, setSource] = useState<SourceFilter>("all");
  const [status, setStatus] = useState<StatusFilter>(reviews.some((r) => r.status === "pending") ? "pending" : "all");
  const [adding, setAdding] = useState(false);
  const [synced, setSynced] = useState<SyncResult | null>(null);
  const sync = useMutation();
  const { run, busy, error } = useMutation();

  const bySource = reviews.filter((r) => source === "all" || r.source === source);
  const count = (s: StatusFilter) => bySource.filter((r) => (s === "all" ? true : s === "featured" ? r.isFeatured : r.status === s)).length;
  const list = bySource.filter((r) => (status === "all" ? true : status === "featured" ? r.isFeatured : r.status === status));
  const patch = (id: number, body: Record<string, unknown>) => run(() => adminFetch(`/api/admin/reviews/${id}`, "PATCH", body));

  async function doSync() {
    setSynced(null);
    const r = await sync.run(() => adminFetch<SyncResult>("/api/admin/reviews/sync-google", "POST"));
    if (r) {
      setSynced(r);
      if (r.added > 0) setStatus("pending");
    }
  }

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Approve what appears on the site, and feature the best on the homepage. Google reviews sync in as pending."
        actions={
          <>
            <button type="button" className="btn-outline !py-2 text-sm" onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4" /> Add Google review
            </button>
            <button type="button" className="btn-primary !py-2 text-sm" onClick={doSync} disabled={sync.busy}>
              <RefreshCw className={cn("h-4 w-4", sync.busy && "animate-spin")} /> {sync.busy ? "Syncing…" : "Sync Google Reviews"}
            </button>
          </>
        }
      />

      {(!setup.keyConfigured || !setup.placeConfigured) && !sync.error && (
        <p className="mb-4 rounded-xl bg-gold/10 p-3 text-sm text-ink-soft">
          Google sync needs {!setup.keyConfigured && <strong>GOOGLE_PLACES_API_KEY</strong>}
          {!setup.keyConfigured && !setup.placeConfigured && " and "}
          {!setup.placeConfigured && (
            <>
              your <strong>Place ID</strong> (add it in{" "}
              <Link href="/admin/profile" className="font-semibold text-maroon underline">
                Business profile
              </Link>
              )
            </>
          )}
          . Until then, use <em>Add Google review</em> to paste reviews by hand.
        </p>
      )}
      {sync.error && (
        <p role="alert" className="mb-4 rounded-xl bg-maroon/10 p-3 text-sm text-maroon">
          {sync.error}
        </p>
      )}
      {synced && (
        <p role="status" className="mb-4 rounded-xl bg-leaf/10 p-3 text-sm text-ink">
          Synced {synced.fetched} review{synced.fetched === 1 ? "" : "s"} from Google{synced.placeName ? ` for ${synced.placeName}` : ""}: <strong>{synced.added} new</strong> (waiting for approval), {synced.updated} already here.
          {synced.googleRating !== null && ` Google rating ${synced.googleRating.toFixed(1)}★ from ${synced.googleRatingCount ?? 0} reviews.`}
          {synced.fetched > 0 && synced.fetched <= 5 && " Google only shares the 5 most relevant reviews — add others by hand."}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Review status" className="inline-flex flex-wrap rounded-full bg-sand p-1">
          {(["pending", "approved", "rejected", "featured", "all"] as const).map((s) => (
            <button key={s} type="button" role="tab" aria-selected={status === s} onClick={() => setStatus(s)} className={cn("rounded-full px-4 py-1.5 text-xs font-semibold capitalize", status === s ? "bg-maroon text-cream" : "text-ink-soft hover:text-ink")}>
              {s} <span className="opacity-70">({count(s)})</span>
            </button>
          ))}
        </div>
        <select value={source} onChange={(e) => setSource(e.target.value as SourceFilter)} className="input !w-auto !py-1.5 text-xs" aria-label="Filter by source">
          <option value="all">All sources</option>
          <option value="google">Google</option>
          <option value="website">Website</option>
        </select>
        {googleReviewUrl && (
          <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-maroon underline">
            Your Google review link <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      <Panel>
        <div className="px-5 pt-4">
          <ErrorNote error={error} />
        </div>
        {list.length === 0 ? (
          <EmptyState title="Nothing here" text={status === "pending" ? "No reviews are waiting for approval." : "No reviews match these filters."} />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((r) => (
              <li key={r.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[1fr_auto]">
                <div className="flex gap-3">
                  {r.authorPhotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.authorPhotoUrl} alt="" width={36} height={36} referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon font-display text-cream">{r.name.charAt(0)}</span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      {r.authorUrl ? (
                        <a href={r.authorUrl} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                          {r.name}
                        </a>
                      ) : (
                        <span className="font-semibold">{r.name}</span>
                      )}
                      <span className="inline-flex" aria-label={`${r.rating} out of 5`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={cn("h-3.5 w-3.5", i < r.rating ? "fill-gold text-gold" : "text-line")} />
                        ))}
                      </span>
                      <span className="text-xs text-ink-muted">{formatDate(r.publishedAt ?? r.createdAt)}</span>
                      {r.source === "google" ? <Badge tone="brand">Google</Badge> : <Badge>Website</Badge>}
                      {r.productName && <Badge>{r.productName}</Badge>}
                      {r.status === "pending" && <Badge tone="warn">Pending</Badge>}
                      {r.status === "rejected" && <Badge tone="bad">Rejected</Badge>}
                      {r.isFeatured && <Badge tone="good">Featured</Badge>}
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">{r.comment || <em className="text-ink-muted">Rating only, no text.</em>}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {r.status !== "approved" && (
                    <button type="button" disabled={busy} onClick={() => patch(r.id, { status: "approved" })} className="btn-outline !px-3 !py-1.5 text-xs">
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {r.status !== "rejected" && (
                    <button type="button" disabled={busy} onClick={() => patch(r.id, { status: "rejected" })} className="btn-outline !px-3 !py-1.5 text-xs">
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  )}
                  <Switch label="Featured on homepage" checked={r.isFeatured} disabled={busy || r.status === "rejected"} onChange={(v) => patch(r.id, { isFeatured: v })} />
                  <DeleteButton busy={busy} onConfirm={() => run(() => adminFetch(`/api/admin/reviews/${r.id}`, "DELETE"))} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AddGoogleReview open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function AddGoogleReview({ open, onClose }: { open: boolean; onClose: () => void }) {
  const empty = { name: "", rating: 5, comment: "", publishedAt: "", authorUrl: "", authorPhotoUrl: "", isFeatured: false };
  const [d, setD] = useState(empty);
  const { run, busy, error } = useMutation();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(() => adminFetch("/api/admin/reviews", "POST", d));
    if (ok) {
      setD(empty);
      onClose();
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Add a Google review"
      footer={
        <SaveButton form="add-google-review" busy={busy}>
          Save review
        </SaveButton>
      }
    >
      <form id="add-google-review" onSubmit={save} className="space-y-4">
        <p className="text-sm text-ink-muted">Copy a real review from your Google Business Profile. It's saved as approved.</p>
        <ErrorNote error={error} />
        <Field label="Reviewer name" htmlFor="gr-name">
          <input id="gr-name" required maxLength={80} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className="input" />
        </Field>
        <Field label="Rating" htmlFor="gr-rating">
          <select id="gr-rating" value={d.rating} onChange={(e) => setD({ ...d, rating: Number(e.target.value) })} className="input">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)} ({n})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Review text" htmlFor="gr-text">
          <textarea id="gr-text" rows={5} maxLength={4000} value={d.comment} onChange={(e) => setD({ ...d, comment: e.target.value })} className="input" />
        </Field>
        <Field label="Date posted on Google" htmlFor="gr-date">
          <input id="gr-date" type="date" value={d.publishedAt} onChange={(e) => setD({ ...d, publishedAt: e.target.value })} className="input" />
        </Field>
        <Field label="Reviewer's Google profile link (optional)" htmlFor="gr-url" hint="Must start with https://">
          <input id="gr-url" type="url" value={d.authorUrl} onChange={(e) => setD({ ...d, authorUrl: e.target.value })} className="input" />
        </Field>
        <Switch label="Feature on homepage" checked={d.isFeatured} onChange={(v) => setD({ ...d, isFeatured: v })} />
      </form>
    </Drawer>
  );
}
