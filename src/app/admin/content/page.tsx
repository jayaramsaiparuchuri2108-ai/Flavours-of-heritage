import { asc, desc, eq } from "drizzle-orm";
import { ContentManager } from "@/components/admin/content-manager";
import { getDb, hasDatabase } from "@/db";
import { products, recipes, reviews } from "@/db/schema";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Content & Settings" };

export default async function AdminContentPage() {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage content.</p>;
  const db = getDb();
  const [settings, recipeList, reviewRows, productOptions] = await Promise.all([
    getSettings(),
    db.select().from(recipes).orderBy(asc(recipes.sortOrder), desc(recipes.createdAt)),
    db
      .select({ review: reviews, productName: products.name })
      .from(reviews)
      .leftJoin(products, eq(reviews.productId, products.id))
      .orderBy(desc(reviews.createdAt))
      .limit(300),
    db.select({ slug: products.slug, name: products.name }).from(products).orderBy(asc(products.name)),
  ]);
  return <ContentManager settings={settings} recipes={recipeList} reviews={reviewRows.map((r) => ({ ...r.review, productName: r.productName }))} productOptions={productOptions} />;
}
