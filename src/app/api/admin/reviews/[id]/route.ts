import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { reviews } from "@/db/schema";
import { adminRoute, idParam } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { syncProductRating } from "@/lib/ratings";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({ isApproved: z.boolean().optional(), isFeatured: z.boolean().optional() });

export const PATCH = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const data = await readJson(req, Body);
  const [review] = await getDb().update(reviews).set(data).where(eq(reviews.id, id)).returning();
  if (!review) return jsonError("Review not found", 404);
  await syncProductRating(review.productId);
  return NextResponse.json({ review });
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const [deleted] = await getDb().delete(reviews).where(eq(reviews.id, id)).returning({ id: reviews.id, productId: reviews.productId });
  if (!deleted) return jsonError("Review not found", 404);
  await syncProductRating(deleted.productId);
  return NextResponse.json({ ok: true });
});
