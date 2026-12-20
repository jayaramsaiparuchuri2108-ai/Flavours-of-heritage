import { NextResponse } from "next/server";
import { adminRoute, InventoryInput } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { applyStockChanges } from "@/lib/inventory";

/** POST /api/admin/inventory — bulk/inline stock edits with an audit reason. */
export const POST = adminRoute(async (req: Request) => {
  const { changes, reason, note } = await readJson(req, InventoryInput);
  // Last write wins if the same variant appears twice in one request.
  const unique = [...new Map(changes.map((c) => [c.variantId, c])).values()];
  if (unique.some((c) => c.mode === "set" && c.value < 0)) return jsonError("Stock can't be set below 0.", 422);
  const result = await applyStockChanges(unique, reason, note);
  return NextResponse.json({ updated: result.applied.length, logged: result.logged, missing: result.missing });
});
