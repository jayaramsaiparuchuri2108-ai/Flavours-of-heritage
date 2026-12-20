import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { coupons, spinEntries } from "@/db/schema";
import { handle, jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getSpinSegments } from "@/lib/data";
import { istDateKey } from "@/lib/utils";

export const GET = handle(async () => {
  const segments = await getSpinSegments();
  const user = await getCurrentUser();
  let today: { couponCode: string | null } | undefined;
  if (user) {
    today = await getDb().query.spinEntries.findFirst({ where: and(eq(spinEntries.userId, user.id), eq(spinEntries.spinDate, istDateKey())) });
  }
  return NextResponse.json({ segments, signedIn: !!user, spunToday: !!today, todayCode: today?.couponCode ?? null });
});

export const POST = handle(async () => {
  const user = await getCurrentUser();
  if (!user) return jsonError("Sign in to spin the Heritage Wheel.", 401);
  const db = getDb();
  const day = istDateKey();

  const existing = await db.query.spinEntries.findFirst({ where: and(eq(spinEntries.userId, user.id), eq(spinEntries.spinDate, day)) });
  if (existing) return jsonError(`You've already spun today — your code is ${existing.couponCode}. Come back tomorrow!`, 429);

  const pool = await db.select().from(coupons).where(and(eq(coupons.spinEligible, true), eq(coupons.isActive, true)));
  const valid = pool.filter((c) => (!c.expiresAt || c.expiresAt.getTime() > Date.now()) && (c.usageLimit === null || c.usedCount < c.usageLimit));
  if (valid.length === 0) return jsonError("The wheel is resting today — no rewards are available right now.", 409);

  // Weighted random pick (server-side, so the outcome can't be tampered with)
  const totalWeight = valid.reduce((s, c) => s + Math.max(1, c.spinWeight), 0);
  let roll = Math.random() * totalWeight;
  let won = valid[0];
  for (const c of valid) {
    roll -= Math.max(1, c.spinWeight);
    if (roll <= 0) {
      won = c;
      break;
    }
  }

  try {
    await db.insert(spinEntries).values({ userId: user.id, spinDate: day, couponId: won.id, couponCode: won.code });
  } catch {
    return jsonError("You've already spun today. Come back tomorrow!", 429);
  }

  const segments = await getSpinSegments();
  return NextResponse.json({
    couponId: won.id,
    code: won.code,
    label: won.spinLabel || won.code,
    description: won.description,
    segmentIndex: Math.max(0, segments.findIndex((s) => s.id === won.id)),
  });
});
