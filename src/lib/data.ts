import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { DEFAULT_GOOGLE_REVIEW_URL, fssaiNumber } from "./compliance";
import { getDb, hasDatabase } from "@/db";
import { cachedRead } from "@/lib/cache";
import {
  categories,
  coupons,
  productVariants,
  products,
  recipes,
  reviews,
  storeSettings,
  type BusinessProfile,
  type Category,
  type Product,
  type Recipe,
  type Review,
  type StoreSettingsData,
} from "@/db/schema";
import {
  careFor,
  defaultSettings,
  seedCategories,
  seedProducts,
  seedRecipes,
  seedReviews,
  variantsFor,
} from "@/db/seed-data";

/* ------------------------------------------------------------------ */
/* Fallback catalogue (used only when DATABASE_URL is not configured) */
/* ------------------------------------------------------------------ */

const epoch = new Date("2026-01-01T00:00:00Z");

function fallbackCategories(): Category[] {
  return seedCategories.map((c, i) => ({ id: i + 1, createdAt: epoch, ...c }));
}

function fallbackProducts(): Product[] {
  const cats = fallbackCategories();
  let variantId = 1;
  return seedProducts.map((p, i) => {
    const category = cats.find((c) => c.slug === p.category) ?? null;
    const care = careFor(p.category);
    return {
      id: i + 1,
      slug: p.slug,
      name: p.name,
      teluguName: p.teluguName,
      shortDescription: p.short,
      description: p.description,
      categoryId: category?.id ?? null,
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
      rating: 0,
      reviewCount: 0,
      popularity: p.popularity,
      seoTitle: "",
      seoDescription: "",
      seoKeywords: [],
      previousSlugs: [],
      returnsEligible: false,
      createdAt: new Date(epoch.getTime() + i * 86_400_000),
      updatedAt: epoch,
      category,
      variants: variantsFor(p.slug, p.category).map((v) => ({ ...v, id: variantId++, productId: i + 1 })),
    };
  });
}

/* ------------------------------------------------------------------ */

/*
 * All storefront reads below are cached across requests (tagged, 5-minute TTL) and
 * de-duplicated within a request. Admin mutations, checkout and cancellations clear
 * the tags, so changes show up immediately — see src/lib/cache.ts.
 */

const variantOrder = [asc(productVariants.sortOrder), asc(productVariants.weightGrams)];

export const getSettings = cachedRead("settings", ["settings"], async (): Promise<StoreSettingsData> => {
  if (!hasDatabase()) return defaultSettings;
  const row = await getDb().query.storeSettings.findFirst({ where: eq(storeSettings.id, 1) });
  return { ...defaultSettings, ...(row?.data ?? {}) };
});

const emptyAddress = { line1: "", line2: "", city: "", state: "", pincode: "" };

/** Business profile with storefront contact details as fallbacks. */
export async function getBusinessProfile(): Promise<BusinessProfile> {
  const s = await getSettings();
  const b = s.business;
  return {
    brandName: b?.brandName || "Flavours of Heritage",
    legalName: b?.legalName ?? "",
    tagline: b?.tagline || "Handmade Andhra pickles, podis & sweets",
    ownerName: b?.ownerName ?? "",
    contactPerson: b?.contactPerson ?? "",
    supportEmail: b?.supportEmail || s.supportEmail,
    ordersEmail: b?.ordersEmail || "orders@flavoursofheritage.com",
    phone: b?.phone || s.supportPhone,
    whatsapp: b?.whatsapp || s.whatsappNumber,
    gstin: b?.gstin ?? "",
    fssai: fssaiNumber(b?.fssai),
    registeredAddress: { ...emptyAddress, ...b?.registeredAddress },
    pickupSameAsRegistered: b?.pickupSameAsRegistered ?? true,
    pickupAddress: { ...emptyAddress, ...b?.pickupAddress },
    operatingHours: b?.operatingHours || "Mon–Sat, 9:00 AM – 7:00 PM IST",
    websiteUrl: b?.websiteUrl || "https://flavoursofheritage.com",
    instagramUrl: b?.instagramUrl || s.instagramUrl,
    facebookUrl: b?.facebookUrl ?? "",
    youtubeUrl: b?.youtubeUrl ?? "",
    xUrl: b?.xUrl ?? "",
    amazonUrl: b?.amazonUrl ?? "",
    flipkartUrl: b?.flipkartUrl ?? "",
    googleBusinessUrl: b?.googleBusinessUrl ?? "",
    googleReviewUrl: b?.googleReviewUrl || DEFAULT_GOOGLE_REVIEW_URL,
    googlePlaceId: b?.googlePlaceId ?? "",
  };
}

export const getCategories = cachedRead("categories", ["catalog"], async (): Promise<Category[]> => {
  if (!hasDatabase()) return fallbackCategories();
  return getDb().select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name));
});

