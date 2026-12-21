import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/metadata";
import { CLERK_ROUTES, isClerkConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = { title: "Create account", robots: NOINDEX };

export default function SignUpPage() {
  return (
    <div className="container-x flex min-h-[70vh] flex-col items-center justify-center gap-6 py-16">
      <div className="text-center">
        <p className="eyebrow">Join the family</p>
        <h1 className="mt-2 font-display text-4xl">Create your account</h1>
        <p className="mt-2 text-sm text-ink-muted">Just your email — track orders and spin the daily wheel.</p>
      </div>
      {isClerkConfigured ? (
        <SignUp routing="path" path={CLERK_ROUTES.signUpUrl} signInUrl={CLERK_ROUTES.signInUrl} fallbackRedirectUrl={CLERK_ROUTES.afterAuthUrl} />
      ) : (
        <p className="card max-w-md p-6 text-center text-sm text-ink-soft">Accounts are being set up. You can still shop and check out as a guest.</p>
      )}
    </div>
  );
}
