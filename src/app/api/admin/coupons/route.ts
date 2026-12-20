import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { coupons } from "@/db/schema";
import { adminRoute, CouponInput } from "@/lib/admin-api";
import { readJson } from "@/lib/api";

export const POST = adminRoute(async (req: Request) => {
  const { expiresAt, ...data } = await readJson(req, CouponInput);
  const [coupon] = await getDb()
    .insert(coupons)
    .values({ ...data, maxDiscount: data.maxDiscount ?? null, usageLimit: data.usageLimit ?? null, expiresAt: expiresAt ? new Date(expiresAt) : null })
    .returning();
  return NextResponse.json({ coupon }, { status: 201 });
});
