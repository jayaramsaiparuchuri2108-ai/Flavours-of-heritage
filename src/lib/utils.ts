import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export function formatINR(value: number) {
  return inr.format(Math.round(value));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** YYYY-MM-DD in India Standard Time (used for once-a-day spin limits). */
export function istDateKey(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

export function formatDate(d: Date | string, withTime = false) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(d));
}

export function generateOrderNumber() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `FOH-${s}`;
}

export type CouponLike = {
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  expiresAt: Date | string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

/** Returns the discount in rupees, or an error message explaining why the coupon can't be used. */
export function evaluateCoupon(coupon: CouponLike, subtotal: number): { discount: number } | { error: string } {
  if (!coupon.isActive) return { error: "This coupon is no longer active." };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) return { error: "This coupon has expired." };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return { error: "This coupon has reached its usage limit." };
  if (subtotal < coupon.minOrder) return { error: `Add items worth ${formatINR(coupon.minOrder - subtotal)} more to use ${coupon.code}.` };
  let discount = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  return { discount: Math.max(0, Math.min(discount, subtotal)) };
}

export const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"] as const;
export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  confirmed: "bg-sky-100 text-sky-900",
  packed: "bg-violet-100 text-violet-900",
  shipped: "bg-orange-100 text-orange-900",
  delivered: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-stone-200 text-stone-700",
};

export function deliveryEstimate(pincode: string): { ok: boolean; message: string } {
  if (!/^[1-9][0-9]{5}$/.test(pincode)) return { ok: false, message: "Enter a valid 6-digit Indian pincode." };
  const prefix = Number(pincode.slice(0, 2));
  const add = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(d);
  };
  if (prefix >= 50 && prefix <= 53) return { ok: true, message: `Delivers by ${add(3)} · Andhra Pradesh & Telangana express` };
  if ([56, 57, 58, 59, 60, 61, 62, 63, 64].includes(prefix)) return { ok: true, message: `Delivers by ${add(4)} · South India` };
  if (prefix >= 79) return { ok: true, message: `Delivers by ${add(8)} · North-East (may take longer)` };
  return { ok: true, message: `Delivers by ${add(6)} · Pan-India shipping` };
}

export const INDIAN_STATES = [
  "Andhra Pradesh", "Telangana", "Karnataka", "Tamil Nadu", "Kerala", "Maharashtra", "Goa", "Gujarat", "Rajasthan",
  "Delhi", "Haryana", "Punjab", "Uttar Pradesh", "Uttarakhand", "Himachal Pradesh", "Jammu & Kashmir", "Ladakh",
  "Madhya Pradesh", "Chhattisgarh", "Odisha", "West Bengal", "Bihar", "Jharkhand", "Assam", "Sikkim",
  "Arunachal Pradesh", "Nagaland", "Manipur", "Mizoram", "Tripura", "Meghalaya", "Puducherry", "Chandigarh",
  "Andaman & Nicobar Islands", "Dadra & Nagar Haveli and Daman & Diu", "Lakshadweep",
];

/** Variants at or below this many units are flagged as low stock across admin. */
export const LOW_STOCK_THRESHOLD = 10;
