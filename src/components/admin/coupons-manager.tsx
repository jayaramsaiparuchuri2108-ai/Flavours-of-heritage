"use client";

import { Pencil, Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import type { Coupon } from "@/db/schema";
import { cn, formatDate, formatINR } from "@/lib/utils";
import { adminFetch, Badge, DeleteButton, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

type Draft = {
  id?: number;
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  expiresAt: string;
  usageLimit: number | null;
  isActive: boolean;
  spinEligible: boolean;
  spinLabel: string;
  spinWeight: number;
};

const toDraft = (c: Coupon): Draft => ({
  id: c.id,
  code: c.code,
  description: c.description,
  type: c.type,
  value: c.value,
  minOrder: c.minOrder,
  maxDiscount: c.maxDiscount,
  expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 10) : "",
  usageLimit: c.usageLimit,
  isActive: c.isActive,
  spinEligible: c.spinEligible,
  spinLabel: c.spinLabel,
  spinWeight: c.spinWeight,
});

const toPayload = (d: Draft) => ({ ...d, id: undefined, expiresAt: d.expiresAt ? new Date(`${d.expiresAt}T23:59:59+05:30`).toISOString() : null });

export function CouponsManager({ coupons }: { coupons: Coupon[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy, error, setError } = useMutation();
  const spin = coupons.filter((c) => c.spinEligible && c.isActive);
  const totalWeight = spin.reduce((s, c) => s + c.spinWeight, 0) || 1;

  const expired = (c: Coupon) => !!c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
  const exhausted = (c: Coupon) => c.usageLimit !== null && c.usedCount >= c.usageLimit;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const ok = await run(() => (draft.id ? adminFetch(`/api/admin/coupons/${draft.id}`, "PUT", toPayload(draft)) : adminFetch("/api/admin/coupons", "POST", toPayload(draft))));
    if (ok) setDraft(null);
  }

  return (
    <>
      <PageHeader
        title="Coupons & Spin Wheel"
        description="Discount codes for checkout and the daily Spin & Win wheel."
        actions={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setError(null);
              setDraft({ code: "", description: "", type: "percent", value: 10, minOrder: 0, maxDiscount: null, expiresAt: "", usageLimit: null, isActive: true, spinEligible: false, spinLabel: "", spinWeight: 1 });
            }}
          >
            <Plus className="h-4 w-4" /> New coupon
          </button>
        }
      />
      {!draft && <ErrorNote error={error} />}

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="All coupons">
          {coupons.length === 0 ? (
            <EmptyState title="No coupons yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand/50 text-left text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Discount</th>
                    <th className="px-4 py-3 font-semibold">Rules</th>
                    <th className="px-4 py-3 font-semibold">Used</th>
                    <th className="px-4 py-3 font-semibold">Active</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {coupons.map((c) => (
                    <tr key={c.id} className={cn("hover:bg-sand/40", (!c.isActive || expired(c)) && "opacity-60")}>
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold tracking-wider">{c.code}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {c.spinEligible && (
                            <Badge tone="brand">
                              <Sparkles className="mr-1 h-3 w-3" /> Spin
                            </Badge>
                          )}
                          {expired(c) && <Badge tone="bad">Expired</Badge>}
                          {exhausted(c) && <Badge tone="warn">Limit reached</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {c.type === "percent" ? `${c.value}%` : formatINR(c.value)}
                        {c.maxDiscount ? <span className="block text-xs font-normal text-ink-muted">max {formatINR(c.maxDiscount)}</span> : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-soft">
                        {c.minOrder ? `Min ${formatINR(c.minOrder)}` : "No minimum"}
                        <br />
                        {c.expiresAt ? `Until ${formatDate(c.expiresAt)}` : "No expiry"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {c.usedCount}
                        {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                      </td>
                      <td className="px-4 py-3">
                        <Switch label="" checked={c.isActive} disabled={busy} onChange={(v) => run(() => adminFetch(`/api/admin/coupons/${c.id}`, "PUT", toPayload({ ...toDraft(c), isActive: v })))} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => setDraft(toDraft(c))} className="rounded-full p-2 text-ink-muted hover:bg-sand hover:text-maroon" aria-label={`Edit ${c.code}`}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <DeleteButton busy={busy} onConfirm={() => run(() => adminFetch(`/api/admin/coupons/${c.id}`, "DELETE"))} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Spin wheel segments">
          {spin.length === 0 ? (
            <EmptyState title="Wheel is empty" text="Mark active coupons as spin-eligible to add segments." />
          ) : (
            <ul className="space-y-3 p-5">
              {spin.map((c) => (
                <li key={c.id}>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{c.spinLabel || c.code}</span>
                    <span className="text-ink-muted">
                      {c.code} · {Math.round((c.spinWeight / totalWeight) * 100)}% chance
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand">
                    <div className="h-full rounded-full bg-gradient-to-r from-maroon to-saffron" style={{ width: `${(c.spinWeight / totalWeight) * 100}%` }} />
                  </div>
                </li>
              ))}
              <li className="pt-2 text-xs text-ink-muted">Weights decide how often each segment wins. Customers get one spin per day.</li>
            </ul>
          )}
        </Panel>
      </div>

      <Drawer
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? `Edit ${draft.code}` : "New coupon"}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDraft(null)} className="btn-outline">
              Cancel
            </button>
            <SaveButton form="coupon-form" busy={busy} />
          </div>
        }
      >
        {draft && (
          <form id="coupon-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <ErrorNote error={error} />
            </div>
            <Field label="Code" htmlFor="cp-code">
              <input id="cp-code" required value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase().replace(/\s/g, "") })} className="input font-mono uppercase tracking-wider" />
            </Field>
            <Field label="Type" htmlFor="cp-type">
              <select id="cp-type" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as Draft["type"] })} className="input">
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat amount (₹)</option>
              </select>
            </Field>
            <Field label={draft.type === "percent" ? "Percent off" : "Amount off (₹)"} htmlFor="cp-val">
              <input id="cp-val" type="number" min={1} max={draft.type === "percent" ? 90 : undefined} required value={draft.value} onChange={(e) => setDraft({ ...draft, value: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Max discount (₹)" htmlFor="cp-max" hint="Optional cap for % coupons">
              <input id="cp-max" type="number" min={1} value={draft.maxDiscount ?? ""} onChange={(e) => setDraft({ ...draft, maxDiscount: e.target.value ? Number(e.target.value) : null })} className="input" />
            </Field>
            <Field label="Minimum order (₹)" htmlFor="cp-min">
              <input id="cp-min" type="number" min={0} value={draft.minOrder} onChange={(e) => setDraft({ ...draft, minOrder: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Usage limit" htmlFor="cp-limit" hint="Total uses across all customers">
              <input id="cp-limit" type="number" min={1} value={draft.usageLimit ?? ""} onChange={(e) => setDraft({ ...draft, usageLimit: e.target.value ? Number(e.target.value) : null })} className="input" placeholder="Unlimited" />
            </Field>
            <Field label="Expires on" htmlFor="cp-exp" hint="Valid until 11:59 PM IST">
              <input id="cp-exp" type="date" value={draft.expiresAt} onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })} className="input" />
            </Field>
            <div className="flex items-end pb-2">
              <Switch label="Active" checked={draft.isActive} onChange={(v) => setDraft({ ...draft, isActive: v })} />
            </div>
            <Field label="Description" htmlFor="cp-desc" className="sm:col-span-2">
              <input id="cp-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="input" placeholder="Shown to customers when they win/apply it" />
            </Field>
            <div className="rounded-2xl bg-ivory p-4 ring-1 ring-line sm:col-span-2">
              <Switch label="Include in the Spin & Win wheel" checked={draft.spinEligible} onChange={(v) => setDraft({ ...draft, spinEligible: v })} />
              {draft.spinEligible && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Wheel label" htmlFor="cp-sl" hint="Max 14 characters, e.g. 10% OFF">
                    <input id="cp-sl" maxLength={14} value={draft.spinLabel} onChange={(e) => setDraft({ ...draft, spinLabel: e.target.value })} className="input" />
                  </Field>
                  <Field label="Win weight" htmlFor="cp-sw" hint="Higher = more likely">
                    <input id="cp-sw" type="number" min={1} max={100} value={draft.spinWeight} onChange={(e) => setDraft({ ...draft, spinWeight: Number(e.target.value) })} className="input" />
                  </Field>
                </div>
              )}
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}
