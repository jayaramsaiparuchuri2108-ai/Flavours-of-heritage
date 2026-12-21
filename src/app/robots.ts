import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private or per-visitor pages: nothing for search engines here (they are also noindexed).
        disallow: ["/admin/", "/api/", "/checkout", "/cart", "/orders", "/account", "/sign-in", "/sign-up", "/track-order"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
