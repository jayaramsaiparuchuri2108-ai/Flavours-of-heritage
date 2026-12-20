import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { coupons } from "@/db/schema";
import { adminRoute, CouponInput, idParam } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const { expiresAt, ...data } = await readJson(req, CouponInput);
  const [coupon] = await getDb()
    .update(coupons)
    .set({ ...data, maxDiscount: data.maxDiscount ?? null, usageLimit: data.usageLimit ?? null, expiresAt: expiresAt ? new Date(expiresAt) : null })
    .where(eq(coupons.id, id))
    .returning();
  if (!coupon) return jsonError("Coupon not found", 404);
  return NextResponse.json({ coupon });
});

export const DELETE = adminRoute(async (_req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const [deleted] = await getDb().delete(coupons).where(eq(coupons.id, id)).returning({ id: coupons.id });
  if (!deleted) return jsonError("Coupon not found", 404);
  return NextResponse.json({ ok: true });
});
