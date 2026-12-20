import type { NextConfig } from "next";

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
