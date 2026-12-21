import { clerkClient, clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { isClerkConfigured } from "@/lib/clerk-config";

// Plain path checks (Clerk Core 3 deprecates createRouteMatcher). These are a first gate only:
// every /admin page and /api/admin handler re-checks with currentUser() on the server.
const isAdminPath = (p: string) => p === "/admin" || p.startsWith("/admin/") || p === "/api/admin" || p.startsWith("/api/admin/");
const isCustomerPath = (p: string) => p === "/orders" || p.startsWith("/orders/");

function deny(req: NextRequest, status: 401 | 403 | 503, reason: string) {
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: reason }, { status });
  if (status === 401) {
    const signIn = new URL("/sign-in", req.url);
    signIn.searchParams.set("redirect_url", req.nextUrl.pathname);
    return NextResponse.redirect(signIn);
  }
  return NextResponse.redirect(new URL("/?error=admin-only", req.url));
}

/**
 * /shop?category=<one-slug> (old links, no search) → 308 to that category's own page /shop/<slug>.
 * Done here because the shop page streams, and a redirect from inside it would be a 200.
 */
function categoryRedirect(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  if (pathname !== "/shop") return null;
  const cat = searchParams.get("category")?.trim() ?? "";
  if (!/^[a-z0-9-]+$/.test(cat) || searchParams.get("q")?.trim()) return null;
  const url = req.nextUrl.clone();
  url.pathname = `/shop/${cat}`;
  url.searchParams.delete("category");
  return NextResponse.redirect(url, 308);
}

const withClerk = clerkMiddleware(async (auth, req) => {
  const path = req.nextUrl.pathname;
  const moved = categoryRedirect(req);
  if (moved) return moved;

  if (isCustomerPath(path)) {
    const { userId } = await auth();
    if (!userId) return deny(req, 401, "Not signed in");
  }

  if (isAdminPath(path)) {
    const { userId } = await auth();
    if (!userId) return deny(req, 401, "Not signed in");
    // currentUser() isn't available in middleware, so read the same user record from the Clerk
    // Backend API and check publicMetadata.role (never sessionClaims.metadata).
    let role: unknown;
    try {
      const user = await (await clerkClient()).users.getUser(userId);
      role = user.publicMetadata?.role;
    } catch {
      role = undefined;
    }
    if (role !== "admin") return deny(req, 403, "Admin access required");
  }
});

function withoutClerk(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const moved = categoryRedirect(req);
  if (moved) return moved;
  if (isAdminPath(path)) return deny(req, 503, "Authentication is not configured");
  if (isCustomerPath(path)) return NextResponse.redirect(new URL("/sign-in", req.url));
  return NextResponse.next();
}

export default isClerkConfigured ? withClerk : withoutClerk;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|avif|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4|webm)).*)",
    "/(api|trpc)(.*)",
  ],
};
