"use client";

import { UserButton } from "@clerk/nextjs";
import { AnimatePresence, motion } from "framer-motion";
import { BadgePercent, Boxes, Building2, ExternalLink, FolderTree, LayoutDashboard, Menu, MessageSquareQuote, Newspaper, Package, PackageX, ShoppingCart, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", Icon: ShoppingCart },
  { href: "/admin/products", label: "Products", Icon: Package },
  { href: "/admin/inventory", label: "Inventory", Icon: Boxes },
  { href: "/admin/returns", label: "Returns", Icon: PackageX },
  { href: "/admin/categories", label: "Categories", Icon: FolderTree },
  { href: "/admin/reviews", label: "Reviews", Icon: MessageSquareQuote },
  { href: "/admin/coupons", label: "Coupons & Spin", Icon: BadgePercent },
  { href: "/admin/content", label: "Content & Settings", Icon: Newspaper },
  { href: "/admin/customers", label: "Customers", Icon: Users },
  { href: "/admin/profile", label: "Business profile", Icon: Building2 },
];

export function AdminShell({ children, adminName, pendingCount, returnsCount = 0, reviewsCount = 0, dbReady }: { children: React.ReactNode; adminName: string; pendingCount: number; returnsCount?: number; reviewsCount?: number; dbReady: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 p-3">
      {NAV.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className={cn("relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors", isActive(href) ? "text-cream" : "text-cream/70 hover:bg-cream/5 hover:text-cream")}>
          {isActive(href) && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-cream/12 ring-1 ring-cream/15" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
          <Icon className="relative h-[18px] w-[18px]" aria-hidden />
          <span className="relative flex-1">{label}</span>
          {href === "/admin/orders" && pendingCount > 0 && <span className="relative rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">{pendingCount}</span>}
          {href === "/admin/returns" && returnsCount > 0 && <span className="relative rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink" title="Awaiting review">{returnsCount}</span>}
          {href === "/admin/reviews" && reviewsCount > 0 && <span className="relative rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink" title="Awaiting moderation">{reviewsCount}</span>}
        </Link>
      ))}
      <div className="mt-auto space-y-1 border-t border-cream/10 pt-3">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-cream/70 hover:bg-cream/5 hover:text-cream">
          <ExternalLink className="h-[18px] w-[18px]" aria-hidden /> View storefront
        </Link>
      </div>
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 border-b border-cream/10 px-5 py-5">
      <LogoMark size={40} />
      <div>
        <p className="font-display text-xl font-semibold leading-none text-cream">Flavours</p>
        <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.3em] text-gold-soft">Admin console</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-cream">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[linear-gradient(180deg,#4A0E14_0%,#241612_100%)] lg:flex">
        {brand}
        {nav}
      </aside>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-[linear-gradient(180deg,#4A0E14_0%,#241612_100%)]" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 300, damping: 32 }}>
              <div className="flex items-center justify-between pr-3">
                {brand}
                <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-cream hover:bg-cream/10" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {nav}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-cream/90 px-4 backdrop-blur sm:px-8">
          <button type="button" onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-sand lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <p className="text-sm text-ink-muted">
            Welcome back, <span className="font-semibold text-ink">{adminName}</span>
          </p>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden rounded-full bg-maroon/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-maroon sm:inline">Admin</span>
            <UserButton />
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
          {!dbReady && (
            <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <strong>Database not connected.</strong> Add <code className="rounded bg-amber-100 px-1">DATABASE_URL</code> to <code className="rounded bg-amber-100 px-1">.env.local</code>, then run{" "}
              <code className="rounded bg-amber-100 px-1">npm run db:push</code> and <code className="rounded bg-amber-100 px-1">npm run db:seed</code>. Admin edits are disabled until then.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
