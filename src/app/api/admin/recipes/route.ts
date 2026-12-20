import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { recipes } from "@/db/schema";
import { adminRoute, RecipeInput } from "@/lib/admin-api";
import { readJson } from "@/lib/api";

export const POST = adminRoute(async (req: Request) => {
  const data = await readJson(req, RecipeInput);
  const [recipe] = await getDb().insert(recipes).values(data).returning();
  return NextResponse.json({ recipe }, { status: 201 });
});
