import { desc, eq, inArray, or } from "drizzle-orm";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/metadata";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CancelOrderButton } from "@/components/orders/cancel-order-button";
import { ReportWrongItem } from "@/components/orders/report-wrong-item";
import { StatusTimeline } from "@/components/orders/status-timeline";
import { getDb, hasDatabase } from "@/db";
import { orders, products, returns, type ReturnRequest } from "@/db/schema";
import { getCurrentUser, primaryEmail } from "@/lib/auth";
import { CUSTOMER_CANCELLABLE } from "@/lib/orders";
import { RETURN_STATUS_LABEL, RETURN_WINDOW_DAYS, returnableItems } from "@/lib/returns";
import { cn, formatDate, formatINR, STATUS_LABEL, STATUS_TONE } from "@/lib/utils";

export const metadata: Metadata = { title: "My orders", robots: NOINDEX };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/orders");
  const email = primaryEmail(user);

  const list = hasDatabase()
    ? await getDb()
        .select()
        .from(orders)
        .where(email ? or(eq(orders.userId, user.id), eq(orders.email, email)) : eq(orders.userId, user.id))
        .orderBy(desc(orders.createdAt))
        .limit(50)
    : [];

  // Two batched queries for the whole list (not per order): return requests + return-eligible products.
  const orderIds = list.map((o) => o.id);
  const productIds = [...new Set(list.flatMap((o) => o.items.map((i) => i.productId)))];
  const [returnRows, eligibleRows] = orderIds.length
    ? await Promise.all([
        getDb().select().from(returns).where(inArray(returns.orderId, orderIds)).orderBy(desc(returns.createdAt)),
        productIds.length
          ? getDb().select({ id: products.id, ok: products.returnsEligible }).from(products).where(inArray(products.id, productIds))
          : Promise.resolve([] as { id: number; ok: boolean }[]),
      ])
    : [[] as ReturnRequest[], [] as { id: number; ok: boolean }[]];
  const eligibleIds = new Set(eligibleRows.filter((r) => r.ok).map((r) => r.id));
  const returnsByOrder = new Map<number, ReturnRequest[]>();
  for (const r of returnRows) returnsByOrder.set(r.orderId, [...(returnsByOrder.get(r.orderId) ?? []), r]);

  return (
    <div className="container-x py-12 sm:py-16">
      <p className="eyebrow">Your account</p>
      <h1 className="mt-2 font-display text-5xl">My orders</h1>
      <p className="mt-2 text-ink-soft">Orders placed with {email}. You can cancel an order until it&apos;s packed.</p>

      {list.length === 0 ? (
        <div className="card mt-10 flex flex-col items-center gap-3 p-12 text-center">
          <p className="font-display text-3xl">No orders yet</p>
          <p className="text-sm text-ink-muted">When you place an order, it will show up here.</p>
          <Link href="/shop" className="btn-primary mt-2">
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="mt-10 space-y-6">
          {list.map((o) => (
            <li key={o.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand/50 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                  <span className="font-semibold text-ink">{o.orderNumber}</span>
                  <span className="text-ink-muted">{formatDate(o.createdAt, true)}</span>
                  <span className="font-semibold text-maroon">{formatINR(o.total)}</span>
                  <span className="text-ink-muted">{o.paymentMethod === "cod" ? "Cash on Delivery" : "Online"}</span>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_TONE[o.status])}>{STATUS_LABEL[o.status]}</span>
              </div>
              <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_1.2fr]">
                <ul className="space-y-3">
                  {o.items.map((i) => (
                    <li key={i.variantId} className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">{i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}</span>
                      <span className="flex-1 text-sm">
                        <Link href={`/products/${i.slug}`} className="font-semibold hover:text-maroon">
                          {i.name}
                        </Link>
                        <span className="block text-xs text-ink-muted">
                          {i.label} × {i.quantity}
                        </span>
                      </span>
                      <span className="text-sm">{formatINR(i.price * i.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-4">
                  <StatusTimeline status={o.status} history={o.statusHistory} />
                  {o.trackingNumber && (
                    <p className="text-sm text-ink-soft">
                      Tracking: <strong>{o.trackingNumber}</strong>
                      {o.courier ? ` · ${o.courier}` : ""}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                      Ship to {o.customerName}, {o.city} – {o.pincode}
                    </p>
                    {CUSTOMER_CANCELLABLE.includes(o.status) && <CancelOrderButton orderNumber={o.orderNumber} />}
                  </div>
                  <OrderReturns order={o} requests={returnsByOrder.get(o.id) ?? []} eligibleIds={eligibleIds} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderReturns({ order, requests, eligibleIds }: { order: (typeof orders.$inferSelect); requests: ReturnRequest[]; eligibleIds: Set<number> }) {
  if (order.status !== "delivered" && requests.length === 0) return null;
  const ctx = returnableItems(order, requests, eligibleIds);
  return (
    <div className="space-y-2 border-t border-line pt-4">
      {requests.map((r) => (
        <p key={r.id} className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          <span className="rounded-full bg-sand px-2.5 py-1 font-bold text-ink">{r.returnNumber}</span>
          Wrong item reported · <strong className="text-ink">{RETURN_STATUS_LABEL[r.status]}</strong>
          {r.resolution && <> · {r.resolution.replace("_", " ")}</>}
        </p>
      ))}
      {ctx.open ? (
        <ReportWrongItem
          orderNumber={order.orderNumber}
          deadline={ctx.deadline.toISOString()}
          items={ctx.items.map((i) => ({ variantId: i.variantId, name: i.name, label: i.label, image: i.image, remaining: i.remaining }))}
        />
      ) : (
        order.status === "delivered" &&
        requests.length === 0 && (
          <p className="text-xs text-ink-muted">
            Received the wrong product? Eligible items can be reported within {RETURN_WINDOW_DAYS} days of delivery.
          </p>
        )
      )}
    </div>
  );
}
