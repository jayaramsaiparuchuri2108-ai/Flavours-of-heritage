import { asc, desc, eq } from "drizzle-orm";
import { InventoryManager } from "@/components/admin/inventory-manager";
import { getDb, hasDatabase } from "@/db";
import { categories, productVariants, products, stockAdjustments } from "@/db/schema";

export const metadata = { title: "Inventory" };

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage inventory.</p>;
  const sp = await searchParams;
  const db = getDb();
  const [rows, history] = await Promise.all([
    db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        label: productVariants.label,
        stock: productVariants.stock,
        price: productVariants.price,
        productId: products.id,
        productName: products.name,
        isActive: products.isActive,
        category: categories.name,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(asc(products.name), asc(productVariants.sortOrder)),
    db.select().from(stockAdjustments).orderBy(desc(stockAdjustments.createdAt)).limit(150),
  ]);
  const filter = sp.filter === "low" || sp.filter === "out" ? sp.filter : "all";
  return <InventoryManager rows={rows} history={history} initialQuery={sp.q ?? ""} initialFilter={filter} />;
}
