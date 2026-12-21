import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { jsonError } from "@/lib/api";
import { GoogleSetupError, syncGoogleReviews } from "@/lib/google-reviews";

/** Admin only (middleware + adminRoute). Pulls the latest Google reviews into moderation. */
export const POST = adminRoute(async (_req: Request) => {
  try {
    const result = await syncGoogleReviews();
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof GoogleSetupError) return jsonError(e.message, 400);
    console.error("[google-reviews] sync failed", e);
    return jsonError("Couldn't reach Google right now. Please try again in a minute.", 502);
  }
});
