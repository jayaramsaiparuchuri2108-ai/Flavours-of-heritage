import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, products } from "@/db/schema";
import { adminRoute } from "@/lib/admin-api";
import { readJson } from "@/lib/api";
import { generateSeo } from "@/lib/seo";

export const maxDuration = 60;

const Body = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(5),
  onlyMissing: z.boolean().default(true),
});

/**
 * POST /api/admin/seo/bulk — fill SEO title/description/keywords for up to 5 products per call
 * (the client batches). Slugs are never changed in bulk: live URLs stay put.
 */
export const POST = adminRoute(async (req: Request) => {
  const { ids, onlyMissing } = await readJson(req, Body);
  const db = getDb();
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      teluguName: products.teluguName,
      shortDescription: products.shortDescription,
      ingredients: products.ingredients,
      tags: products.tags,
      seoTitle: products.seoTitle,
      seoDescription: products.seoDescription,
      seoKeywords: products.seoKeywords,
      category: categories.name,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(inArray(products.id, ids));

  const results = await Promise.all(
    rows.map(async (p) => {
      if (onlyMissing && p.seoTitle && p.seoDescription && p.seoKeywords.length) return { id: p.id, name: p.name, status: "skipped" as const };
      try {
        const seo = await generateSeo({
          name: p.name,
          teluguName: p.teluguName || undefined,
          category: p.category ?? undefined,
          shortDescription: p.shortDescription || undefined,
          ingredients: p.ingredients || undefined,
          tags: p.tags,
        });
        await db
          .update(products)
          .set({
            seoTitle: onlyMissing && p.seoTitle ? p.seoTitle : seo.seoTitle,
            seoDescription: onlyMissing && p.seoDescription ? p.seoDescription : seo.seoDescription,
            seoKeywords: onlyMissing && p.seoKeywords.length ? p.seoKeywords : seo.keywords,
            updatedAt: new Date(),
          })
          .where(eq(products.id, p.id));
        return { id: p.id, name: p.name, status: "updated" as const, source: seo.source };
      } catch (e) {
        return { id: p.id, name: p.name, status: "failed" as const, error: e instanceof Error ? e.message : "failed" };
      }
    }),
  );
  return NextResponse.json({ results });
});
