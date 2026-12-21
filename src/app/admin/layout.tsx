import { eq, inArray, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { RouteProgress } from "@/components/layout/route-progress";
import { MotionProvider } from "@/components/motion/motion-provider";
import { getDb, hasDatabase } from "@/db";
import { orders, returns, reviews } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Flavours of Heritage" }, robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Second guard layer (middleware already checked): currentUser().publicMetadata.role === "admin"
  const user = await requireAdminPage();
  const dbReady = hasDatabase();
  let pendingCount = 0;
  let returnsCount = 0;
  let reviewsCount = 0;
  if (dbReady) {
    const db = getDb();
    // Sidebar badges are nice-to-have: a failing count must never take down every admin page.
    const zero = (label: string) => (e: unknown) => {
      console.error(`[admin] ${label} badge count failed`, e);
      return [{ n: 0 }];
    };
    const [[o], [r], [rv]] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, ["pending", "confirmed"])).catch(zero("orders")),
      db.select({ n: sql<number>`count(*)::int` }).from(returns).where(eq(returns.status, "requested")).catch(zero("returns")),
      db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, "pending")).catch(zero("reviews")),
    ]);
    pendingCount = o?.n ?? 0;
    returnsCount = r?.n ?? 0;
    reviewsCount = rv?.n ?? 0;
  }
  const name = user.firstName || user.emailAddresses[0]?.emailAddress || "Admin";
  return (
    <MotionProvider>
      <RouteProgress />
      <AdminShell adminName={name} pendingCount={pendingCount} returnsCount={returnsCount} reviewsCount={reviewsCount} dbReady={dbReady}>
        {children}
      </AdminShell>
    </MotionProvider>
  );
}
