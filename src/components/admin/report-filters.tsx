"use client";

import { CalendarRange, Download, Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cn, ORDER_STATUSES, STATUS_LABEL } from "@/lib/utils";

const PRESETS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
] as const;

type Props = { range: string; from: string; to: string; status: string; payment: string; today: string; label: string };

export function ReportFilters({ range, from, to, status, payment, today, label }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [customOpen, setCustomOpen] = useState(range === "custom");
  const [cFrom, setCFrom] = useState(from);
  const [cTo, setCTo] = useState(to);

  const params = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { range, from: range === "custom" ? from : undefined, to: range === "custom" ? to : undefined, status, payment, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v && v !== "all") p.set(k, v);
    if (merged.range !== "custom") {
      p.delete("from");
      p.delete("to");
    }
    return p;
  };
  const go = (patch: Record<string, string | undefined>) => startTransition(() => router.push(`${pathname}?${params(patch)}`, { scroll: false }));
  const exportHref = (type: string) => `/api/admin/reports/export?${params({ type })}`;

  return (
    <div className="rounded-2xl border border-line bg-ivory p-4 shadow-[var(--shadow-soft)]">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Date range" className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={range === p.key}
              onClick={() => {
                setCustomOpen(false);
                go({ range: p.key });
              }}
              className={cn("rounded-full px-3.5 py-1.5 text-xs font-semibold transition", range === p.key ? "bg-maroon text-cream" : "bg-sand/70 text-ink-soft hover:bg-sand hover:text-ink")}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={range === "custom"}
            aria-expanded={customOpen}
            onClick={() => setCustomOpen((v) => !v)}
            className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition", range === "custom" ? "bg-maroon text-cream" : "bg-sand/70 text-ink-soft hover:bg-sand hover:text-ink")}
          >
            <CalendarRange className="h-3.5 w-3.5" /> Custom
          </button>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="rf-status">
            Order status
          </label>
          <select id="rf-status" value={status} onChange={(e) => go({ status: e.target.value })} className="input !w-auto !rounded-full !py-1.5 !pl-3 !pr-8 text-xs">
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="rf-payment">
            Payment method
          </label>
          <select id="rf-payment" value={payment} onChange={(e) => go({ payment: e.target.value })} className="input !w-auto !rounded-full !py-1.5 !pl-3 !pr-8 text-xs">
            <option value="all">All payments</option>
            <option value="cod">Cash on Delivery</option>
            <option value="online">Online</option>
          </select>
        </div>
      </div>

      {customOpen && (
        <form
          className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (cFrom && cTo) go({ range: "custom", from: cFrom, to: cTo });
          }}
        >
          <label className="text-xs font-semibold text-ink-soft">
            From
            <input type="date" required max={today} value={cFrom} onChange={(e) => setCFrom(e.target.value)} className="input mt-1 !py-1.5 text-sm" />
          </label>
          <label className="text-xs font-semibold text-ink-soft">
            To
            <input type="date" required max={today} min={cFrom} value={cTo} onChange={(e) => setCTo(e.target.value)} className="input mt-1 !py-1.5 text-sm" />
          </label>
          <button type="submit" className="btn-primary !px-5 !py-2 text-xs">
            Apply
          </button>
          <p className="w-full text-[11px] text-ink-muted">Dates are in India Standard Time. Ranges are capped at 366 days.</p>
        </form>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="flex items-center gap-2 text-xs text-ink-muted" aria-live="polite">
          {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Showing <strong className="text-ink">{label}</strong>
          {status !== "all" && <> · {STATUS_LABEL[status as keyof typeof STATUS_LABEL] ?? status}</>}
          {payment !== "all" && <> · {payment === "cod" ? "COD" : "Online"}</>}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {[
            { type: "orders", label: "Orders CSV" },
            { type: "items", label: "Items CSV" },
            { type: "summary", label: "Revenue summary CSV" },
          ].map((x) => (
            <a key={x.type} href={exportHref(x.type)} download className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-maroon hover:text-maroon">
              <Download className="h-3.5 w-3.5" /> {x.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
