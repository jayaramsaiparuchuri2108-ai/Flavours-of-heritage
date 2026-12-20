import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { storeSettings } from "@/db/schema";
import { defaultSettings } from "@/db/seed-data";
import { adminRoute, ProfileInput } from "@/lib/admin-api";
import { readJson } from "@/lib/api";

/**
 * PUT /api/admin/profile — the business profile lives in store_settings.data.business.
 * Contact fields the storefront already reads (support email/phone, WhatsApp, Instagram)
 * are mirrored to the top-level settings so header, footer and emails stay in sync.
 */
export const PUT = adminRoute(async (req: Request) => {
  const input = await readJson(req, ProfileInput);
  const business = { ...input, pickupAddress: input.pickupSameAsRegistered ? input.registeredAddress : input.pickupAddress };
  const db = getDb();
  const existing = await db.query.storeSettings.findFirst({ where: eq(storeSettings.id, 1) });
  const base = { ...defaultSettings, ...(existing?.data ?? {}) };
  const data = {
    ...base,
    business,
    supportEmail: input.supportEmail,
    supportPhone: input.phone || base.supportPhone,
    whatsappNumber: input.whatsapp || base.whatsappNumber,
    instagramUrl: input.instagramUrl || base.instagramUrl,
  };
  await db
    .insert(storeSettings)
    .values({ id: 1, data })
    .onConflictDoUpdate({ target: storeSettings.id, set: { data, updatedAt: new Date() } });
  return NextResponse.json({ ok: true });
});
