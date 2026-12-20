/** True when Clerk keys are present. Without them the storefront still renders, but all account/admin areas stay locked. */
export const isClerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/**
 * Auth pages live inside this app (embedded <SignIn/>/<SignUp/>), never on Clerk's hosted
 * Account Portal (accounts.<domain>). Set in code so a missing env var can't change it.
 */
export const CLERK_ROUTES = {
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
  afterAuthUrl: "/",
} as const;
