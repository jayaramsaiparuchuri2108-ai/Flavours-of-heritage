import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { cache } from "react";
import { isClerkConfigured } from "./clerk-config";

type ClerkUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export function isAdminUser(user: { publicMetadata?: Record<string, unknown> } | null | undefined) {
  return user?.publicMetadata?.role === "admin";
}

export function primaryEmail(user: ClerkUser | null | undefined) {
  if (!user) return null;
  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
  return (primary ?? user.emailAddresses[0])?.emailAddress?.toLowerCase() ?? null;
}

/**
 * Safe wrapper: returns null instead of throwing when Clerk isn't reachable/configured.
 * - auth() reads the session token locally, so signed-out visitors never hit Clerk's API.
 * - React cache() makes the header, page and metadata share one currentUser() call per request.
 * Admin checks still read publicMetadata from the fetched user, never from session claims.
 */
export const getCurrentUser = cache(async (): Promise<ClerkUser | null> => {
  if (!isClerkConfigured) return null;
  try {
    const { userId } = await auth();
    if (!userId) return null;
    return await currentUser();
  } catch {
    return null;
  }
});

/** For /admin pages and layouts. Redirects non-admins. */
export async function requireAdminPage(): Promise<ClerkUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/admin");
  if (!isAdminUser(user)) redirect("/?error=admin-only");
  return user;
}

const adminContext = new AsyncLocalStorage<{ email: string }>();

/** Runs `fn` with the verified admin available to `currentAdminEmail()` (used for audit logs). */
export function withAdminContext<T>(user: ClerkUser, fn: () => Promise<T>) {
  return adminContext.run({ email: primaryEmail(user) ?? user.id }, fn);
}

/** Email of the admin making the current /api/admin request ("" outside one). */
export function currentAdminEmail() {
  return adminContext.getStore()?.email ?? "";
}

/** For /api/admin/** route handlers. Returns the admin user or a JSON error response. */
export async function requireAdminApi(): Promise<{ user: ClerkUser } | { response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!isAdminUser(user)) return { response: NextResponse.json({ error: "Admin access required" }, { status: 403 }) };
  return { user };
}
