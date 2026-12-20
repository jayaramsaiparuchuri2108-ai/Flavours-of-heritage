import type { Order, ReturnRequest, ReturnStatus } from "@/db/schema";

/**
 * Return policy, enforced on the server (API) and mirrored in the UI:
 *  - the only accepted reason is "wrong_product" (DB enum has just this value too);
 *  - only products flagged `returnsEligible` in Admin → Products;
 *  - only delivered orders, within RETURN_WINDOW_DAYS of delivery;
 *  - per item, no more units than were ordered minus units already in non-rejected requests.
 */
export const RETURN_WINDOW_DAYS = 7;
export const RETURN_REASON = "wrong_product" as const;
export const RETURN_REASON_LABEL = "Received the wrong product";

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  rejected: "Rejected",
  received: "Item received",
  resolved: "Resolved",
};

export const RETURN_STATUS_TONE: Record<ReturnStatus, "neutral" | "good" | "warn" | "bad" | "brand"> = {
  requested: "warn",
  approved: "brand",
  rejected: "bad",
  received: "brand",
  resolved: "good",
};

/** Allowed admin transitions (same-status saves are always allowed for notes/resolution). */
export const RETURN_TRANSITIONS: Record<ReturnStatus, ReturnStatus[]> = {
  requested: ["approved", "rejected"],
  approved: ["received", "resolved", "rejected"],
  received: ["resolved"],
  rejected: [],
  resolved: [],
};

export const RETURN_RESOLUTIONS = [
  { value: "replacement", label: "Replacement sent" },
  { value: "refund", label: "Refund" },
  { value: "store_credit", label: "Store credit / coupon" },
] as const;

/** When the order was marked delivered (latest "delivered" history event). */
export function deliveredAt(order: Pick<Order, "status" | "statusHistory" | "updatedAt">): Date | null {
  if (order.status !== "delivered") return null;
  const ev = [...(order.statusHistory ?? [])].reverse().find((e) => e.status === "delivered");
  return ev ? new Date(ev.at) : new Date(order.updatedAt);
}

export function returnDeadline(order: Pick<Order, "status" | "statusHistory" | "updatedAt">) {
  const at = deliveredAt(order);
  return at ? new Date(at.getTime() + RETURN_WINDOW_DAYS * 86_400_000) : null;
}

export type ReturnableItem = Order["items"][number] & { remaining: number };

/**
 * Which lines of `order` can still be reported as wrong. `existing` = this order's return
 * requests; `eligibleProductIds` = products currently flagged returnsEligible.
 */
export function returnableItems(order: Order, existing: Pick<ReturnRequest, "status" | "items">[], eligibleProductIds: Set<number>, now = new Date()) {
  const deadline = returnDeadline(order);
  if (!deadline) return { open: false as const, reason: "Returns open once the order is delivered.", items: [] as ReturnableItem[], deadline: null };
  if (now > deadline) return { open: false as const, reason: `The ${RETURN_WINDOW_DAYS}-day window to report a wrong item has closed.`, items: [] as ReturnableItem[], deadline };

  const claimed = new Map<number, number>();
  for (const r of existing) {
    if (r.status === "rejected") continue;
    for (const i of r.items) claimed.set(i.variantId, (claimed.get(i.variantId) ?? 0) + i.quantity);
  }
  const items = order.items
    .filter((i) => eligibleProductIds.has(i.productId))
    .map((i) => ({ ...i, remaining: i.quantity - (claimed.get(i.variantId) ?? 0) }))
    .filter((i) => i.remaining > 0);
  return items.length
    ? { open: true as const, reason: "", items, deadline }
    : { open: false as const, reason: "None of the items in this order can be returned.", items, deadline };
}

export function generateReturnNumber() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `RET-${s}`;
}
