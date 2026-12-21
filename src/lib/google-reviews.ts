import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { reviews } from "@/db/schema";
import { getBusinessProfile } from "@/lib/data";

/** Thrown when sync can't run because something isn't set up yet; shown to the admin as-is. */
export class GoogleSetupError extends Error {}

type PlacesReview = {
  name?: string;
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  publishTime?: string;
};
type PlaceResponse = { displayName?: { text?: string }; rating?: number; userRatingCount?: number; reviews?: PlacesReview[]; error?: { message?: string; status?: string } };

export type GoogleSyncResult = { placeName: string; fetched: number; added: number; updated: number; googleRating: number | null; googleRatingCount: number | null };

async function placeId() {
  const fromProfile = (await getBusinessProfile()).googlePlaceId?.trim();
  return fromProfile || process.env.GOOGLE_PLACE_ID?.trim() || "";
}

/**
 * Pull the reviews Google Places API (New) returns for our place (Google returns at most 5) and
 * upsert them by review id. New reviews arrive as "pending"; re-syncing refreshes text, rating
 * and photo but never touches an admin's status or Featured choice.
 */
export async function syncGoogleReviews(): Promise<GoogleSyncResult> {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) throw new GoogleSetupError("Add GOOGLE_PLACES_API_KEY to your environment variables (Google Cloud → APIs & Services → Credentials, with “Places API (New)” enabled), then redeploy.");
  const id = await placeId();
  if (!id) throw new GoogleSetupError("Add your Google Place ID (starts with ChIJ…) in Admin → Business profile → Links, or set GOOGLE_PLACE_ID. The share.google link can't be used to fetch reviews.");
  if (/^https?:/i.test(id)) throw new GoogleSetupError("The Place ID looks like a link. Use the ChIJ… id from Google's Place ID Finder instead.");

  const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=en`, {
    headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "displayName,rating,userRatingCount,reviews" },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as PlaceResponse;
  if (!res.ok) {
    const msg = data.error?.message ?? `HTTP ${res.status}`;
    if (res.status === 400 || res.status === 404) throw new GoogleSetupError(`Google couldn't find that place: ${msg}. Check the Place ID.`);
    if (res.status === 403) throw new GoogleSetupError(`Google refused the request: ${msg}. Make sure “Places API (New)” is enabled for this key and billing is on.`);
    throw new Error(`Google Places API error: ${msg}`);
  }

  const list = (data.reviews ?? []).filter((r): r is PlacesReview & { name: string } => Boolean(r.name));
  let added = 0;
  let updated = 0;
  const db = getDb();
  for (const r of list) {
    const values = {
      name: r.authorAttribution?.displayName?.trim() || "Google user",
      rating: Math.min(5, Math.max(1, Math.round(r.rating ?? 5))),
      comment: (r.originalText?.text ?? r.text?.text ?? "").trim(),
      authorPhotoUrl: r.authorAttribution?.photoUri ?? null,
      authorUrl: r.authorAttribution?.uri ?? null,
      publishedAt: r.publishTime ? new Date(r.publishTime) : null,
    };
    const [row] = await db
      .insert(reviews)
      .values({ ...values, source: "google", externalId: r.name, status: "pending", isApproved: false, isFeatured: false, productId: null, location: "" })
      .onConflictDoUpdate({ target: reviews.externalId, set: values })
      .returning({ inserted: sql<boolean>`(xmax = 0)` });
    if (row?.inserted) added++;
    else updated++;
  }

  return { placeName: data.displayName?.text ?? "", fetched: list.length, added, updated, googleRating: data.rating ?? null, googleRatingCount: data.userRatingCount ?? null };
}
