import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { coupons } from "@/db/schema";
import { handle, jsonError, readJson } from "@/lib/api";
import { evaluateCoupon } from "@/lib/utils";

const Body = z.object({ code: z.string().trim().min(1).max(40), subtotal: z.number().min(0) });

export const POST = handle(async (req: Request) => {
  const { code, subtotal } = await readJson(req, Body);
  const coupon = await getDb().query.coupons.findFirst({ where: eq(coupons.code, code.toUpperCase()) });
  if (!coupon) return jsonError("That coupon code doesn't exist.", 404);
  const result = evaluateCoupon(coupon, subtotal);
  if ("error" in result) return jsonError(result.error, 422);
  return NextResponse.json({
    discount: result.discount,
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrder: coupon.minOrder,
      maxDiscount: coupon.maxDiscount,
      expiresAt: coupon.expiresAt,
      usageLimit: coupon.usageLimit,
      usedCount: coupon.usedCount,
      isActive: coupon.isActive,
    },
  });
});
