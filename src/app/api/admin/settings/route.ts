import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { storeSettings } from "@/db/schema";
import { defaultSettings } from "@/db/seed-data";
import { adminRoute, SettingsInput } from "@/lib/admin-api";
import { readJson } from "@/lib/api";

export const PUT = adminRoute(async (req: Request) => {
  const input = await readJson(req, SettingsInput);
  const db = getDb();
  // Merge, so keys this form doesn't edit (e.g. the business profile) are preserved.
  const existing = await db.query.storeSettings.findFirst({ where: eq(storeSettings.id, 1) });
  const data = { ...defaultSettings, ...(existing?.data ?? {}), ...input };
  await db
    .insert(storeSettings)
    .values({ id: 1, data })
    .onConflictDoUpdate({ target: storeSettings.id, set: { data, updatedAt: new Date() } });
  return NextResponse.json({ ok: true });
});
