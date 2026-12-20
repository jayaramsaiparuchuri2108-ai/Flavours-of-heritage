import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { categories } from "@/db/schema";
import { adminRoute, CategoryInput, idParam } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const data = await readJson(req, CategoryInput);
  const [category] = await getDb().update(categories).set(data).where(eq(categories.id, id)).returning();
  if (!category) return jsonError("Category not found", 404);
  return NextResponse.json({ category });
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  // Products in this category become uncategorised (FK is ON DELETE SET NULL).
  const [deleted] = await getDb().delete(categories).where(eq(categories.id, id)).returning({ id: categories.id });
  if (!deleted) return jsonError("Category not found", 404);
  return NextResponse.json({ ok: true });
});
