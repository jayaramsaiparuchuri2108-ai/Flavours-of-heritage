import { desc, sql } from "drizzle-orm";
import { CustomersTable } from "@/components/admin/customers-table";
import { getDb, hasDatabase } from "@/db";
import { orders } from "@/db/schema";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage() {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to see customers.</p>;
  const rows = await getDb()
    .select({
      email: orders.email,
      name: sql<string>`(array_agg(${orders.customerName} order by ${orders.createdAt} desc))[1]`,
      phone: sql<string>`(array_agg(${orders.phone} order by ${orders.createdAt} desc))[1]`,
      city: sql<string>`(array_agg(${orders.city} order by ${orders.createdAt} desc))[1]`,
      orders: sql<number>`count(*)::int`,
      spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} <> 'cancelled'), 0)::int`,
      lastOrder: sql<string>`max(${orders.createdAt})`,
      firstOrder: sql<string>`min(${orders.createdAt})`,
    })
    .from(orders)
    .groupBy(orders.email)
    .orderBy(desc(sql`max(${orders.createdAt})`))
    .limit(1000);
  return <CustomersTable customers={rows} />;
}
