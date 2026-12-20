import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { productVariants, products } from "@/db/schema";
import { adminRoute, ProductInput } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { findSlugConflict, slugConflictMessage } from "@/lib/slugs";

export const POST = adminRoute(async (req: Request) => {
  const { variants, ...data } = await readJson(req, ProductInput);
  const conflict = await findSlugConflict(data.slug);
  if (conflict) return jsonError(slugConflictMessage(conflict, data.slug), 409);

  const db = getDb();
  const [product] = await db.insert(products).values(data).returning();
  try {
    await db.insert(productVariants).values(variants.map(({ id: _id, stockBase: _b, ...v }, i) => ({ ...v, compareAtPrice: v.compareAtPrice ?? null, sortOrder: v.sortOrder || i + 1, productId: product.id })));
  } catch (e) {
    await db.delete(products).where(eq(products.id, product.id));
    throw e;
  }
  return NextResponse.json({ product }, { status: 201 });
});
