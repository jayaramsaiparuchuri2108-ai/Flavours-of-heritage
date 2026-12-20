import { desc } from "drizzle-orm";
import { CouponsManager } from "@/components/admin/coupons-manager";
import { getDb, hasDatabase } from "@/db";
import { coupons } from "@/db/schema";

export const metadata = { title: "Coupons & Spin" };

export default async function AdminCouponsPage() {
  if (!hasDatabase()) return <p className="text-ink-muted">Connect the database to manage coupons.</p>;
  const list = await getDb().select().from(coupons).orderBy(desc(coupons.isActive), desc(coupons.createdAt));
  return <CouponsManager coupons={list} />;
}
