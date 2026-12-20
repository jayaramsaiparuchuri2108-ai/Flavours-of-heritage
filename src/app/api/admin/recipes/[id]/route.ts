import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { recipes } from "@/db/schema";
import { adminRoute, idParam, RecipeInput } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const data = await readJson(req, RecipeInput);
  const [recipe] = await getDb().update(recipes).set(data).where(eq(recipes.id, id)).returning();
  if (!recipe) return jsonError("Recipe not found", 404);
  return NextResponse.json({ recipe });
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const [deleted] = await getDb().delete(recipes).where(eq(recipes.id, id)).returning({ id: recipes.id });
  if (!deleted) return jsonError("Recipe not found", 404);
  return NextResponse.json({ ok: true });
});
