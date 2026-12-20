import type { NextConfig } from "next";

// NEXT_PUBLIC_* values are baked in at build time. A production deploy built without the Clerk
// keys silently ships "Accounts are being set up" — fail the Vercel production build instead,
// so the last good deployment stays live. Preview/local builds are unaffected.
if (process.env.VERCEL_ENV === "production") {
  const missing = ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"].filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`Missing ${missing.join(", ")} in Vercel Production environment variables.`);
}

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  experimental: {
    // Reuse recently visited pages from the client router cache instead of refetching on every
    // back/forward or repeat click. Mutations call router.refresh(), which bypasses this.
    staleTimes: { dynamic: 30, static: 180 },
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
