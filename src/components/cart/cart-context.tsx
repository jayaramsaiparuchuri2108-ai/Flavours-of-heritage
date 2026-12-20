"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { evaluateCoupon, type CouponLike } from "@/lib/utils";

export type CartItem = {
  productId: number;
  variantId: number;
  slug: string;
  name: string;
  image: string;
  label: string;
  price: number;
  quantity: number;
};

export type PublicSettings = {
  freeShippingThreshold: number;
  shippingFee: number;
  codEnabled: boolean;
  codFee: number;
  whatsappNumber: string;
  supportPhone: string;
  supportEmail: string;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon: CouponLike | null;
  couponError: string | null;
  isOpen: boolean;
  hydrated: boolean;
  settings: PublicSettings;
  open: () => void;
  close: () => void;
  add: (item: Omit<CartItem, "quantity">, quantity?: number, opts?: { silent?: boolean }) => void;
  addMany: (items: Omit<CartItem, "quantity">[] | { item: Omit<CartItem, "quantity">; quantity: number }[]) => void;
  setQuantity: (variantId: number, quantity: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "foh-cart-v1";

export function CartProvider({ children, settings }: { children: React.ReactNode; settings: PublicSettings }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<CouponLike | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const firstLoad = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: CartItem[]; coupon?: CouponLike | null };
        if (Array.isArray(parsed.items)) setItems(parsed.items.filter((i) => i && i.variantId && i.quantity > 0));
        if (parsed.coupon) setCoupon(parsed.coupon);
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, coupon }));
    } catch {
      /* storage full / private mode */
    }
  }, [items, coupon]);

  const add = useCallback<CartContextValue["add"]>((item, quantity = 1, opts) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === item.variantId);
      if (existing) {
        return prev.map((i) => (i.variantId === item.variantId ? { ...i, quantity: Math.min(i.quantity + quantity, 20) } : i));
      }
      return [...prev, { ...item, quantity }];
    });
    if (!opts?.silent) setOpen(true);
  }, []);

  const addMany = useCallback<CartContextValue["addMany"]>((list) => {
    setItems((prev) => {
      const next = [...prev];
      for (const entry of list) {
        const { item, quantity } = "item" in entry ? entry : { item: entry, quantity: 1 };
        const idx = next.findIndex((i) => i.variantId === item.variantId);
        if (idx >= 0) next[idx] = { ...next[idx], quantity: Math.min(next[idx].quantity + quantity, 20) };
        else next.push({ ...item, quantity });
      }
      return next;
    });
    setOpen(true);
  }, []);

  const setQuantity = useCallback((variantId: number, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(quantity, 20) } : i)),
    );
  }, []);

  const remove = useCallback((variantId: number) => setItems((prev) => prev.filter((i) => i.variantId !== variantId)), []);
  const clear = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  const couponResult = coupon ? evaluateCoupon(coupon, subtotal) : null;
  const discount = couponResult && "discount" in couponResult ? couponResult.discount : 0;
  const couponError = couponResult && "error" in couponResult ? couponResult.error : null;
  const shipping = subtotal === 0 || subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const total = Math.max(0, subtotal - discount + shipping);

  const applyCoupon = useCallback(
    async (code: string) => {
      const trimmed = code.trim().toUpperCase();
      if (!trimmed) return { ok: false, message: "Enter a coupon code." };
      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: trimmed, subtotal }),
        });
        const data = (await res.json()) as { coupon?: CouponLike; discount?: number; error?: string };
        if (!res.ok || !data.coupon) return { ok: false, message: data.error ?? "Invalid coupon." };
        setCoupon(data.coupon);
        return { ok: true, message: `${data.coupon.code} applied — you save ₹${data.discount ?? 0}.` };
      } catch {
        return { ok: false, message: "Couldn't check the coupon. Try again." };
      }
    },
    [subtotal],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotal,
      discount,
      shipping,
      total,
      coupon,
      couponError,
      isOpen,
      hydrated,
      settings,
      open: () => setOpen(true),
      close: () => setOpen(false),
      add,
      addMany,
      setQuantity,
      remove,
      clear,
      applyCoupon,
      removeCoupon: () => setCoupon(null),
    }),
    [items, count, subtotal, discount, shipping, total, coupon, couponError, isOpen, hydrated, settings, add, addMany, setQuantity, remove, clear, applyCoupon],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
