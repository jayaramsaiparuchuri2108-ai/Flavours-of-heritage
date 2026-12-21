import { and, avg, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products, reviews } from "@/db/schema";

/**
 * Recompute a product's star rating and review count from its approved customer reviews.
 * The only way these columns change, so the storefront never shows a rating nobody gave.
 */
export async function syncProductRating(productId: number | null) {
  if (!productId) return;
  const db = getDb();
  const [row] = await db
    .select({ n: count(), mean: avg(reviews.rating) })
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.status, "approved")));
  const n = row?.n ?? 0;
  const ratingX10 = n ? Math.round(Number(row.mean) * 10) : 0;
  await db.update(products).set({ rating: ratingX10, reviewCount: n }).where(eq(products.id, productId));
}
