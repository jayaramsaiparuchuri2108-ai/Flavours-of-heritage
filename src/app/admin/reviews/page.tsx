import { desc, eq, sql } from "drizzle-orm";
import { ReviewsManager } from "@/components/admin/reviews-manager";
import { getDb, hasDatabase } from "@/db";
import { products, reviews } from "@/db/schema";
import { getBusinessProfile } from "@/lib/data";

export const metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage reviews.</p>;
  const db = getDb();
  const [rows, profile] = await Promise.all([
    db
      .select({ review: reviews, productName: products.name })
      .from(reviews)
      .leftJoin(products, eq(reviews.productId, products.id))
      .orderBy(desc(sql`coalesce(${reviews.publishedAt}, ${reviews.createdAt})`))
      .limit(500),
    getBusinessProfile(),
  ]);
  const placeConfigured = Boolean(profile.googlePlaceId || process.env.GOOGLE_PLACE_ID);
  const keyConfigured = Boolean(process.env.GOOGLE_PLACES_API_KEY);
  return (
    <ReviewsManager
      reviews={rows.map((r) => ({ ...r.review, productName: r.productName }))}
      googleReviewUrl={profile.googleReviewUrl ?? ""}
      setup={{ placeConfigured, keyConfigured }}
    />
  );
}
