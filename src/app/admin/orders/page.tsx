import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { OrdersManager } from "@/components/admin/orders-manager";
import { getDb, hasDatabase } from "@/db";
import { orders, type OrderStatus } from "@/db/schema";
import { ORDER_STATUSES } from "@/lib/utils";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage orders.</p>;
  const sp = await searchParams;
  const status = ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : "all";
  const q = (sp.q ?? "").trim();
  const db = getDb();

  const filters: SQL[] = [];
  if (status !== "all") filters.push(eq(orders.status, status));
  if (q) {
    const like = `%${q}%`;
    const digits = q.replace(/\D/g, "");
    filters.push(
      or(
        ilike(orders.orderNumber, like),
        ilike(orders.email, like),
        ilike(orders.customerName, like),
        digits.length >= 4 ? sql`regexp_replace(${orders.phone}, '\\D', '', 'g') like ${"%" + digits + "%"}` : ilike(orders.phone, like),
      )!,
    );
  }

  const [list, countsRows] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(orders.createdAt))
      .limit(200),
    db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
  ]);
  const counts = Object.fromEntries(countsRows.map((r) => [r.status, r.n]));
  return <OrdersManager orders={list} counts={counts} status={status} q={q} total={list.length} />;
}
