import { z } from "zod";
import { adminRoute } from "@/lib/admin-api";
import { csvResponse, toCsv } from "@/lib/csv";
import { getItemBreakdown, getOrdersInRange, getSummary, parseFilters, type ReportFilters } from "@/lib/reports";
import { STATUS_LABEL } from "@/lib/utils";

export const dynamic = "force-dynamic";

const istDateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(",", "");

function describe(f: ReportFilters) {
  return [f.status !== "all" ? `status=${f.status}` : "", f.payment !== "all" ? `payment=${f.payment}` : ""].filter(Boolean).join(" ") || "none";
}

/** GET /api/admin/reports/export?type=orders|items|summary&range=…&from=…&to=…&status=…&payment=… */
export const GET = adminRoute(async (req: Request) => {
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const type = z.enum(["orders", "items", "summary"]).catch("orders").parse(sp.type);
  const f = parseFilters(sp);
  const stamp = f.from === f.to ? f.from : `${f.from}_to_${f.to}`;

  if (type === "orders") {
    const list = await getOrdersInRange(f);
    const rows = list.map((o) => [
      o.orderNumber,
      istDateTime(o.createdAt),
      STATUS_LABEL[o.status] ?? o.status,
      o.paymentMethod === "cod" ? "COD" : "Online",
      o.paymentStatus,
      o.customerName,
      o.email,
      o.phone,
      o.city,
      o.state,
      o.pincode,
      o.items.map((i) => `${i.name} ${i.label} x${i.quantity}`).join("; "),
      o.items.reduce((s, i) => s + i.quantity, 0),
      o.subtotal,
      o.discount,
      o.couponCode ?? "",
      o.shippingFee,
      o.codFee,
      o.total,
      o.trackingNumber,
      o.courier,
    ]);
    const csv = toCsv(
      ["Order number", "Date (IST)", "Status", "Payment method", "Payment status", "Customer", "Email", "Phone", "City", "State", "Pincode", "Items", "Units", "Subtotal (INR)", "Discount (INR)", "Coupon", "Shipping (INR)", "COD fee (INR)", "Total (INR)", "Tracking number", "Courier"],
      rows,
    );
    return csvResponse(`foh-orders_${stamp}.csv`, csv);
  }

  if (type === "items") {
    const items = await getItemBreakdown(f);
    const csv = toCsv(
      ["SKU", "Product", "Pack", "Units sold", "Orders", "Line revenue (INR)", "Avg unit price (INR)"],
      items.map((i) => [i.sku, i.name, i.label, i.quantity, i.orders, i.revenue, i.quantity ? Math.round(i.revenue / i.quantity) : 0]),
    );
    return csvResponse(`foh-items_${stamp}.csv`, csv);
  }

  const s = await getSummary(f);
  const csv = toCsv(
    ["Metric", "Value"],
    [
      ["Period", f.label],
      ["From (IST)", f.from],
      ["To (IST)", f.to],
      ["Filters", describe(f)],
      ["Orders (all statuses)", s.orders],
      ["Active orders (excl. cancelled)", s.activeOrders],
      ["Cancelled orders", s.cancelledOrders],
      ["Cancelled order value (INR)", s.cancelledValue],
      ["Units sold", s.itemsSold],
      ["Gross merchandise value (INR)", s.gross],
      ["Discounts (INR)", s.discounts],
      ["Shipping fees (INR)", s.shipping],
      ["COD fees (INR)", s.codFees],
      ["Net revenue (INR) = gross - discounts + shipping + COD fees", s.net],
      ["Collected / paid (INR)", s.collected],
      ["Pending collection (INR)", s.pendingCollection],
      ["Average order value (INR)", s.aov],
      ["COD orders", s.codOrders],
      ["COD revenue (INR)", s.codNet],
      ["Online orders", s.onlineOrders],
      ["Online revenue (INR)", s.onlineNet],
      ["Generated at (IST)", istDateTime(new Date())],
    ],
  );
  return csvResponse(`foh-revenue-summary_${stamp}.csv`, csv);
});
