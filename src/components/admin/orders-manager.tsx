"use client";

import { Mail, MapPin, Phone, Search } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Order } from "@/db/schema";
import { cn, formatDate, formatINR, ORDER_STATUSES, STATUS_LABEL, STATUS_TONE } from "@/lib/utils";
import { adminFetch, Drawer, EmptyState, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

export function OrdersManager({ orders, counts, status, q, total }: { orders: Order[]; counts: Record<string, number>; status: string; q: string; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(q);
  const [selected, setSelected] = useState<Order | null>(null);

  useEffect(() => setSearch(q), [q]);
  useEffect(() => {
    // keep the open drawer in sync after router.refresh()
    if (selected) setSelected(orders.find((o) => o.id === selected.id) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);
  useEffect(() => {
    if (q && orders.length === 1) setSelected(orders[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const nav = (next: { status?: string; q?: string }) => {
    const p = new URLSearchParams();
    const s = next.status ?? status;
    const query = next.q ?? search;
    if (s && s !== "all") p.set("status", s);
    if (query.trim()) p.set("q", query.trim());
    router.push(p.toString() ? `${pathname}?${p}` : pathname);
  };

  const tabs = [{ key: "all", label: "All", n: Object.values(counts).reduce((a, b) => a + b, 0) }, ...ORDER_STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s], n: counts[s] ?? 0 }))];

  return (
    <>
      <PageHeader title="Orders" description={`${total} order${total === 1 ? "" : "s"} match this view`} />
      <Panel>
        <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line p-2">
          {tabs.map((t) => (
            <button key={t.key} type="button" onClick={() => nav({ status: t.key })} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition", status === t.key ? "bg-maroon text-cream" : "text-ink-soft hover:bg-sand")}>
              {t.label} <span className={cn("ml-1 text-xs", status === t.key ? "text-cream/70" : "text-ink-muted")}>{t.n}</span>
            </button>
          ))}
        </div>
        <form
          className="flex gap-2 border-b border-line p-4"
          onSubmit={(e) => {
            e.preventDefault();
            nav({ q: search });
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order ID, email, phone or name" className="input !pl-10" aria-label="Search orders" />
          </div>
          <button type="submit" className="btn-outline">
            Search
          </button>
          {q && (
            <button type="button" onClick={() => nav({ q: "" })} className="btn !px-3 text-ink-muted">
              Clear
            </button>
          )}
        </form>
        {orders.length === 0 ? (
          <EmptyState title="No orders here" text="Orders matching this filter will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand/50 text-left text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => (
                  <tr key={o.id} onClick={() => setSelected(o)} className="cursor-pointer hover:bg-sand/40">
                    <td className="px-4 py-3">
                      <button type="button" className="font-semibold hover:text-maroon" onClick={() => setSelected(o)}>
                        {o.orderNumber}
                      </button>
                      <p className="text-xs text-ink-muted">{formatDate(o.createdAt, true)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-xs text-ink-muted">{o.email}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{o.items.reduce((s, i) => s + i.quantity, 0)} items</td>
                    <td className="px-4 py-3 font-semibold">{formatINR(o.total)}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold uppercase">{o.paymentMethod}</span>
                      <p className={cn("text-xs", o.paymentStatus === "paid" ? "text-leaf" : "text-ink-muted")}>{o.paymentStatus}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", STATUS_TONE[o.status])}>{STATUS_LABEL[o.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <OrderDrawer order={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function OrderDrawer({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const [status, setStatus] = useState(order?.status ?? "pending");
  const [tracking, setTracking] = useState(order?.trackingNumber ?? "");
  const [courier, setCourier] = useState(order?.courier ?? "");
  const [paymentStatus, setPaymentStatus] = useState(order?.paymentStatus ?? "pending");
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [flash, setFlash] = useState<string | null>(null);
  const { run, busy, error, setError } = useMutation();

  useEffect(() => {
    if (!order) return;
    setStatus(order.status);
    setTracking(order.trackingNumber);
    setCourier(order.courier);
    setPaymentStatus(order.paymentStatus);
    setNote("");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, order?.status, order?.trackingNumber]);

  useEffect(() => setFlash(null), [order?.id]);

  return (
    <Drawer
      open={!!order}
      onClose={onClose}
      wide
      title={order ? `Order ${order.orderNumber}` : ""}
      footer={
        order && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Switch label="Email customer about this update" checked={notify} onChange={setNotify} />
            <SaveButton form="order-form" busy={busy}>
              Update order
            </SaveButton>
          </div>
        )
      }
    >
      {order && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_TONE[order.status])}>{STATUS_LABEL[order.status]}</span>
            <span className="text-sm text-ink-muted">Placed {formatDate(order.createdAt, true)}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-ivory p-4 ring-1 ring-line">
              <p className="label">Customer</p>
              <p className="font-semibold">{order.customerName}</p>
              <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
                <Mail className="h-3.5 w-3.5" />
                <a href={`mailto:${order.email}`} className="hover:text-maroon">
                  {order.email}
                </a>
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
                <Phone className="h-3.5 w-3.5" />
                <a href={`tel:${order.phone.replace(/\s/g, "")}`} className="hover:text-maroon">
                  {order.phone}
                </a>
              </p>
            </div>
            <div className="rounded-2xl bg-ivory p-4 ring-1 ring-line">
              <p className="label">Ship to</p>
              <p className="flex gap-2 text-sm leading-relaxed text-ink-soft">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {order.addressLine1}
                  {order.addressLine2 && `, ${order.addressLine2}`}
                  {order.landmark && `, near ${order.landmark}`}
                  <br />
                  {order.city}, {order.state} – {order.pincode}
                </span>
              </p>
            </div>
          </div>

          {order.notes && <p className="rounded-xl bg-gold/10 p-3 text-sm">📝 {order.notes}</p>}

          <div className="rounded-2xl bg-ivory ring-1 ring-line">
            <ul className="divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.variantId} className="flex items-center gap-3 p-3">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">{i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}</span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-semibold">{i.name}</span>
                    <span className="block text-xs text-ink-muted">
                      {i.label} · {i.sku} · {formatINR(i.price)} × {i.quantity}
                    </span>
                  </span>
                  <span className="text-sm font-semibold">{formatINR(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-line p-4 text-sm">
              <div className="flex justify-between text-ink-soft">
                <dt>Subtotal</dt>
                <dd>{formatINR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-leaf">
                  <dt>Discount {order.couponCode && `(${order.couponCode})`}</dt>
                  <dd>−{formatINR(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-ink-soft">
                <dt>Shipping</dt>
                <dd>{order.shippingFee ? formatINR(order.shippingFee) : "Free"}</dd>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between text-ink-soft">
                  <dt>COD fee</dt>
                  <dd>{formatINR(order.codFee)}</dd>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-bold">
                <dt>Total ({order.paymentMethod.toUpperCase()})</dt>
                <dd className="text-maroon">{formatINR(order.total)}</dd>
              </div>
            </dl>
          </div>

          <form
            id="order-form"
            className="grid gap-4 rounded-2xl bg-sand/50 p-4 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await run(() => adminFetch<{ emailed: boolean }>(`/api/admin/orders/${order.id}`, "PATCH", { status, trackingNumber: tracking, courier, note: note || undefined, paymentStatus, notify }));
              if (r) {
                setNote("");
                setFlash(r.emailed ? "Saved — customer emailed." : notify ? "Saved (email not sent — check RESEND_API_KEY)." : "Saved.");
              }
            }}
          >
            <div className="sm:col-span-2">
              <ErrorNote error={error} />
              {flash && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{flash}</p>}
            </div>
            <Field label="Order status" htmlFor="o-status">
              <select id="o-status" value={status} onChange={(e) => setStatus(e.target.value as Order["status"])} className="input" disabled={order.status === "cancelled"}>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Payment status" htmlFor="o-pay">
              <select id="o-pay" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as Order["paymentStatus"])} className="input">
                {["pending", "paid", "refunded", "failed"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tracking number" htmlFor="o-track">
              <input id="o-track" value={tracking} onChange={(e) => setTracking(e.target.value)} className="input" placeholder="AWB / consignment no." />
            </Field>
            <Field label="Courier" htmlFor="o-courier">
              <input id="o-courier" value={courier} onChange={(e) => setCourier(e.target.value)} className="input" placeholder="DTDC, Delhivery, India Post…" />
            </Field>
            <Field label="Note to customer (optional)" htmlFor="o-note" className="sm:col-span-2">
              <textarea id="o-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="Included in the status email and timeline" />
            </Field>
            {status === "cancelled" && order.status !== "cancelled" && <p className="text-xs text-maroon sm:col-span-2">Cancelling restores stock for every item and releases the coupon use.</p>}
          </form>

          <div>
            <p className="label">Timeline</p>
            <ol className="space-y-2 border-l-2 border-line pl-4 text-sm">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i}>
                  <span className="font-semibold">{STATUS_LABEL[h.status] ?? h.status}</span> <span className="text-xs text-ink-muted">· {formatDate(h.at, true)}</span>
                  {h.note && <p className="text-ink-soft">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Drawer>
  );
}
