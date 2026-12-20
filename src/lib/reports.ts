import "server-only";
import { and, desc, eq, gte, lt, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, type OrderStatus } from "@/db/schema";
import { istDateKey, ORDER_STATUSES } from "@/lib/utils";

/*
 * Store dates are Indian Standard Time (UTC+05:30, no DST). A filter day "2026-12-20" means
 * 2026-12-20T00:00+05:30 up to (not including) 2026-12-21T00:00+05:30. Converting the range to
 * UTC instants up front keeps the WHERE clause index-friendly on orders.created_at.
 */

export const RANGE_PRESETS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "custom", label: "Custom" },
] as const;
export type RangeKey = (typeof RANGE_PRESETS)[number]["key"];
export type StatusFilter = "all" | OrderStatus;
export type PaymentFilter = "all" | "cod" | "online";

export type ReportFilters = {
  range: RangeKey;
  from: string; // YYYY-MM-DD (IST), inclusive
  to: string; // YYYY-MM-DD (IST), inclusive
  status: StatusFilter;
  payment: PaymentFilter;
  label: string;
  startUtc: Date;
  endUtc: Date; // exclusive
  days: number;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

export function addDays(key: string, n: number) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const istStart = (key: string) => new Date(`${key}T00:00:00+05:30`);
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
const isValidDay = (s: string | undefined): s is string => !!s && DAY.test(s) && !Number.isNaN(Date.parse(s));

export function parseFilters(sp: Record<string, string | string[] | undefined>): ReportFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : (sp[k] as string | undefined));
  const today = istDateKey();
  const requested = one("range") as RangeKey | undefined;
  let range: RangeKey = RANGE_PRESETS.some((p) => p.key === requested) ? requested! : "30d";
  let from = today;
  let to = today;

  switch (range) {
    case "today":
      break;
    case "yesterday":
      from = to = addDays(today, -1);
      break;
    case "7d":
      from = addDays(today, -6);
      break;
    case "30d":
      from = addDays(today, -29);
      break;
    case "month":
      from = `${today.slice(0, 8)}01`;
      break;
    case "last-month": {
      const firstThis = `${today.slice(0, 8)}01`;
      to = addDays(firstThis, -1);
      from = `${to.slice(0, 8)}01`;
      break;
    }
    case "custom": {
      const f = one("from");
      const t = one("to");
      if (isValidDay(f) && isValidDay(t)) {
        [from, to] = f <= t ? [f, t] : [t, f];
        if (to > today) to = today;
        if (from > to) from = to;
        if (daysBetween(from, to) > MAX_DAYS) from = addDays(to, -(MAX_DAYS - 1));
      } else {
        range = "30d";
        from = addDays(today, -29);
      }
      break;
    }
  }

  const statusRaw = one("status");
  const status: StatusFilter = ORDER_STATUSES.includes(statusRaw as OrderStatus) ? (statusRaw as OrderStatus) : "all";
  const paymentRaw = one("payment");
  const payment: PaymentFilter = paymentRaw === "cod" || paymentRaw === "online" ? paymentRaw : "all";

  const fmt = (k: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${k}T00:00:00Z`));
  const preset = RANGE_PRESETS.find((p) => p.key === range)!;
  const label = range === "custom" ? (from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`) : preset.label;

  return { range, from, to, status, payment, label, startUtc: istStart(from), endUtc: istStart(addDays(to, 1)), days: daysBetween(from, to) };
}

/** Query-string for links/exports that keeps the active filters. */
export function filtersToParams(f: ReportFilters, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ range: f.range, ...extra });
  if (f.range === "custom") {
    p.set("from", f.from);
    p.set("to", f.to);
  }
  if (f.status !== "all") p.set("status", f.status);
  if (f.payment !== "all") p.set("payment", f.payment);
  return p;
}

export function ordersWhere(f: ReportFilters, opts: { ignoreStatus?: boolean } = {}): SQL {
  return and(
    gte(orders.createdAt, f.startUtc),
    lt(orders.createdAt, f.endUtc),
    !opts.ignoreStatus && f.status !== "all" ? eq(orders.status, f.status) : undefined,
    f.payment !== "all" ? eq(orders.paymentMethod, f.payment) : undefined,
  )!;
}

const notCancelled = sql`${orders.status} <> 'cancelled'`;

