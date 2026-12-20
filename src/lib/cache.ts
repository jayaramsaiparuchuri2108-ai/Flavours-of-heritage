import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";

/**
 * Cache tags for storefront reads. Anything that mutates catalogue, settings or
 * content data must call `revalidateStore()` (adminRoute does this for every
 * non-GET admin request; checkout/cancel/returns call it after stock changes).
 */
export const STORE_TAGS = ["catalog", "settings", "content", "coupons"] as const;
export type StoreTag = (typeof STORE_TAGS)[number];

/** Seconds before a cached read is refreshed even without an explicit revalidation. */
const REVALIDATE_SECONDS = 300;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

/** unstable_cache stores JSON, so Date fields come back as strings — turn them back into Dates. */
function revive<T>(value: T): T {
  if (Array.isArray(value)) return value.map(revive) as T;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = typeof v === "string" && k.endsWith("At") && ISO_DATE.test(v) ? new Date(v) : revive(v);
    }
    return out as T;
  }
  return value;
}

/**
 * Cross-request cache (Next data cache, tagged) + per-request dedupe (React cache),
 * so e.g. generateMetadata and the page share one lookup and repeat visits skip Neon.
 */
export function cachedRead<A extends unknown[], R>(key: string, tags: StoreTag[], fn: (...args: A) => Promise<R>) {
  const shared = unstable_cache(fn, ["foh", key], { tags: [...tags], revalidate: REVALIDATE_SECONDS });
  return cache(async (...args: A): Promise<R> => revive(await shared(...args)));
}

export function revalidateStore(tags: readonly StoreTag[] = STORE_TAGS) {
  for (const t of tags) {
    try {
      revalidateTag(t);
    } catch {
      // Outside a Next request (scripts) there is no cache to clear.
    }
  }
}
