import { and, eq, inArray, notInArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { productVariants, products } from "@/db/schema";
import { adminRoute, idParam, ProductInput } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { applyStockChanges, type StockChange } from "@/lib/inventory";
import { findSlugConflict, slugConflictMessage } from "@/lib/slugs";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const { variants, ...data } = await readJson(req, ProductInput);
  const db = getDb();

  const current = await db.query.products.findFirst({ where: eq(products.id, id), columns: { slug: true, previousSlugs: true } });
  if (!current) return jsonError("Product not found", 404);

  // Slug change: keep the old URL as a permanent redirect, and refuse slugs another product owns.
  let previousSlugs = current.previousSlugs;
  if (data.slug !== current.slug) {
    const conflict = await findSlugConflict(data.slug, id);
    if (conflict) return jsonError(slugConflictMessage(conflict, data.slug), 409);
    previousSlugs = [...new Set([...current.previousSlugs, current.slug])].filter((s) => s !== data.slug).slice(-20);
  }

  const [product] = await db.update(products).set({ ...data, previousSlugs, updatedAt: new Date() }).where(eq(products.id, id)).returning();

  const keepIds = variants.map((v) => v.id).filter((x): x is number => !!x);
  // Remove variants that were deleted in the editor
  await db.delete(productVariants).where(keepIds.length ? and(eq(productVariants.productId, id), notInArray(productVariants.id, keepIds)) : eq(productVariants.productId, id));
  // Only update variants that actually belong to this product
  const owned = keepIds.length ? await db.select({ id: productVariants.id }).from(productVariants).where(and(eq(productVariants.productId, id), inArray(productVariants.id, keepIds))) : [];
  const ownedSet = new Set(owned.map((o) => o.id));

  const stockChanges: StockChange[] = [];
  await Promise.all(
    variants.map((v, i) => {
      const values = { label: v.label, weightGrams: v.weightGrams, price: v.price, compareAtPrice: v.compareAtPrice ?? null, sku: v.sku, sortOrder: v.sortOrder || i + 1 };
      if (v.id && ownedSet.has(v.id)) {
        // Stock goes through the audited, race-safe path. With stockBase we apply only the
        // admin's edit as a delta, so sales made while the editor was open are kept.
        if (v.stockBase === undefined) stockChanges.push({ variantId: v.id, mode: "set", value: v.stock });
        else if (v.stock !== v.stockBase) stockChanges.push({ variantId: v.id, mode: "delta", value: v.stock - v.stockBase });
        return db.update(productVariants).set(values).where(eq(productVariants.id, v.id));
      }
      return db.insert(productVariants).values({ ...values, stock: v.stock, productId: id });
    }),
  );
  if (stockChanges.length) await applyStockChanges(stockChanges, "product_editor", `Edited in product editor (${product.name})`);

  return NextResponse.json({ product });
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const [deleted] = await getDb().delete(products).where(eq(products.id, id)).returning({ id: products.id });
  if (!deleted) return jsonError("Product not found", 404);
  return NextResponse.json({ ok: true });
});
