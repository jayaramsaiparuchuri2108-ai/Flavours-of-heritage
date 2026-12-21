/**
 * FSSAI registration from the certificate issued by the Krishna district authority under the
 * FSS Act, 2006. Used when Admin → Profile has no FSSAI number saved; a saved value wins.
 * The number stays the same when the registration is renewed.
 */
export const DEFAULT_FSSAI_NUMBER = "20124121000320";

/** Public Google Business Profile share link for "Leave us a review" (users only; not a Places API id). */
export const DEFAULT_GOOGLE_REVIEW_URL = "https://share.google/7hHNv9uzHPfXCIKao";

export function fssaiNumber(saved?: string | null): string {
  return saved?.trim() || DEFAULT_FSSAI_NUMBER;
}
