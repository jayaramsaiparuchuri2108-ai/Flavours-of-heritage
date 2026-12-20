import { ProductsManager } from "@/components/admin/products-manager";
import { hasDatabase } from "@/db";
import { getCategories, getProducts } from "@/lib/data";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage products.</p>;
  const sp = await searchParams;
  const [products, categories] = await Promise.all([getProducts({ includeInactive: true }), getCategories()]);
  return <ProductsManager products={products} categories={categories} editId={sp.edit ? Number(sp.edit) : undefined} />;
}
