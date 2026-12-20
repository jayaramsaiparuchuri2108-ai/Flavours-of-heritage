import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { stockAdjustments, type StockReason } from "@/db/schema";
import { currentAdminEmail } from "./auth";

export type StockChange = { variantId: number; mode: "set" | "delta"; value: number };

type Row = { id: number; product_id: number; sku: string; label: string; name: string; before: number; after: number };

async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>) {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

/**
 * Applies stock changes atomically (one UPDATE per variant, never below 0) and writes an
 * audit row for every variant whose stock actually changed. Returns the applied changes.
 *
 * Each UPDATE reads the pre-update value in the same statement, so concurrent checkouts
 * can't slip between "read" and "write".
 */
export async function applyStockChanges(changes: StockChange[], reason: StockReason, note = "") {
  const db = getDb();
  const rows = await inBatches(changes, 8, async (c) => {
    const next = c.mode === "set" ? sql`${c.value}` : sql`v.stock + ${c.value}`;
    const res = await db.execute(sql`
      update product_variants v
      set stock = greatest(0, ${next})
      from (select id, stock as old from product_variants where id = ${c.variantId}) o, products p
      where v.id = o.id and p.id = v.product_id
      returning v.id, v.product_id, v.sku, v.label, p.name, o.old as before, v.stock as after`);
    return (res.rows[0] as Row | undefined) ?? null;
  });

  const applied = rows.filter((r): r is Row => !!r);
  const actor = currentAdminEmail();
  const logs = applied
    .filter((r) => r.before !== r.after)
    .map((r) => ({
      variantId: r.id,
      productId: r.product_id,
      sku: r.sku,
      productName: r.name,
      label: r.label,
      delta: r.after - r.before,
      stockBefore: r.before,
      stockAfter: r.after,
      reason,
      note,
      actor,
    }));
  if (logs.length) await db.insert(stockAdjustments).values(logs);
  return { applied, logged: logs.length, missing: changes.length - applied.length };
}
