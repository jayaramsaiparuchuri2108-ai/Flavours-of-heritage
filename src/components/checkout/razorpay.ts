"use client";

/** Minimal typings for Razorpay Checkout (https://checkout.razorpay.com/v1/checkout.js). */
export type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
export type RazorpayFailure = { error: { code?: string; description?: string; reason?: string } };

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  image?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  retry?: { enabled: boolean };
  modal?: { ondismiss?: () => void; confirm_close?: boolean; escape?: boolean };
  handler: (res: RazorpaySuccess) => void;
};

type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: (res: RazorpayFailure) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<boolean> | null = null;

/** Load checkout.js once; resolves false (and allows a later retry) if it can't be fetched. */
export function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  loading ??= new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    const script = existing ?? Object.assign(document.createElement("script"), { src: SRC, async: true });
    script.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
    script.addEventListener(
      "error",
      () => {
        script.remove();
        loading = null;
        resolve(false);
      },
      { once: true },
    );
    if (!existing) document.body.appendChild(script);
  });
  return loading;
}

export type { RazorpayOptions };
