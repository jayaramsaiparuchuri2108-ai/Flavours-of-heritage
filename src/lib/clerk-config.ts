/** True when Clerk keys are present. Without them the storefront still renders, but all account/admin areas stay locked. */
export const isClerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
