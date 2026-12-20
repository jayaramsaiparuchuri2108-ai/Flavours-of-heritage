"use client";

import { ExternalLink, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReturnRequest, ReturnStatus } from "@/db/schema";
import { RETURN_REASON_LABEL, RETURN_RESOLUTIONS, RETURN_STATUS_LABEL, RETURN_STATUS_TONE, RETURN_TRANSITIONS, RETURN_WINDOW_DAYS } from "@/lib/returns";
import { cn, formatDate, formatINR } from "@/lib/utils";
import { adminFetch, Badge, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

const TABS: (ReturnStatus | "all")[] = ["all", "requested", "approved", "received", "resolved", "rejected"];

export function ReturnsManager({ returns, counts, status, q }: { returns: ReturnRequest[]; counts: Record<string, number>; status: ReturnStatus | "all"; q: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(q);
  const [open, setOpen] = useState<ReturnRequest | null>(null);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  useEffect(() => {
    if (open) setOpen(returns.find((r) => r.id === open.id) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returns]);

  const nav = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(status !== "all" ? { status } : {}), ...(query ? { q: query } : {}), ...patch });
    for (const [k, v] of [...p.entries()]) if (!v || v === "all") p.delete(k);
    router.push(`${pathname}?${p}`);
  };

  return (
    <>
      <PageHeader title="Returns" description={`Wrong-product reports only · eligible products · ${RETURN_WINDOW_DAYS}-day window after delivery`} />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div role="tablist" aria-label="Return status" className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={status === t} onClick={() => nav({ status: t })} className={cn("shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold", status === t ? "bg-maroon text-cream" : "bg-sand/70 text-ink-soft hover:text-ink")}>
                {t === "all" ? "All" : RETURN_STATUS_LABEL[t]} <span className="opacity-70">({t === "all" ? total : (counts[t] ?? 0)})</span>
              </button>
            ))}
          </div>
          <form
            className="relative lg:ml-auto lg:w-80"
            onSubmit={(e) => {
              e.preventDefault();
              nav({ q: query });
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Return / order no., email, name" className="input !pl-10" aria-label="Search returns" />
          </form>
        </div>

        {returns.length === 0 ? (
          <EmptyState title="No return requests" text="Customers can report a wrong product from My Orders on delivered orders with eligible items." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand/50 text-left text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Request</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {returns.map((r) => (
                  <tr key={r.id} className="cursor-pointer hover:bg-sand/40" onClick={() => setOpen(r)}>
                    <td className="px-4 py-3">
                      <button type="button" className="font-semibold hover:text-maroon">
                        {r.returnNumber}
                      </button>
                      <p className="text-xs text-ink-muted">
                        {r.orderNumber} · {formatDate(r.createdAt, true)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {r.customerName}
                      <p className="text-xs text-ink-muted">{r.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{r.items.map((i) => `${i.name} ${i.label} ×${i.quantity}`).join(", ")}</td>
                    <td className="px-4 py-3">
                      <Badge tone={RETURN_STATUS_TONE[r.status]}>{RETURN_STATUS_LABEL[r.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <ReturnDrawer request={open} onClose={() => setOpen(null)} />
    </>
  );
}

function ReturnDrawer({ request: r, onClose }: { request: ReturnRequest | null; onClose: () => void }) {
  const [status, setStatus] = useState<ReturnStatus>("requested");
  const [resolution, setResolution] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [notify, setNotify] = useState(true);
  const { run, busy, error, setError } = useMutation();

  useEffect(() => {
    if (!r) return;
    setStatus(r.status);
    setResolution(r.resolution);
    setAdminNote(r.adminNote);
    setCustomerNote("");
    setNotify(true);
    setError(null);
  }, [r, setError]);

  if (!r) return <Drawer open={false} onClose={onClose} title="">{null}</Drawer>;
  const options: ReturnStatus[] = [r.status, ...RETURN_TRANSITIONS[r.status]];
  const final = RETURN_TRANSITIONS[r.status].length === 0;
  const value = r.items.reduce((s, i) => s + i.price * i.quantity, 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!r) return;
    await run(() => adminFetch(`/api/admin/returns/${r.id}`, "PATCH", { status, resolution, adminNote, customerNote, notify }));
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={r.returnNumber}
      footer={
        <div className="flex items-center justify-between gap-3">
          <Switch label="Email the customer" checked={notify} onChange={setNotify} />
          <SaveButton form="return-form" busy={busy}>
            Save
          </SaveButton>
        </div>
      }
    >
      <form id="return-form" onSubmit={save} className="space-y-6">
        <ErrorNote error={error} />
        <div className="rounded-2xl bg-ivory p-4 ring-1 ring-line">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone={RETURN_STATUS_TONE[r.status]}>{RETURN_STATUS_LABEL[r.status]}</Badge>
            <Link href={`/admin/orders?q=${r.orderNumber}`} className="inline-flex items-center gap-1 text-xs font-semibold text-maroon">
              Order {r.orderNumber} <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
          <p className="mt-3 text-sm">
            <strong>{r.customerName}</strong> · {r.email}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Reason: {RETURN_REASON_LABEL} · reported {formatDate(r.createdAt, true)}
          </p>
        </div>

        <div>
          <p className="label">Items reported ({formatINR(value)})</p>
          <ul className="space-y-2">
            {r.items.map((i) => (
              <li key={i.variantId} className="flex items-center gap-3 rounded-xl bg-ivory p-2.5 ring-1 ring-line text-sm">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">{i.image && <Image src={i.image} alt="" fill sizes="40px" className="object-cover" />}</span>
                <span className="flex-1">
                  {i.name} · {i.label}
                  <span className="block font-mono text-[11px] text-ink-muted">{i.sku}</span>
                </span>
                <span className="font-semibold">×{i.quantity}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="label">Customer&apos;s description</p>
          <p className="whitespace-pre-wrap rounded-xl bg-sand/50 p-3 text-sm">{r.description}</p>
          {r.photoUrls.map((u) => (
            <a key={u} href={u} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-maroon">
              Photo link <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="rt-status" hint={final ? "This request is closed." : undefined}>
            <select id="rt-status" value={status} disabled={final} onChange={(e) => setStatus(e.target.value as ReturnStatus)} className="input">
              {options.map((s) => (
                <option key={s} value={s}>
                  {RETURN_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Resolution" htmlFor="rt-res" hint={status === "resolved" ? "Required to resolve." : undefined}>
            <select id="rt-res" value={resolution} onChange={(e) => setResolution(e.target.value)} className="input">
              <option value="">—</option>
              {RETURN_RESOLUTIONS.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Message to customer (optional)" htmlFor="rt-cnote" className="sm:col-span-2" hint="Included in the email and shown in the request history.">
            <textarea id="rt-cnote" rows={2} value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} maxLength={500} className="input" placeholder="e.g. Replacement Gongura 500g dispatched via DTDC, AWB 123…" />
          </Field>
          <Field label="Internal note" htmlFor="rt-anote" className="sm:col-span-2" hint="Only visible to admins.">
            <textarea id="rt-anote" rows={2} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} maxLength={1000} className="input" />
          </Field>
        </div>
        <p className="text-[11px] text-ink-muted">
          Stock isn&apos;t changed automatically — the returned jar is a different product from the one ordered. If it can be resold, add it back in{" "}
          <Link href="/admin/inventory" className="font-semibold text-maroon">
            Inventory
          </Link>{" "}
          with reason &ldquo;Customer return&rdquo;.
        </p>

        <div>
          <p className="label">History</p>
          <ol className="space-y-2 border-l-2 border-line pl-4 text-sm">
            {r.statusHistory.map((h, i) => (
              <li key={i}>
                <strong>{RETURN_STATUS_LABEL[h.status as ReturnStatus] ?? h.status}</strong> <span className="text-xs text-ink-muted">· {formatDate(h.at, true)}</span>
                {h.note && <p className="text-xs text-ink-soft">{h.note}</p>}
              </li>
            ))}
          </ol>
        </div>
      </form>
    </Drawer>
  );
}
