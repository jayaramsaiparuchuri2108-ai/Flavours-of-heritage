import type { MetadataRoute } from "next";
import type { Category, Product, Recipe } from "@/db/schema";
import { getCategories, getProducts, getRecipes } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

// Rebuilt at most hourly, so new or renamed products show up without a redeploy.
export const revalidate = 3600;

type Freq = MetadataRoute.Sitemap[number]["changeFrequency"];
/** Indexable static pages only. Private, filter and search URLs are noindexed and never listed. */
const PAGES: { path: string; priority: number; changeFrequency: Freq; catalog?: boolean }[] = [
  { path: "/", priority: 1, changeFrequency: "daily", catalog: true },
  { path: "/shop", priority: 0.9, changeFrequency: "daily", catalog: true },
  { path: "/recipes", priority: 0.6, changeFrequency: "weekly" },
  { path: "/our-story", priority: 0.6, changeFrequency: "monthly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/earn-with-fun", priority: 0.4, changeFrequency: "monthly" },
  { path: "/shipping-delivery-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/cancellation-refund-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy-policy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms-and-conditions", priority: 0.2, changeFrequency: "yearly" },
];

const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
const abs = (src: string) => (src.startsWith("http") ? src : `${SITE_URL}${src}`);
const latest = (dates: (Date | string | null | undefined)[]) => {
  const t = dates.map((d) => (d ? new Date(d).getTime() : NaN)).filter((n) => !Number.isNaN(n));
  return t.length ? new Date(Math.max(...t)) : undefined;
};
/** A sitemap must never fail: on a DB error, list what we can. */
const safe = async <T,>(fn: () => Promise<T[]>): Promise<T[]> => {
  try {
    return await fn();
  } catch (e) {
    console.error("[sitemap] data source failed", e);
    return [];
  }
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, recipes] = await Promise.all([safe<Product>(getProducts), safe<Category>(getCategories), safe<Recipe>(getRecipes)]);
  const catalogUpdated = latest(products.map((p) => p.updatedAt));

  return [
    // Content pages have no edit timestamp, so they carry no lastModified rather than a fake "now".
    ...PAGES.map((p) => ({ url: url(p.path), lastModified: p.catalog ? catalogUpdated : p.path === "/recipes" ? latest(recipes.map((r) => r.createdAt)) : undefined, changeFrequency: p.changeFrequency, priority: p.priority })),
    ...categories.map((c) => ({
      url: url(`/shop/${c.slug}`),
      lastModified: latest([...products.filter((p) => p.categoryId === c.id).map((p) => p.updatedAt), c.createdAt]),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: c.image ? [abs(c.image)] : undefined,
    })),
    ...products.map((p) => ({
      url: url(`/products/${p.slug}`),
      lastModified: latest([p.updatedAt, p.createdAt]),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.images.slice(0, 3).map(abs),
    })),
    ...recipes.map((r) => ({ url: url(`/recipes/${r.slug}`), lastModified: latest([r.createdAt]), changeFrequency: "monthly" as const, priority: 0.5, images: r.image ? [abs(r.image)] : undefined })),
  ];
}
