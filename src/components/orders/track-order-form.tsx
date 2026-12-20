"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Loader2, PackageSearch } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { cn, formatDate, formatINR, STATUS_LABEL, STATUS_TONE } from "@/lib/utils";
import { StatusTimeline } from "./status-timeline";

type Tracked = {
  orderNumber: string;
  status: string;
  createdAt: string;
  total: number;
  paymentMethod: string;
  trackingNumber: string;
  courier: string;
  city: string;
  items: { name: string; label: string; quantity: number; image: string }[];
  history: { status: string; at: string; note?: string }[];
};

export function TrackOrderForm({ initialOrder, initialContact }: { initialOrder: string; initialContact: string }) {
  const [order, setOrder] = useState(initialOrder);
  const [contact, setContact] = useState(initialContact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Tracked | null>(null);

  const lookup = useCallback(async (o: string, c: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/track?order=${encodeURIComponent(o.trim())}&contact=${encodeURIComponent(c.trim())}`);
      const data = (await res.json()) as { order?: Tracked; error?: string };
      if (!res.ok || !data.order) throw new Error(data.error ?? "Order not found.");
      setResult(data.order);
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Order not found.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrder && initialContact) void lookup(initialOrder, initialContact);
  }, [initialOrder, initialContact, lookup]);

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup(order, contact);
        }}
        className="card grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-8"
      >
        <div>
          <label htmlFor="order" className="label">
            Order ID
          </label>
          <input id="order" required value={order} onChange={(e) => setOrder(e.target.value.toUpperCase())} placeholder="FOH-XXXXXX" className="input uppercase" />
        </div>
        <div>
          <label htmlFor="contact" className="label">
            Email or phone
          </label>
          <input id="contact" required value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.com" className="input" />
        </div>
        <button type="submit" disabled={busy} className="btn-primary !py-3">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageSearch className="h-4 w-4" />} Track
        </button>
      </form>

      <AnimatePresence mode="wait">
        {error && (
          <motion.p key="err" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-6 rounded-2xl bg-maroon/10 p-4 text-center text-sm text-maroon">
            {error}
          </motion.p>
        )}
        {result && (
          <motion.div key={result.orderNumber} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card mt-8 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand/50 px-6 py-4">
              <div>
                <p className="font-display text-2xl">{result.orderNumber}</p>
                <p className="text-xs text-ink-muted">
                  Placed {formatDate(result.createdAt, true)} · {formatINR(result.total)} · {result.paymentMethod === "cod" ? "COD" : "Online"}
                </p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_TONE[result.status])}>{STATUS_LABEL[result.status]}</span>
            </div>
            <div className="space-y-6 p-6">
              <StatusTimeline status={result.status} history={result.history} />
              {result.trackingNumber && (
                <p className="rounded-xl bg-gold/10 p-3 text-sm">
                  Courier tracking number: <strong>{result.trackingNumber}</strong>
                  {result.courier ? ` (${result.courier})` : ""}
                </p>
              )}
              <ul className="grid gap-3 sm:grid-cols-2">
                {result.items.map((i, idx) => (
                  <li key={idx} className="flex items-center gap-3 rounded-xl bg-ivory p-2 ring-1 ring-line">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">{i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}</span>
                    <span className="text-sm">
                      <span className="font-semibold">{i.name}</span>
                      <span className="block text-xs text-ink-muted">
                        {i.label} × {i.quantity}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {result.history.length > 0 && (
                <div>
                  <p className="label">Updates</p>
                  <ul className="space-y-2 border-l-2 border-line pl-4 text-sm">
                    {[...result.history].reverse().map((h, i) => (
                      <li key={i}>
                        <span className="font-semibold">{STATUS_LABEL[h.status] ?? h.status}</span> <span className="text-xs text-ink-muted">· {formatDate(h.at, true)}</span>
                        {h.note && <p className="text-ink-soft">{h.note}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
