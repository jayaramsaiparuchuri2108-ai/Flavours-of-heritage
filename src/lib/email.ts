import "server-only";
import { Resend } from "resend";
import type { Order } from "@/db/schema";
import { formatDate, formatINR, STATUS_LABEL } from "./utils";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://flavoursofheritage.com";
const FROM = process.env.EMAIL_FROM || "Flavours of Heritage <orders@flavoursofheritage.com>";

let client: Resend | null = null;
function resend() {
  if (!process.env.RESEND_API_KEY) return null;
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

export async function sendEmail(opts: { to: string | string[]; subject: string; html: string; replyTo?: string }) {
  const r = resend();
  if (!r) {
    console.warn(`[email] RESEND_API_KEY missing — skipped "${opts.subject}"`);
    return { skipped: true as const };
  }
  try {
    const { data, error } = await r.emails.send({ from: FROM, to: opts.to, subject: opts.subject, html: opts.html, replyTo: opts.replyTo });
    if (error) {
      console.error("[email] Resend error", error);
      return { error: error.message };
    }
    return { id: data?.id };
  } catch (e) {
    console.error("[email] send failed", e);
    return { error: e instanceof Error ? e.message : "send failed" };
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#FAF6F2;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#241612">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6F2;padding:32px 12px">
  <tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #EADFD3">
    <tr><td style="background:#7A1C24;padding:28px 32px;text-align:center">
      <div style="font-family:Georgia,serif;font-size:26px;letter-spacing:.5px;color:#FAF6F2">Flavours of Heritage</div>
      <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#E9C88E;margin-top:6px">Pickles · Podis · Sweets · Kharas</div>
    </td></tr>
    <tr><td style="padding:32px">
      <h1 style="font-family:Georgia,serif;font-weight:500;font-size:26px;margin:0 0 12px;color:#241612">${title}</h1>
      ${body}
    </td></tr>
    <tr><td style="background:#F4ECE3;padding:20px 32px;font-size:12px;color:#6B5A51;text-align:center">
      Made with love in Andhra Pradesh · <a href="${SITE}" style="color:#7A1C24">flavoursofheritage.com</a><br/>
      Questions? Just reply to this email.
    </td></tr>
  </table></td></tr></table></body></html>`;
}

function itemsTable(order: Order) {
  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #F0E6DB">${esc(i.name)}<br/><span style="color:#8A7468;font-size:12px">${esc(i.label)} × ${i.quantity}</span></td>
        <td style="padding:10px 0;border-bottom:1px solid #F0E6DB;text-align:right">${formatINR(i.price * i.quantity)}</td></tr>`,
    )
    .join("");
  const line = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;${bold ? "font-weight:700;font-size:16px" : "color:#6B5A51"}">${label}</td><td style="padding:4px 0;text-align:right;${bold ? "font-weight:700;font-size:16px;color:#7A1C24" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">${rows}</table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
    ${line("Subtotal", formatINR(order.subtotal))}
    ${order.discount ? line(`Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}`, "−" + formatINR(order.discount)) : ""}
    ${line("Shipping", order.shippingFee ? formatINR(order.shippingFee) : "Free")}
    ${order.codFee ? line("COD fee", formatINR(order.codFee)) : ""}
    ${line("Total", formatINR(order.total), true)}
  </table>`;
}

function address(order: Order) {
  return `<p style="font-size:14px;line-height:1.6;color:#4A3A33;background:#FAF6F2;border-radius:12px;padding:14px 16px;margin:20px 0">
    <strong>${esc(order.customerName)}</strong> · ${esc(order.phone)}<br/>
    ${esc(order.addressLine1)}${order.addressLine2 ? ", " + esc(order.addressLine2) : ""}${order.landmark ? ", near " + esc(order.landmark) : ""}<br/>
    ${esc(order.city)}, ${esc(order.state)} – ${esc(order.pincode)}</p>`;
}

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#7A1C24;color:#FAF6F2;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;font-size:14px">${label}</a>`;

export function orderConfirmationEmail(order: Order) {
  const pay =
    order.paymentMethod === "cod"
      ? "Cash on Delivery — please keep the exact amount ready."
      : order.paymentStatus === "paid"
        ? `Paid online${order.razorpayPaymentId ? ` (payment ID ${esc(order.razorpayPaymentId)})` : ""}. Thank you!`
        : "Online payment pending.";
  return {
    subject: `Order ${order.orderNumber} confirmed — Flavours of Heritage`,
    html: layout(
      `Thank you, ${esc(order.customerName.split(" ")[0])}!`,
      `<p style="font-size:15px;line-height:1.6;color:#4A3A33;margin:0">We've received your order <strong>${order.orderNumber}</strong> placed on ${formatDate(order.createdAt, true)}. Our kitchen is getting your jars ready.</p>
      ${itemsTable(order)}
      ${address(order)}
      <p style="font-size:13px;color:#6B5A51">Payment: ${pay}</p>
      <p style="margin-top:24px">${button(`${SITE}/track-order?order=${order.orderNumber}`, "Track your order")}</p>`,
    ),
  };
}

export function orderStatusEmail(order: Order, note?: string) {
  const label = STATUS_LABEL[order.status] ?? order.status;
  const tracking =
    order.trackingNumber
      ? `<p style="font-size:14px;color:#4A3A33">Tracking number: <strong>${esc(order.trackingNumber)}</strong>${order.courier ? ` via ${esc(order.courier)}` : ""}</p>`
      : "";
  return {
    subject: `Order ${order.orderNumber} is now ${label}`,
    html: layout(
      `Your order is ${label.toLowerCase()}`,
      `<p style="font-size:15px;line-height:1.6;color:#4A3A33;margin:0">Order <strong>${order.orderNumber}</strong> has been updated to <strong>${label}</strong>.</p>
      ${note ? `<p style="font-size:14px;color:#4A3A33;background:#FAF6F2;border-radius:12px;padding:12px 16px">${esc(note)}</p>` : ""}
      ${tracking}
      ${itemsTable(order)}
      <p style="margin-top:24px">${button(`${SITE}/track-order?order=${order.orderNumber}`, "View order status")}</p>`,
    ),
  };
}

export function adminNewOrderEmail(order: Order) {
  return {
    subject: `New order ${order.orderNumber} · ${formatINR(order.total)} · ${order.paymentMethod.toUpperCase()}`,
    html: layout(
      "New order received",
      `<p style="font-size:14px;color:#4A3A33">${esc(order.customerName)} · ${esc(order.email)} · ${esc(order.phone)}</p>
      ${itemsTable(order)}${address(order)}
      <p>${button(`${SITE}/admin/orders?q=${order.orderNumber}`, "Open in admin")}</p>`,
    ),
  };
}

type ReturnMail = { returnNumber: string; orderNumber: string; customerName: string; email: string; description: string; items: { name: string; label: string; quantity: number }[] };

function returnItemsList(r: ReturnMail) {
  return `<ul style="font-size:14px;color:#4A3A33;padding-left:18px;margin:12px 0">${r.items.map((i) => `<li>${esc(i.name)} · ${esc(i.label)} × ${i.quantity}</li>`).join("")}</ul>`;
}

export function returnRequestedCustomerEmail(r: ReturnMail) {
  return {
    subject: `We've received your report for order ${r.orderNumber} (${r.returnNumber})`,
    html: layout(
      "Sorry about the mix-up",
      `<p style="font-size:15px;line-height:1.6;color:#4A3A33;margin:0">Hi ${esc(r.customerName.split(" ")[0])}, we've logged request <strong>${r.returnNumber}</strong> for order <strong>${r.orderNumber}</strong> — you told us you received the wrong product:</p>
      ${returnItemsList(r)}
      <p style="font-size:14px;color:#4A3A33">Our team will review it within 1–2 working days and reply with next steps (usually a free replacement). Please keep the item and its packaging until then.</p>
      <p style="margin-top:24px">${button(`${SITE}/orders`, "View my orders")}</p>`,
    ),
  };
}

export function returnRequestedAdminEmail(r: ReturnMail) {
  return {
    subject: `Wrong-item report ${r.returnNumber} · order ${r.orderNumber}`,
    html: layout(
      "New wrong-item report",
      `<p style="font-size:14px;color:#4A3A33">${esc(r.customerName)} · ${esc(r.email)} · order <strong>${r.orderNumber}</strong></p>
      ${returnItemsList(r)}
      <p style="font-size:14px;white-space:pre-wrap;background:#FAF6F2;border-radius:12px;padding:12px 16px;color:#241612">${esc(r.description)}</p>
      <p>${button(`${SITE}/admin/returns?q=${r.returnNumber}`, "Review in admin")}</p>`,
    ),
  };
}

export function returnStatusEmail(r: ReturnMail & { statusLabel: string; resolutionLabel?: string; note?: string }) {
  return {
    subject: `Update on ${r.returnNumber} (order ${r.orderNumber}): ${r.statusLabel}`,
    html: layout(
      `Your request is ${r.statusLabel.toLowerCase()}`,
      `<p style="font-size:15px;line-height:1.6;color:#4A3A33;margin:0">Request <strong>${r.returnNumber}</strong> for order <strong>${r.orderNumber}</strong> is now <strong>${esc(r.statusLabel)}</strong>${r.resolutionLabel ? ` · ${esc(r.resolutionLabel)}` : ""}.</p>
      ${returnItemsList(r)}
      ${r.note ? `<p style="font-size:14px;color:#4A3A33;background:#FAF6F2;border-radius:12px;padding:12px 16px">${esc(r.note)}</p>` : ""}
      <p style="margin-top:24px">${button(`${SITE}/orders`, "View my orders")}</p>`,
    ),
  };
}

export function contactEmail(data: { name: string; email: string; phone?: string; message: string }) {
  return {
    subject: `Website enquiry from ${data.name}`,
    html: layout(
      "New contact message",
      `<p style="font-size:14px;color:#4A3A33"><strong>${esc(data.name)}</strong> · ${esc(data.email)}${data.phone ? " · " + esc(data.phone) : ""}</p>
      <p style="font-size:15px;line-height:1.6;white-space:pre-wrap;color:#241612">${esc(data.message)}</p>`,
    ),
  };
}
