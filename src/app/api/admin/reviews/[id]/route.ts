import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { reviews } from "@/db/schema";
import { adminRoute, idParam } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { syncProductRating } from "@/lib/ratings";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  /** Legacy toggle from older admin screens; maps onto status. */
  isApproved: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

/** Approve / reject / feature. Featuring approves; rejecting or un-approving un-features. */
export const PATCH = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const b = await readJson(req, Body);
  let status = b.status ?? (b.isApproved === undefined ? undefined : b.isApproved ? "approved" : "pending");
  let isFeatured = b.isFeatured;
  if (isFeatured) status = "approved";
  if (status && status !== "approved") isFeatured = false;

  const set: Partial<typeof reviews.$inferInsert> = {};
  if (status) Object.assign(set, { status, isApproved: status === "approved" });
  if (isFeatured !== undefined) set.isFeatured = isFeatured;
  if (Object.keys(set).length === 0) return jsonError("Nothing to update.", 422);

  const [review] = await getDb().update(reviews).set(set).where(eq(reviews.id, id)).returning();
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
