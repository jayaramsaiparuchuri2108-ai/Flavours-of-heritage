"use client";

import { AlertTriangle, History, Minus, Plus, Search, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { StockAdjustment } from "@/db/schema";
import { cn, formatDate, formatINR, LOW_STOCK_THRESHOLD } from "@/lib/utils";
import { adminFetch, Badge, EmptyState, ErrorNote, PageHeader, Panel, SaveButton, useMutation } from "./ui";

type Row = { id: number; sku: string; label: string; stock: number; price: number; productId: number; productName: string; isActive: boolean; category: string | null };
type Filter = "all" | "low" | "out";

const REASONS = [
  { value: "restock", label: "Restock / new batch" },
  { value: "correction", label: "Stock count correction" },
  { value: "damaged", label: "Damaged / leaked" },
  { value: "expired", label: "Expired" },
  { value: "return", label: "Customer return" },
  { value: "other", label: "Other" },
] as const;
const REASON_LABEL: Record<string, string> = { ...Object.fromEntries(REASONS.map((r) => [r.value, r.label])), product_editor: "Product editor" };

export function InventoryManager({ rows, history, initialQuery, initialFilter }: { rows: Row[]; history: StockAdjustment[]; initialQuery: string; initialFilter: Filter }) {
  const [q, setQ] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>(initialFilter);
  /** variantId → new absolute stock the admin typed (relative to the loaded value). */
  const [pending, setPending] = useState<Record<number, number>>({});
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkValue, setBulkValue] = useState(10);
  const [reason, setReason] = useState<(typeof REASONS)[number]["value"]>("restock");
  const [note, setNote] = useState("");
  const [historyQ, setHistoryQ] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const { run, busy, error } = useMutation();

  const counts = useMemo(
    () => ({
      low: rows.filter((r) => r.stock > 0 && r.stock <= LOW_STOCK_THRESHOLD).length,
      out: rows.filter((r) => r.stock === 0).length,
      units: rows.reduce((s, r) => s + r.stock, 0),
      value: rows.reduce((s, r) => s + r.stock * r.price, 0),
    }),
    [rows],
  );

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "low" && !(r.stock <= LOW_STOCK_THRESHOLD)) return false;
      if (filter === "out" && r.stock !== 0) return false;
      return !t || r.productName.toLowerCase().includes(t) || r.sku.toLowerCase().includes(t) || (r.category ?? "").toLowerCase().includes(t);
    });
  }, [rows, q, filter]);

  const changes = Object.entries(pending)
    .map(([id, next]) => {
      const row = rows.find((r) => r.id === Number(id));
      return row ? { variantId: row.id, delta: next - row.stock } : null;
    })
    .filter((c): c is { variantId: number; delta: number } => !!c && c.delta !== 0);

  const setRow = (row: Row, next: number) =>
    setPending((p) => {
      const value = Math.max(0, Math.round(next));
      const copy = { ...p };
      if (value === row.stock) delete copy[row.id];
      else copy[row.id] = value;
      return copy;
    });

  const applyBulk = (mode: "add" | "set") => {
    for (const id of selected) {
      const row = rows.find((r) => r.id === id);
      if (!row) continue;
      const base = pending[id] ?? row.stock;
      setRow(row, mode === "add" ? base + bulkValue : bulkValue);
    }
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!changes.length) return;
    // Deltas, not absolute values: an order placed after this page loaded isn't overwritten.
    const res = await run(() =>
      adminFetch<{ updated: number; logged: number }>("/api/admin/inventory", "POST", {
        changes: changes.map((c) => ({ variantId: c.variantId, mode: "delta", value: c.delta })),
        reason,
        note,
      }),
    );
    if (res) {
      setPending({});
      setSelected(new Set());
      setNote("");
      setSaved(`Saved ${res.logged} stock change${res.logged === 1 ? "" : "s"}.`);
      setTimeout(() => setSaved(null), 4000);
    }
  }

  const allVisibleSelected = list.length > 0 && list.every((r) => selected.has(r.id));
  const filteredHistory = history.filter((h) => {
    const t = historyQ.trim().toLowerCase();
    return !t || h.sku.toLowerCase().includes(t) || h.productName.toLowerCase().includes(t);
  });

  return (
    <>
      <PageHeader title="Inventory" description="Adjust stock with a reason — every change is recorded in the history below." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Pack variants", value: rows.length.toLocaleString("en-IN"), tone: "" },
          { label: "Units on hand", value: counts.units.toLocaleString("en-IN"), tone: "" },
          { label: `Low stock (≤ ${LOW_STOCK_THRESHOLD})`, value: counts.low.toString(), tone: counts.low ? "text-amber-700" : "" },
          { label: "Out of stock", value: counts.out.toString(), tone: counts.out ? "text-red-700" : "" },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-line bg-ivory p-5 shadow-[var(--shadow-soft)]">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">{k.label}</p>
            <p className={cn("mt-2 font-display text-4xl font-semibold text-ink", k.tone)}>{k.value}</p>
          </div>
        ))}
      </div>

      <form onSubmit={save}>
        <Panel>
          <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product, SKU or category" className="input !pl-10" aria-label="Search inventory" />
            </div>
            <div role="tablist" aria-label="Stock filter" className="flex gap-1.5">
              {(
                [
                  ["all", `All (${rows.length})`],
                  ["low", `Low (${counts.low + counts.out})`],
                  ["out", `Out (${counts.out})`],
                ] as const
              ).map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={cn("rounded-full px-3.5 py-2 text-xs font-semibold", filter === k ? "bg-maroon text-cream" : "bg-sand/70 text-ink-soft hover:text-ink")}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {selected.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-sand/50 px-4 py-3 text-sm">
              <span className="font-semibold">{selected.size} selected</span>
              <input type="number" min={0} value={bulkValue} onChange={(e) => setBulkValue(Math.max(0, Number(e.target.value)))} className="input !w-24 !py-1.5" aria-label="Bulk quantity" />
              <button type="button" onClick={() => applyBulk("add")} className="btn-outline !px-3 !py-1.5 text-xs">
                Add +{bulkValue}
              </button>
              <button type="button" onClick={() => applyBulk("set")} className="btn-outline !px-3 !py-1.5 text-xs">
                Set to {bulkValue}
              </button>
              <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-xs font-semibold text-ink-muted hover:text-ink">
                Clear selection
              </button>
            </div>
          )}

          {list.length === 0 ? (
            <EmptyState title="Nothing here" text={filter === "all" ? "No variants match your search." : "No variants in this stock range — nice."} />
          ) : (
            <div className="max-h-[60vh] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-sand text-left text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all visible"
                        checked={allVisibleSelected}
                        onChange={(e) => setSelected((s) => {
                          const next = new Set(s);
                          for (const r of list) e.target.checked ? next.add(r.id) : next.delete(r.id);
                          return next;
                        })}
                        className="accent-maroon"
                      />
                    </th>
                    <th className="px-4 py-3 font-semibold">Product · pack</th>
                    <th className="px-4 py-3 font-semibold">SKU</th>
                    <th className="px-4 py-3 font-semibold">In stock</th>
                    <th className="px-4 py-3 font-semibold">New stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((r) => {
                    const next = pending[r.id];
                    const changed = next !== undefined;
                    const value = next ?? r.stock;
                    return (
                      <tr key={r.id} className={cn("hover:bg-sand/30", changed && "bg-gold/10", !r.isActive && "opacity-60")}>
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            aria-label={`Select ${r.productName} ${r.label}`}
                            checked={selected.has(r.id)}
                            onChange={(e) => setSelected((s) => {
                              const n = new Set(s);
                              e.target.checked ? n.add(r.id) : n.delete(r.id);
                              return n;
                            })}
                            className="accent-maroon"
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-semibold">{r.productName}</span> <span className="text-ink-muted">· {r.label}</span>
                          <span className="block text-xs text-ink-muted">
                            {r.category ?? "Uncategorised"} · {formatINR(r.price)}
                            {!r.isActive && " · hidden"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs">{r.sku}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone={r.stock === 0 ? "bad" : r.stock <= LOW_STOCK_THRESHOLD ? "warn" : "good"}>
                            {r.stock === 0 && <AlertTriangle className="mr-1 h-3 w-3" />}
                            {r.stock}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => setRow(r, value - 1)} className="rounded-full p-1.5 text-ink-muted hover:bg-sand hover:text-ink" aria-label={`Decrease ${r.sku}`}>
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input type="number" min={0} value={value} onChange={(e) => setRow(r, Number(e.target.value))} className={cn("input !w-20 !px-2 !py-1.5 text-center tabular-nums", changed && "!border-gold")} aria-label={`New stock for ${r.sku}`} />
                            <button type="button" onClick={() => setRow(r, value + 1)} className="rounded-full p-1.5 text-ink-muted hover:bg-sand hover:text-ink" aria-label={`Increase ${r.sku}`}>
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            {changed && (
                              <span className={cn("ml-1 text-xs font-bold tabular-nums", value > r.stock ? "text-leaf" : "text-maroon")}>
                                {value > r.stock ? "+" : ""}
                                {value - r.stock}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-3 border-t border-line bg-ivory p-4">
            <label className="text-xs font-semibold text-ink-soft">
              Reason
              <select value={reason} onChange={(e) => setReason(e.target.value as typeof reason)} className="input mt-1 !py-2">
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-[200px] flex-1 text-xs font-semibold text-ink-soft">
              Note (optional)
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Batch no., supplier, damage details…" className="input mt-1 !py-2" />
            </label>
            {changes.length > 0 && (
              <button type="button" onClick={() => setPending({})} className="btn-outline !py-2.5">
                <Undo2 className="h-4 w-4" /> Discard
              </button>
            )}
            <SaveButton busy={busy} disabled={busy || changes.length === 0}>
              {changes.length ? `Save ${changes.length} change${changes.length === 1 ? "" : "s"}` : "No changes"}
            </SaveButton>
            <div className="w-full space-y-2">
              <ErrorNote error={error} />
              {saved && (
                <p role="status" className="text-sm font-semibold text-leaf">
                  {saved}
                </p>
              )}
            </div>
          </div>
        </Panel>
      </form>

      <Panel
        className="mt-6"
        title="Stock history"
        action={<input value={historyQ} onChange={(e) => setHistoryQ(e.target.value)} placeholder="Filter by SKU or product" className="input !w-56 !py-1.5 text-xs" aria-label="Filter stock history" />}
      >
        {filteredHistory.length === 0 ? (
          <EmptyState title="No stock changes yet" text="Adjustments made here or in the product editor appear in this log." />
        ) : (
          <ul className="max-h-[420px] divide-y divide-line overflow-auto">
            {filteredHistory.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <History className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
                <span className="min-w-[180px] flex-1">
                  <span className="font-semibold">{h.productName}</span> <span className="text-ink-muted">· {h.label}</span>
                  <span className="block font-mono text-[11px] text-ink-muted">{h.sku}</span>
                </span>
                <span className={cn("w-14 text-right font-bold tabular-nums", h.delta > 0 ? "text-leaf" : "text-maroon")}>
                  {h.delta > 0 ? "+" : ""}
                  {h.delta}
                </span>
                <span className="w-20 text-xs tabular-nums text-ink-muted">
                  {h.stockBefore} → {h.stockAfter}
                </span>
                <span className="w-44">
                  <Badge tone={h.reason === "damaged" || h.reason === "expired" ? "warn" : h.reason === "restock" ? "good" : "neutral"}>{REASON_LABEL[h.reason] ?? h.reason}</Badge>
                  {h.note && <span className="block truncate text-xs text-ink-muted" title={h.note}>{h.note}</span>}
                </span>
                <span className="w-44 text-right text-xs text-ink-muted">
                  {formatDate(h.createdAt, true)}
                  {h.actor && <span className="block truncate">{h.actor}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