const loadProducts = cachedRead("products", ["catalog"], async (includeInactive: boolean): Promise<Product[]> => {
  if (!hasDatabase()) return fallbackProducts();
  return getDb().query.products.findMany({
    where: includeInactive ? undefined : eq(products.isActive, true),
    with: { category: true, variants: { orderBy: variantOrder } },
    orderBy: [desc(products.popularity), asc(products.name)],
  });
});

export function getProducts(opts: { includeInactive?: boolean } = {}): Promise<Product[]> {
  return loadProducts(!!opts.includeInactive);
}

export const getProductBySlug = cachedRead("product-by-slug", ["catalog"], async (slug: string): Promise<Product | null> => {
  if (!hasDatabase()) return fallbackProducts().find((p) => p.slug === slug) ?? null;
  const row = await getDb().query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.isActive, true)),
    with: { category: true, variants: { orderBy: variantOrder } },
  });
  return row ?? null;
});

/** If `slug` is an old slug of an active product, returns the product's current slug. */
export const getRedirectSlug = cachedRead("slug-redirect", ["catalog"], async (slug: string): Promise<string | null> => {
  if (!hasDatabase()) return null;
  const [row] = await getDb()
    .select({ slug: products.slug })
    .from(products)
    .where(and(eq(products.isActive, true), sql`${products.previousSlugs} @> ${JSON.stringify([slug])}::jsonb`))
    .limit(1);
  return row?.slug ?? null;
});

export const getRecipes = cachedRead("recipes", ["content"], async (): Promise<Recipe[]> => {
  if (!hasDatabase()) {
    return seedRecipes.map((r, i) => ({ ...r, id: i + 1, isPublished: true, sortOrder: i, createdAt: epoch }));
  }
  return getDb().select().from(recipes).where(eq(recipes.isPublished, true)).orderBy(asc(recipes.sortOrder), desc(recipes.createdAt));
});

const getFeaturedReviewsCached = cachedRead("featured-reviews", ["content"], async (): Promise<Review[]> => {
  if (!hasDatabase()) {
    return seedReviews
      .filter((r) => r.featured)
      .map((r, i) => ({
        id: i + 1,
        productId: null,
        userId: null,
        name: r.name,
        location: r.location,
        rating: r.rating,
        comment: r.comment,
        isApproved: true,
        isFeatured: true,
        source: "website" as const,
        status: "approved" as const,
        externalId: null,
        authorPhotoUrl: null,
        authorUrl: null,
        publishedAt: null,
        createdAt: epoch,
      }));
  }
  return getDb()
    .select()
    .from(reviews)
    .where(and(eq(reviews.isFeatured, true), eq(reviews.status, "approved")))
    .orderBy(desc(sql`coalesce(${reviews.publishedAt}, ${reviews.createdAt})`))
    .limit(12);
});

/** Reviews are never worth a broken page: on a DB/schema error, log it and render without them (not cached). */
export async function getFeaturedReviews(): Promise<Review[]> {
  try {
    return await getFeaturedReviewsCached();
  } catch (e) {
    console.error("[reviews] featured-reviews failed; rendering without reviews", e);
    return [];
  }
}

const getProductReviewsCached = cachedRead("product-reviews", ["content"], async (productId: number, slug: string): Promise<Review[]> => {
  if (!hasDatabase()) {
    return seedReviews
      .filter((r) => r.product === slug)
      .map((r, i) => ({
        id: 100 + i,
        productId,
        userId: null,
        name: r.name,
        location: r.location,
        rating: r.rating,
        comment: r.comment,
        isApproved: true,
        isFeatured: false,
        source: "website" as const,
        status: "approved" as const,
        externalId: null,
        authorPhotoUrl: null,
        authorUrl: null,
        publishedAt: null,
        createdAt: epoch,
      }));
  }
  return getDb()
    .select()
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.status, "approved")))
    .orderBy(desc(reviews.createdAt))
    .limit(30);
});

/** Reviews are never worth a broken page: on a DB/schema error, log it and render without them (not cached). */
export async function getProductReviews(productId: number, slug: string): Promise<Review[]> {
  try {
    return await getProductReviewsCached(productId, slug);
  } catch (e) {
    console.error("[reviews] product-reviews failed; rendering without reviews", e);
    return [];
  }
}

export const getSpinSegments = cachedRead("spin-segments", ["coupons"], async () => {
  if (!hasDatabase()) return [] as { id: number; label: string; code: string }[];
  const rows = await getDb()
    .select({ id: coupons.id, label: coupons.spinLabel, code: coupons.code })
    .from(coupons)
    .where(and(eq(coupons.spinEligible, true), eq(coupons.isActive, true)))
    .orderBy(asc(coupons.id));
  return rows.map((r) => ({ ...r, label: r.label || r.code }));
});

/** Recipes link products by slug; served from the cached catalogue instead of a second query. */
export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  if (slugs.length === 0) return [];
  const all = await getProducts();
  return all.filter((p) => slugs.includes(p.slug));
}
