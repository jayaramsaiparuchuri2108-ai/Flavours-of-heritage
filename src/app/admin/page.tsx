import { asc, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { AlertTriangle, ArrowRight, CalendarDays, IndianRupee, Package, PackageCheck, ShoppingCart, Sun, TrendingUp } from "lucide-react";
import Link from "next/link";
import { ReportFilters } from "@/components/admin/report-filters";
import { Panel } from "@/components/admin/ui";
import { getDb, hasDatabase } from "@/db";
import { orders, productVariants, products } from "@/db/schema";
import { filtersToParams, getItemBreakdown, ordersWhere, getSeries, getStatusMix, getSummary, getTodayStats, parseFilters, type ReportFilters as Filters } from "@/lib/reports";
import { cn, formatDate, formatINR, istDateKey, LOW_STOCK_THRESHOLD, ORDER_STATUSES, STATUS_LABEL, STATUS_TONE } from "@/lib/utils";

export const metadata = { title: "Overview" };

const STATUS_BAR: Record<string, string> = {
  pending: "bg-amber-400",
  confirmed: "bg-sky-500",
  packed: "bg-violet-500",
  shipped: "bg-saffron",
  delivered: "bg-emerald-500",
  cancelled: "bg-stone-400",
};

async function loadOverview(f: Filters) {
  const db = getDb();
  const [summary, today, series, mix, topItems, recent, lowStock, [fulfil]] = await Promise.all([
    getSummary(f),
    getTodayStats(),
    getSeries(f),
    getStatusMix(f),
    getItemBreakdown(f, 8),
    db
      .select()
      .from(orders)
      .where(ordersWhere(f))
      .orderBy(desc(orders.createdAt))
      .limit(8),
    db
      .select({ id: productVariants.id, label: productVariants.label, stock: productVariants.stock, sku: productVariants.sku, name: products.name, productId: products.id })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(lte(productVariants.stock, LOW_STOCK_THRESHOLD))
      .orderBy(asc(productVariants.stock))
      .limit(10),
    // Fulfilment backlog is "right now", not tied to the date filter.
    db.select({ n: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, ["pending", "confirmed", "packed"])),
  ]);
  return { summary, today, series, mix, topItems, recent, lowStock, pendingFulfilment: fulfil?.n ?? 0 };
}

export default async function AdminOverview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasDatabase()) {
    return <p className="text-ink-muted">Connect the database to see your store metrics.</p>;
  }
  const f = parseFilters(await searchParams);
  const { summary: s, today, series, mix, topItems, recent, lowStock, pendingFulfilment } = await loadOverview(f);
  const maxRev = Math.max(1, ...series.points.map((d) => d.revenue));
  const totalStatus = Math.max(1, mix.reduce((sum, x) => sum + x.n, 0));
  const ordersLink = (extra: Record<string, string> = {}) => `/admin/orders?${new URLSearchParams(extra)}`;
  const labelEvery = Math.max(1, Math.ceil(series.points.length / 10));

  const kpis = [
    { label: "Net revenue", value: formatINR(s.net), sub: `${formatINR(s.discounts)} discounts · excl. cancelled`, Icon: IndianRupee },
    { label: "Orders", value: s.orders.toLocaleString("en-IN"), sub: `${s.activeOrders} active · ${s.cancelledOrders} cancelled`, Icon: ShoppingCart },
    { label: "Avg. order value", value: formatINR(s.aov), sub: `${s.itemsSold.toLocaleString("en-IN")} units sold`, Icon: TrendingUp },
    { label: "Pending fulfilment", value: pendingFulfilment.toLocaleString("en-IN"), sub: "Right now · Pending · Confirmed · Packed", Icon: PackageCheck, href: ordersLink({ status: "pending" }) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Overview</h1>
          <p className="mt-1 text-sm text-ink-muted">How the kitchen is doing. All dates in India Standard Time.</p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
          <CalendarDays className="h-3.5 w-3.5" /> Today is {formatDate(new Date())}
        </p>
      </div>

      {/* Today — always the current IST day, independent of the filters below. */}
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { label: "Today's revenue", value: formatINR(today.revenue), sub: "Excludes cancelled orders", Icon: Sun },
          { label: "Today's orders", value: today.orders.toLocaleString("en-IN"), sub: "Placed since midnight IST", Icon: Package },
        ].map(({ label, value, sub, Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl bg-maroon p-5 text-cream shadow-[var(--shadow-lift)]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream/12 text-gold-soft">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-cream/70">{label}</p>
              <p className="font-display text-4xl font-semibold leading-tight">{value}</p>
              <p className="text-xs text-cream/60">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      <ReportFilters range={f.range} from={f.from} to={f.to} status={f.status} payment={f.payment} today={istDateKey()} label={f.label} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, Icon, href }) => {
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
              </div>
              <p className="mt-3 font-display text-4xl font-semibold text-ink">{value}</p>
              <p className="mt-1 text-xs text-ink-muted">{sub}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="rounded-2xl border border-line bg-ivory p-5 shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
              {inner}
            </Link>
          ) : (
            <div key={label} className="rounded-2xl border border-line bg-ivory p-5 shadow-[var(--shadow-soft)]">
              {inner}
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={`Sales · ${f.label}${series.monthly ? " (monthly)" : ""}`} action={<span className="text-sm font-semibold text-maroon">{formatINR(s.net)}</span>}>
          <div className="p-5">
            <div className="flex h-56 items-end gap-[3px] sm:gap-1.5" role="img" aria-label={`Revenue for ${f.label}, total ${formatINR(s.net)}`}>
              {series.points.map((d) => (
                <div key={d.key} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                  <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] text-cream opacity-0 transition group-hover:opacity-100">
                    {d.label}: {formatINR(d.revenue)} · {d.orders} orders
                  </div>
                  <div className={cn("w-full rounded-t-md transition-colors", d.revenue ? "bg-maroon/80 group-hover:bg-maroon" : "bg-line")} style={{ height: `${Math.max(2, (d.revenue / maxRev) * 100)}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-[3px] sm:gap-1.5">
              {series.points.map((d, i) => (
                <span key={d.key} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center text-[10px] text-ink-muted">
                  {i % labelEvery === 0 ? d.label : ""}
                </span>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Revenue breakdown">
          <dl className="divide-y divide-line text-sm">
            {[
              ["Gross merchandise", formatINR(s.gross)],
              ["Discounts", s.discounts ? `− ${formatINR(s.discounts)}` : formatINR(0)],
              ["Shipping fees", formatINR(s.shipping)],
              ["COD fees", formatINR(s.codFees)],
              ["Net revenue", formatINR(s.net), true],
              ["Collected (paid)", formatINR(s.collected)],
              ["Pending collection", formatINR(s.pendingCollection)],
              [`COD · ${s.codOrders} orders`, formatINR(s.codNet)],
              [`Online · ${s.onlineOrders} orders`, formatINR(s.onlineNet)],
              [`Cancelled · ${s.cancelledOrders} orders`, formatINR(s.cancelledValue)],
            ].map(([k, v, strong]) => (
              <div key={String(k)} className={cn("flex items-center justify-between px-5 py-2.5", strong && "bg-sand/50")}>
                <dt className={cn(strong ? "font-bold text-ink" : "text-ink-soft")}>{k}</dt>
                <dd className={cn("tabular-nums", strong ? "font-bold text-maroon" : "font-semibold")}>{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Top items"
          action={
            <a href={`/api/admin/reports/export?${filtersToParams(f, { type: "items" })}`} download className="text-xs font-semibold text-maroon">
              Full item report ↓
            </a>
          }
        >
          {topItems.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">No items sold in this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Item</th>
                    <th className="px-5 py-3 text-right font-semibold">Units</th>
                    <th className="px-5 py-3 text-right font-semibold">Line revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {topItems.map((i) => (
                    <tr key={`${i.sku}-${i.label}`}>
                      <td className="px-5 py-2.5">
                        <span className="font-semibold">{i.name}</span>
                        <span className="block text-xs text-ink-muted">
                          {i.label} · {i.sku}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums">{i.quantity}</td>
                      <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatINR(i.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Orders by status">
          <ul className="space-y-3 p-5">
            {ORDER_STATUSES.map((st) => {
              const n = mix.find((x) => x.status === st)?.n ?? 0;
              return (
                <li key={st}>
                  <Link href={ordersLink({ status: st })} className="group block">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold group-hover:text-maroon">{STATUS_LABEL[st]}</span>
                      <span className="tabular-nums text-ink-muted">
                        {n} · {Math.round((n / totalStatus) * 100)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand">
                      <div className={cn("h-full rounded-full", STATUS_BAR[st])} style={{ width: `${(n / totalStatus) * 100}%` }} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title={`Recent orders · ${f.label}`}
          action={
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-maroon">
              All orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {recent.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">No orders in this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Order</th>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recent.map((o) => (
                    <tr key={o.id} className="hover:bg-sand/50">
                      <td className="px-5 py-3">
                        <Link href={ordersLink({ q: o.orderNumber })} className="font-semibold text-ink hover:text-maroon">
                          {o.orderNumber}
                        </Link>
                        <p className="text-xs text-ink-muted">{formatDate(o.createdAt, true)}</p>
                      </td>
                      <td className="px-5 py-3">
                        {o.customerName}
                        <p className="text-xs text-ink-muted">{o.city}</p>
                      </td>
                      <td className="px-5 py-3 font-semibold">{formatINR(o.total)}</td>
                      <td className="px-5 py-3">
                        <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", STATUS_TONE[o.status])}>{STATUS_LABEL[o.status]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Low stock alerts"
          action={
            <Link href="/admin/inventory?filter=low" className="text-xs font-semibold text-maroon">
              Inventory →
            </Link>
          }
        >
          {lowStock.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">All variants are well stocked.</p>
          ) : (
            <ul className="divide-y divide-line">
              {lowStock.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0">
                    <Link href={`/admin/inventory?q=${encodeURIComponent(v.sku)}`} className="block truncate font-semibold hover:text-maroon">
                      {v.name}
                    </Link>
                    <span className="text-xs text-ink-muted">
                      {v.label} · {v.sku}
                    </span>
                  </span>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", v.stock === 0 ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900")}>
                    {v.stock === 0 && <AlertTriangle className="h-3 w-3" />}
                    {v.stock === 0 ? "Out" : `${v.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
