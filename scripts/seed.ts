/**
 * Seeds the Neon database with the Flavours of Heritage catalogue.
 *   npm run db:seed            → upserts categories/products/variants, adds missing coupons, recipes, reviews, settings
 *   npm run db:seed -- --reset → wipes catalogue + content tables first (orders are never touched)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import {
  careFor,
  defaultSettings,
  seedCategories,
  seedCoupons,
  seedProducts,
  seedRecipes,
  seedReviews,
  variantsFor,
} from "../src/db/seed-data";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing in .env.local");
  const db = drizzle(neon(url), { schema });
  const reset = process.argv.includes("--reset");

  if (reset) {
    console.log("↺ Resetting catalogue and content tables…");
    await db.execute(sql`TRUNCATE product_variants, reviews, products, categories, recipes RESTART IDENTITY CASCADE`);
  }

  console.log("• Categories");
  const catIds = new Map<string, number>();
  for (const c of seedCategories) {
    const [row] = await db
      .insert(schema.categories)
      .values(c)
      .onConflictDoUpdate({ target: schema.categories.slug, set: { name: c.name, description: c.description, image: c.image, sortOrder: c.sortOrder } })
      .returning({ id: schema.categories.id });
    catIds.set(c.slug, row.id);
  }

  console.log("• Products & variants");
  const productIds = new Map<string, number>();
  for (const [i, p] of seedProducts.entries()) {
    const care = careFor(p.category);
    const values = {
      slug: p.slug,
      name: p.name,
      teluguName: p.teluguName,
      shortDescription: p.short,
      description: p.description,
      categoryId: catIds.get(p.category) ?? null,
      images: p.images,
      ingredients: p.ingredients,
      spiceLevel: p.spiceLevel,
      shelfLife: care.shelfLife,
      storage: care.storage,
      tags: p.tags,
      isFeatured: !!p.featured,
      isBestseller: !!p.bestseller,
      isNewArrival: !!p.newArrival,
      isActive: true,
      rating: p.rating ?? 47,
      reviewCount: p.reviewCount ?? 20 + ((i * 7) % 60),
      popularity: p.popularity,
    };
    const [row] = await db
      .insert(schema.products)
      .values(values)
      .onConflictDoUpdate({ target: schema.products.slug, set: { ...values, updatedAt: new Date() } })
      .returning({ id: schema.products.id });
    productIds.set(p.slug, row.id);
    for (const v of variantsFor(p.slug, p.category)) {
      await db
        .insert(schema.productVariants)
        .values({ ...v, productId: row.id })
        .onConflictDoNothing({ target: schema.productVariants.sku });
    }
  }

  console.log("• Coupons");
  for (const c of seedCoupons) {
    await db.insert(schema.coupons).values(c).onConflictDoNothing({ target: schema.coupons.code });
  }

  console.log("• Recipes");
  for (const [i, r] of seedRecipes.entries()) {
    await db.insert(schema.recipes).values({ ...r, sortOrder: i }).onConflictDoNothing({ target: schema.recipes.slug });
  }

  const existingReviews = await db.select({ n: sql<number>`count(*)::int` }).from(schema.reviews);
  if ((existingReviews[0]?.n ?? 0) === 0) {
    console.log("• Reviews");
    for (const r of seedReviews) {
      await db.insert(schema.reviews).values({
        productId: r.product ? (productIds.get(r.product) ?? null) : null,
        name: r.name,
        location: r.location,
        rating: r.rating,
        comment: r.comment,
        isApproved: true,
        isFeatured: r.featured,
      });
    }
  }

  console.log("• Store settings");
  await db.insert(schema.storeSettings).values({ id: 1, data: defaultSettings }).onConflictDoNothing({ target: schema.storeSettings.id });

  console.log(`✓ Seed complete: ${seedCategories.length} categories, ${seedProducts.length} products, ${seedCoupons.length} coupons, ${seedRecipes.length} recipes.`);
}

main().catch((e) => {
  console.error("✗ Seed failed:", e);
  process.exit(1);
});
