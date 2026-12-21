import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/metadata";
import { CLERK_ROUTES, isClerkConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = { title: "Sign in", robots: NOINDEX };

export default function SignInPage() {
  return (
    <div className="container-x flex min-h-[70vh] flex-col items-center justify-center gap-6 py-16">
      <div className="text-center">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-2 font-display text-4xl">Sign in to your heritage pantry</h1>
      </div>
      {isClerkConfigured ? (
        <SignIn routing="path" path={CLERK_ROUTES.signInUrl} signUpUrl={CLERK_ROUTES.signUpUrl} fallbackRedirectUrl={CLERK_ROUTES.afterAuthUrl} />
      ) : (
        <p className="card max-w-md p-6 text-center text-sm text-ink-soft">Accounts are being set up. You can still shop and check out as a guest.</p>
      )}
    </div>
  );
}
