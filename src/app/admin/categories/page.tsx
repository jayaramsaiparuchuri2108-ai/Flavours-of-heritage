import { sql } from "drizzle-orm";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { getDb, hasDatabase } from "@/db";
import { products } from "@/db/schema";
import { getCategories } from "@/lib/data";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage categories.</p>;
  const [categories, rows] = await Promise.all([
    getCategories(),
    getDb().select({ id: products.categoryId, n: sql<number>`count(*)::int` }).from(products).groupBy(products.categoryId),
  ]);
  const counts = Object.fromEntries(rows.filter((r) => r.id !== null).map((r) => [r.id as number, r.n]));
  return <CategoriesManager categories={categories} counts={counts} />;
}
