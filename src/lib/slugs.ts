import "server-only";
import { and, eq, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { products } from "@/db/schema";

/** Another product that already uses `slug` now, or used it before (it would hijack that redirect). */
export async function findSlugConflict(slug: string, excludeId?: number) {
  const [row] = await getDb()
    .select({ id: products.id, name: products.name, slug: products.slug })
    .from(products)
    .where(
      and(
        excludeId ? ne(products.id, excludeId) : undefined,
        or(eq(products.slug, slug), sql`${products.previousSlugs} @> ${JSON.stringify([slug])}::jsonb`),
      ),
    )
    .limit(1);
  if (!row) return null;
  return { id: row.id, name: row.name, kind: row.slug === slug ? ("current" as const) : ("previous" as const) };
}

export function slugConflictMessage(c: { name: string; kind: "current" | "previous" }, slug: string) {
  return c.kind === "current"
    ? `The URL /products/${slug} is already used by "${c.name}". Choose a different slug.`
    : `/products/${slug} is an old URL of "${c.name}" and still redirects there. Choose a different slug.`;
}

/** `base`, or `base-2`, `base-3`… — the first one no other product uses (now or previously). */
export async function uniqueSlug(base: string, excludeId?: number) {
  const root = base.replace(/-\d+$/, "") || "product";
  for (let i = 1; i <= 50; i++) {
    const candidate = i === 1 ? base : `${root}-${i}`;
    if (!(await findSlugConflict(candidate, excludeId))) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}
