/** Public origin of the storefront, without a trailing slash. Used for sitemap, robots and metadata. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.flavoursofheritage.com").replace(/\/+$/, "");