/** Money totals for the filtered orders. Revenue figures always exclude cancelled orders. */
export async function getSummary(f: ReportFilters) {
  const totalsQuery = getDb()
    .select({
      orders: sql<number>`count(*)::int`,
      activeOrders: sql<number>`(count(*) filter (where ${notCancelled}))::int`,
      cancelledOrders: sql<number>`(count(*) filter (where ${orders.status} = 'cancelled'))::int`,
      cancelledValue: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'cancelled'), 0)::int`,
      gross: sql<number>`coalesce(sum(${orders.subtotal}) filter (where ${notCancelled}), 0)::int`,
      discounts: sql<number>`coalesce(sum(${orders.discount}) filter (where ${notCancelled}), 0)::int`,
      shipping: sql<number>`coalesce(sum(${orders.shippingFee}) filter (where ${notCancelled}), 0)::int`,
      codFees: sql<number>`coalesce(sum(${orders.codFee}) filter (where ${notCancelled}), 0)::int`,
      net: sql<number>`coalesce(sum(${orders.total}) filter (where ${notCancelled}), 0)::int`,
      collected: sql<number>`coalesce(sum(${orders.total}) filter (where ${notCancelled} and ${orders.paymentStatus} = 'paid'), 0)::int`,
      codNet: sql<number>`coalesce(sum(${orders.total}) filter (where ${notCancelled} and ${orders.paymentMethod} = 'cod'), 0)::int`,
      onlineNet: sql<number>`coalesce(sum(${orders.total}) filter (where ${notCancelled} and ${orders.paymentMethod} = 'online'), 0)::int`,
      codOrders: sql<number>`(count(*) filter (where ${notCancelled} and ${orders.paymentMethod} = 'cod'))::int`,
      onlineOrders: sql<number>`(count(*) filter (where ${notCancelled} and ${orders.paymentMethod} = 'online'))::int`,
    })
    .from(orders)
    .where(ordersWhere(f));
  // Units sold live inside the jsonb line items, so they need their own aggregate.
  const itemsQuery = getDb()
    .select({ qty: sql<number>`coalesce(sum((i->>'quantity')::int), 0)::int` })
    .from(sql`${orders}, jsonb_array_elements(${orders.items}) as i`)
    .where(and(ordersWhere(f), notCancelled));
  const [[row], [items]] = await Promise.all([totalsQuery, itemsQuery]);
  const s = { ...row, itemsSold: items?.qty ?? 0 };
  return { ...s, aov: s.activeOrders ? Math.round(s.net / s.activeOrders) : 0, pendingCollection: s.net - s.collected };
}
export type ReportSummary = Awaited<ReturnType<typeof getSummary>>;

/** "Today" in IST, unaffected by the active filters. */
export async function getTodayStats() {
  const today = istDateKey();
  const [row] = await getDb()
    .select({ revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`, orders: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(gte(orders.createdAt, istStart(today)), lt(orders.createdAt, istStart(addDays(today, 1))), notCancelled));
  return row ?? { revenue: 0, orders: 0 };
}

/** Revenue/orders per IST day (or per month for ranges longer than ~2 months), gaps filled with zeros. */
export async function getSeries(f: ReportFilters) {
  const monthly = f.days > 62;
  const bucket = monthly
    ? sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM')`
    : sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;
  const rows = await getDb()
    .select({ key: bucket, revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`, orders: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(ordersWhere(f), notCancelled))
    .groupBy(sql`1`);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const out: { key: string; label: string; revenue: number; orders: number }[] = [];
  const short = (key: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`));
  if (monthly) {
    let k = f.from.slice(0, 7);
    while (k <= f.to.slice(0, 7)) {
      out.push({ key: k, label: short(k, { month: "short", year: "2-digit" }), revenue: byKey.get(k)?.revenue ?? 0, orders: byKey.get(k)?.orders ?? 0 });
      k = addDays(`${k}-01`, 32).slice(0, 7);
    }
  } else {
    for (let k = f.from; k <= f.to; k = addDays(k, 1)) {
      out.push({ key: k, label: short(k, { day: "numeric", month: "short" }), revenue: byKey.get(k)?.revenue ?? 0, orders: byKey.get(k)?.orders ?? 0 });
    }
  }
  return { points: out, monthly };
}

/** Status mix in the date/payment window (the status filter itself is ignored so the mix stays visible). */
export async function getStatusMix(f: ReportFilters) {
  return getDb()
    .select({ status: orders.status, n: sql<number>`count(*)::int` })
    .from(orders)
    .where(ordersWhere(f, { ignoreStatus: true }))
    .groupBy(orders.status);
}

/** Units and line revenue per SKU (before order-level discounts), cancelled orders excluded. */
export async function getItemBreakdown(f: ReportFilters, limit?: number) {
  const q = getDb()
    .select({
      sku: sql<string>`i->>'sku'`,
      name: sql<string>`i->>'name'`,
      label: sql<string>`i->>'label'`,
      quantity: sql<number>`sum((i->>'quantity')::int)::int`,
      revenue: sql<number>`sum((i->>'price')::int * (i->>'quantity')::int)::int`,
      orders: sql<number>`count(distinct ${orders.id})::int`,
    })
    .from(sql`${orders}, jsonb_array_elements(${orders.items}) as i`)
    .where(and(ordersWhere(f), notCancelled))
    .groupBy(sql`1, 2, 3`)
    .orderBy(sql`5 desc, 4 desc`);
  return limit ? q.limit(limit) : q;
}

export async function getOrdersInRange(f: ReportFilters, limit = 20_000) {
  return getDb().select().from(orders).where(ordersWhere(f)).orderBy(desc(orders.createdAt)).limit(limit);
}
