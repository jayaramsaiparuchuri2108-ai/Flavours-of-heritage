/**
 * Public origin of the storefront, without a trailing slash. Used for canonicals, sitemap, robots,
 * Open Graph and JSON-LD. The bare domain is normalised to www, which is where Vercel serves the
 * site (flavoursofheritage.com → 308 → www), so every canonical points at the final URL.
 */
function normalise(raw: string) {
  try {
    const u = new URL(raw);
    if (u.hostname === "flavoursofheritage.com") u.hostname = "www.flavoursofheritage.com";
    if (u.hostname.endsWith("flavoursofheritage.com")) u.protocol = "https:";
    return u.origin;
  } catch {
    return "https://www.flavoursofheritage.com";
  }
}

export const SITE_URL = normalise(process.env.NEXT_PUBLIC_SITE_URL || "https://www.flavoursofheritage.com");
