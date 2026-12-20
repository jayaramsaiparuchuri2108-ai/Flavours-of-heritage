import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, products } from "@/db/schema";
import { adminRoute } from "@/lib/admin-api";
import { readJson } from "@/lib/api";
import { generateSeo } from "@/lib/seo";
import { findSlugConflict, uniqueSlug } from "@/lib/slugs";

export const maxDuration = 60;

const Body = z.object({
  productId: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(160),
  teluguName: z.string().trim().max(160).optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  shortDescription: z.string().trim().max(500).optional(),
  ingredients: z.string().trim().max(1000).optional(),
  packs: z.array(z.string().max(40)).max(10).optional(),
  tags: z.array(z.string().max(40)).max(15).optional(),
});

/**
 * POST /api/admin/seo/generate — SEO title, meta description, keywords and a collision-free slug.
 * Uses Claude when ANTHROPIC_API_KEY is set, otherwise (or on any AI failure) a deterministic generator.
 * Never writes to the database: the editor shows the result and the admin decides.
 */
export const POST = adminRoute(async (req: Request) => {
  const body = await readJson(req, Body);
  const db = getDb();
  const [category, current] = await Promise.all([
    body.categoryId ? db.query.categories.findFirst({ where: eq(categories.id, body.categoryId), columns: { name: true } }) : null,
    body.productId ? db.query.products.findFirst({ where: eq(products.id, body.productId), columns: { slug: true, isActive: true } }) : null,
  ]);

  const seo = await generateSeo({ ...body, category: category?.name });

  // Keep the product's own slug if the suggestion is just that slug again.
  let slug = seo.slug;
  let slugNote = "";
  let slugAvailable = true;
  if (current && slug === current.slug) {
    slugNote = "Same as the current URL.";
  } else {
    const conflict = await findSlugConflict(slug, body.productId);
    if (conflict) {
      slugAvailable = false;
      const free = await uniqueSlug(slug, body.productId);
      slugNote = `"${slug}" is already used${conflict.kind === "previous" ? " as an old URL" : ""} by "${conflict.name}", so "${free}" is suggested instead.`;
      slug = free;
    }
    if (current) {
      slugNote += `${slugNote ? " " : ""}${current.isActive ? "This product is live: changing" : "Changing"} the URL from /products/${current.slug} keeps a permanent (308) redirect from the old address, but search engines take time to update and shared links will redirect.`;
    }
  }

  return NextResponse.json({ ...seo, slug, slugAvailable, slugNote });
});
