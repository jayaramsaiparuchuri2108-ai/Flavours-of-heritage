import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const SITE_NAME = "Flavours of Heritage";
export const DEFAULT_TITLE = "Flavours of Heritage | Homemade Andhra Pickles & Podis";
export const DEFAULT_DESCRIPTION =
  "Shop authentic homemade Andhra and Telugu pickles, karam podis, masalas and festive sweets. Small-batch, preservative-free and delivered across India.";
/** Served by app/opengraph-image.tsx (1200×630). */
export const DEFAULT_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Flavours of Heritage — homemade Andhra pickles, podis and sweets" };

/** For private, per-visitor and filter/search pages: keep them out of Google entirely. */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false, googleBot: { index: false, follow: false } };

export function absoluteUrl(pathOrUrl: string) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

const FILLERS = ["Handmade in small batches in Andhra.", "Preservative-free, packed fresh to order and delivered across India."];
const sentence = (s: string) => {
  const t = s.trim().replace(/\s+/g, " ");
  return t && !/[.!?…]$/.test(t) ? `${t}.` : t;
};

/**
 * A 140–160 character meta description from real page/product copy: joins the given sentences,
 * tops up with brand facts if it's short, and trims at a word boundary if it's long.
 */
export function metaDescription(...parts: (string | null | undefined)[]) {
  let out = "";
  for (const s of [...parts.filter((p): p is string => Boolean(p?.trim())).map(sentence), ...FILLERS]) {
    if (out.length >= 140) break;
    if (out.includes(s)) continue;
    out = out ? `${out} ${s}` : s;
  }
  if (out.length > 160) {
    const cut = out.slice(0, 159);
    out = `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:–—-]+$/, "")}…`;
  }
  return out;
}

type Image = { url: string; width?: number; height?: number; alt?: string };

/**
 * Complete metadata for one indexable page: unique title + description, a self-referencing
 * canonical (path only, never query params) and matching Open Graph / Twitter cards.
 * Child metadata replaces the parent's openGraph object wholesale, so site-wide OG fields are set here.
 */
export function pageMetadata({
  title,
  description,
  path,
  images,
  absoluteTitle = false,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  images?: Image[];
  absoluteTitle?: boolean;
  type?: "website" | "article";
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  const imgs = (images?.length ? images : [DEFAULT_OG_IMAGE]).map((i) => ({ ...i, url: absoluteUrl(i.url) }));
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type, locale: "en_IN", siteName: SITE_NAME, url: path, title: fullTitle, description, images: imgs },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: imgs.map((i) => i.url) },
  };
}

/** "15 min", "1 hr 20 mins", "45 minutes" → ISO-8601 duration for Recipe schema; undefined if unparseable. */
export function isoDuration(text: string) {
  const h = /(\d+)\s*(h|hr|hrs|hour|hours)\b/i.exec(text)?.[1];
  const m = /(\d+)\s*(m|min|mins|minute|minutes)\b/i.exec(text)?.[1];
  if (!h && !m) return undefined;
  return `PT${h ? `${Number(h)}H` : ""}${m ? `${Number(m)}M` : ""}`;
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}
