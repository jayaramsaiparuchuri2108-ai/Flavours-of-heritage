import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { categories } from "@/db/schema";
import { adminRoute, CategoryInput } from "@/lib/admin-api";
import { readJson } from "@/lib/api";

export const POST = adminRoute(async (req: Request) => {
  const data = await readJson(req, CategoryInput);
  const [category] = await getDb().insert(categories).values(data).returning();
  return NextResponse.json({ category }, { status: 201 });
});
