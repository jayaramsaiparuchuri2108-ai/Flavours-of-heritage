import { Show, UserButton } from "@clerk/nextjs";
import { LayoutDashboard, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { isClerkConfigured } from "@/lib/clerk-config";
import { getCategories } from "@/lib/data";
import { BagButton, CategoriesMenu, HeaderShell, MobileMenu, SearchButton } from "./header-client";

export const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/shop?category=veg-pickles,non-veg-pickles", label: "Pickles" },
  { href: "/shop?category=karam-podis,spice-powders", label: "Podis & Masalas" },
  { href: "/our-story", label: "Our Story" },
  { href: "/recipes", label: "Recipes" },
  { href: "/track-order", label: "Track Order" },
];

export async function SiteHeader() {
  const [user, categories] = await Promise.all([getCurrentUser(), getCategories()]);
  const isAdmin = isAdminUser(user);
  const cats = categories.map((c) => ({ slug: c.slug, name: c.name, image: c.image, description: c.description }));

  return (
    <HeaderShell>
      <div className="container-x flex h-[72px] items-center gap-4">
        <MobileMenu categories={cats} nav={NAV} signedIn={!!user} isAdmin={isAdmin} />
        <Logo className="shrink-0" />

        <nav aria-label="Primary" className="ml-6 hidden flex-1 items-center justify-center xl:flex">
          <ul className="flex items-center gap-1 whitespace-nowrap">
            <li>
              <NavLink href="/shop">Shop</NavLink>
            </li>
            <li>
              <CategoriesMenu categories={cats} />
            </li>
            {NAV.slice(1).map((n) => (
              <li key={n.href}>
                <NavLink href={n.href}>{n.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <SearchButton />
          {isClerkConfigured ? (
          <Show
            when="signed-in"
            fallback={
              <Link
                href="/sign-in"
                className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-ink transition hover:bg-sand sm:inline-flex"
              >
                <UserRound className="h-[18px] w-[18px]" aria-hidden />
                Sign in
              </Link>
            }
          >
            <Link href="/orders" className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink transition hover:bg-sand lg:inline-flex">
              <Package className="h-[18px] w-[18px]" aria-hidden />
              Orders
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 rounded-full bg-ink px-3 py-2 text-xs font-semibold uppercase tracking-wider text-cream transition hover:bg-maroon md:inline-flex"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden />
                Admin
              </Link>
            )}
            <div className="flex h-10 w-10 items-center justify-center">
              <UserButton />
            </div>
          </Show>
          ) : (
                <Link
                  href="/sign-in"
                  className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-ink transition hover:bg-sand sm:inline-flex"
                >
                  <UserRound className="h-[18px] w-[18px]" aria-hidden />
                  Sign in
                </Link>
          )}
          <BagButton />
        </div>
      </div>
    </HeaderShell>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="relative rounded-full px-3 py-2 text-[13.5px] font-semibold text-ink/85 transition after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-maroon after:transition-transform hover:text-maroon hover:after:scale-x-100"
    >
      {children}
    </Link>
  );
}
