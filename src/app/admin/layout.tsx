import { eq, inArray, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { RouteProgress } from "@/components/layout/route-progress";
import { MotionProvider } from "@/components/motion/motion-provider";
import { getDb, hasDatabase } from "@/db";
import { orders, returns } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Flavours of Heritage" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Second guard layer (middleware already checked): currentUser().publicMetadata.role === "admin"
  const user = await requireAdminPage();
  const dbReady = hasDatabase();
  let pendingCount = 0;
  let returnsCount = 0;
  if (dbReady) {
    const db = getDb();
    const [[o], [r]] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, ["pending", "confirmed"])),
      db.select({ n: sql<number>`count(*)::int` }).from(returns).where(eq(returns.status, "requested")),
    ]);
    pendingCount = o?.n ?? 0;
    returnsCount = r?.n ?? 0;
  }
  const name = user.firstName || user.emailAddresses[0]?.emailAddress || "Admin";
  return (
    <MotionProvider>
      <RouteProgress />
      <AdminShell adminName={name} pendingCount={pendingCount} returnsCount={returnsCount} dbReady={dbReady}>
        {children}
      </AdminShell>
    </MotionProvider>
  );
}
