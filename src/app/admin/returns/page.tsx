import { desc, eq, ilike, or, type SQL, and, sql } from "drizzle-orm";
import { ReturnsManager } from "@/components/admin/returns-manager";
import { getDb, hasDatabase } from "@/db";
import { returns, type ReturnStatus } from "@/db/schema";

export const metadata = { title: "Returns" };

const STATUSES: ReturnStatus[] = ["requested", "approved", "received", "resolved", "rejected"];

export default async function AdminReturnsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage returns.</p>;
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as ReturnStatus) ? (sp.status as ReturnStatus) : "all";
  const q = (sp.q ?? "").trim();
  const filters: SQL[] = [];
  if (status !== "all") filters.push(eq(returns.status, status));
  if (q) filters.push(or(ilike(returns.returnNumber, `%${q}%`), ilike(returns.orderNumber, `%${q}%`), ilike(returns.email, `%${q}%`), ilike(returns.customerName, `%${q}%`))!);
  const db = getDb();
  const [list, countRows] = await Promise.all([
    db.select().from(returns).where(filters.length ? and(...filters) : undefined).orderBy(desc(returns.createdAt)).limit(300),
    db.select({ status: returns.status, n: sql<number>`count(*)::int` }).from(returns).groupBy(returns.status),
  ]);
  return <ReturnsManager returns={list} counts={Object.fromEntries(countRows.map((r) => [r.status, r.n]))} status={status} q={q} />;
}
