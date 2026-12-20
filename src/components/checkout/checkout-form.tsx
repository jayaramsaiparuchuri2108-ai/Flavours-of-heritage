"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Banknote, CheckCircle2, CreditCard, Loader2, Lock, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/cart-context";
import { CouponInput, FreeShippingProgress, QtyStepper } from "@/components/cart/cart-drawer";
import { cn, formatINR, INDIAN_STATES } from "@/lib/utils";

type Prefill = { name: string; email: string };

export function CheckoutForm({ prefill }: { prefill: Prefill }) {
  const { items, subtotal, discount, shipping, coupon, couponError, settings, hydrated, setQuantity, clear } = useCart();
  const [payment, setPayment] = useState<"cod" | "online">(settings.codEnabled ? "cod" : "online");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ orderNumber: string; total: number } | null>(null);
  const [form, setForm] = useState({
    name: prefill.name,
    email: prefill.email,
    phone: "",
    addressLine1: "",
    addressLine2: "",
    landmark: "",
    city: "",
    state: "Andhra Pradesh",
    pincode: "",
    notes: "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const codFee = payment === "cod" ? settings.codFee : 0;
  const total = Math.max(0, subtotal - discount + shipping + codFee);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          couponCode: coupon && !couponError ? coupon.code : null,
          paymentMethod: payment,
          customer: { ...form, phone: form.phone.replace(/\s/g, "") },
        }),
      });
      const data = (await res.json()) as { orderNumber?: string; total?: number; error?: string };
      if (!res.ok || !data.orderNumber) throw new Error(data.error ?? "Couldn't place your order.");
      setPlaced({ orderNumber: data.orderNumber, total: data.total ?? total });
      clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't place your order.");
    } finally {
      setBusy(false);
    }
  }

  if (placed) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card mx-auto max-w-xl p-8 text-center sm:p-12">
        <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.1 }} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-leaf/10">
          <CheckCircle2 className="h-11 w-11 text-leaf" />
        </motion.div>
        <h2 className="mt-6 font-display text-4xl">Thank you! Your order is placed.</h2>
        <p className="mt-3 text-ink-soft">
          Order <strong className="text-maroon">{placed.orderNumber}</strong> · {formatINR(placed.total)}
        </p>
        <p className="mt-2 text-sm text-ink-muted">
          {payment === "cod"
            ? "Please keep the amount ready at delivery. A confirmation email is on its way."
            : "Our team will share a secure payment link on WhatsApp/email shortly. Your order is reserved."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/track-order?order=${placed.orderNumber}&contact=${encodeURIComponent(form.email)}`} className="btn-primary">
            Track order
          </Link>
          <Link href="/shop" className="btn-outline">
            Continue shopping
          </Link>
        </div>
      </motion.div>
    );
  }

  if (hydrated && items.length === 0) {
    return (
      <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center">
        <ShoppingBag className="h-10 w-10 text-maroon" />
        <h2 className="font-display text-3xl">Your bag is empty</h2>
        <p className="text-sm text-ink-muted">Add a few jars and come back to check out.</p>
        <Link href="/shop" className="btn-primary">
          Shop now
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12" noValidate={false}>
      <div className="space-y-8">
        <Fieldset title="Contact" step={1}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" id="name">
              <input id="name" required autoComplete="name" value={form.name} onChange={set("name")} className="input" />
            </Field>
            <Field label="Email" id="email">
              <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} className="input" />
            </Field>
            <Field label="Mobile number" id="phone" className="sm:col-span-2">
              <div className="flex">
                <span className="inline-flex items-center rounded-l-xl border border-r-0 border-line bg-sand px-4 text-sm font-semibold text-ink-soft">+91</span>
                <input id="phone" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} placeholder="98765 43210" className="input !rounded-l-none" title="10-digit mobile number starting with 6–9" />
              </div>
            </Field>
          </div>
        </Fieldset>

        <Fieldset title="Shipping address" step={2}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="House no., street, area" id="a1" className="sm:col-span-2">
              <input id="a1" required autoComplete="address-line1" value={form.addressLine1} onChange={set("addressLine1")} className="input" />
            </Field>
            <Field label="Apartment / floor (optional)" id="a2">
              <input id="a2" autoComplete="address-line2" value={form.addressLine2} onChange={set("addressLine2")} className="input" />
            </Field>
            <Field label="Landmark (optional)" id="lm">
              <input id="lm" value={form.landmark} onChange={set("landmark")} className="input" />
            </Field>
            <Field label="City" id="city">
              <input id="city" required autoComplete="address-level2" value={form.city} onChange={set("city")} className="input" />
            </Field>
            <Field label="Pincode" id="pin">
              <input id="pin" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={form.pincode} onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }))} className="input" />
            </Field>
            <Field label="State" id="state" className="sm:col-span-2">
              <select id="state" required autoComplete="address-level1" value={form.state} onChange={set("state")} className="input">
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Order notes (optional)" id="notes" className="sm:col-span-2">
              <textarea id="notes" rows={2} value={form.notes} onChange={set("notes")} className="input" placeholder="Gift message, delivery instructions…" />
            </Field>
          </div>
        </Fieldset>

        <Fieldset title="Payment" step={3}>
          <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-2">
            {settings.codEnabled && (
              <PayOption active={payment === "cod"} onClick={() => setPayment("cod")} Icon={Banknote} title="Cash on Delivery" text={settings.codFee ? `+${formatINR(settings.codFee)} COD fee` : "Pay when your jars arrive"} />
            )}
            <PayOption active={payment === "online"} onClick={() => setPayment("online")} Icon={CreditCard} title="Pay online (UPI / Card)" text="We'll send a secure payment link" />
          </div>
          {payment === "online" && (
            <p className="mt-3 rounded-xl bg-gold/10 p-3 text-xs text-ink-soft">
              Online payments are being set up. Place your order now and our team will share a secure UPI/card payment link on WhatsApp &amp; email — your order ships once paid.
            </p>
          )}
        </Fieldset>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card overflow-hidden">
          <div className="border-b border-line p-5">
            <h2 className="font-display text-2xl">Order summary</h2>
          </div>
          <ul className="max-h-80 space-y-3 overflow-y-auto p-5">
            {items.map((i) => (
              <li key={i.variantId} className="flex items-center gap-3">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{i.name}</span>
                  <span className="text-xs text-ink-muted">{i.label}</span>
                  <span className="mt-1 block">
                    <QtyStepper value={i.quantity} onChange={(q) => setQuantity(i.variantId, q)} label={i.name} />
                  </span>
                </span>
                <span className="text-sm font-semibold">{formatINR(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-4 border-t border-line p-5">
            <FreeShippingProgress compact />
            <CouponInput />
            <dl className="space-y-1.5 text-sm">
              <Row label="Subtotal" value={formatINR(subtotal)} />
              {discount > 0 && <Row label={`Discount (${coupon?.code})`} value={`−${formatINR(discount)}`} className="text-leaf" />}
              <Row label="Shipping" value={shipping ? formatINR(shipping) : "Free"} />
              {codFee > 0 && <Row label="COD fee" value={formatINR(codFee)} />}
              <div className="flex justify-between border-t border-line pt-3 text-lg font-bold">
                <dt>Total</dt>
                <dd className="text-maroon">{formatINR(total)}</dd>
              </div>
            </dl>
            <AnimatePresence>
              {error && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} role="alert" className="rounded-xl bg-maroon/10 p-3 text-sm text-maroon">
                  {error}
                </motion.p>
              )}
            </AnimatePresence>
            <button type="submit" disabled={busy || !hydrated || items.length === 0} className="btn-primary w-full !py-4 text-base">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-4 w-4" />}
              {busy ? "Placing order…" : `Place order · ${formatINR(total)}`}
            </button>
            <p className="text-center text-[11px] text-ink-muted">
              By placing this order you agree to our{" "}
              <Link href="/terms-and-conditions" className="underline">
                terms
              </Link>{" "}
              &amp;{" "}
              <Link href="/cancellation-refund-policy" className="underline">
                refund policy
              </Link>
              .
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Fieldset({ title, step, children }: { title: string; step: number; children: React.ReactNode }) {
  return (
    <fieldset className="card p-5 sm:p-7">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-maroon font-display text-lg text-cream">{step}</span>
        <h2 className="font-display text-2xl">{title}</h2>
      </div>
      {children}
    </fieldset>
  );
}

function Field({ label, id, children, className }: { label: string; id: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("flex justify-between text-ink-soft", className)}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function PayOption({ active, onClick, Icon, title, text }: { active: boolean; onClick: () => void; Icon: React.ComponentType<{ className?: string }>; title: string; text: string }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick} className={cn("relative flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition", active ? "border-maroon bg-maroon/5" : "border-line bg-ivory hover:border-ink/20")}>
      <Icon className={cn("mt-0.5 h-5 w-5", active ? "text-maroon" : "text-ink-muted")} />
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="text-xs text-ink-muted">{text}</span>
      </span>
      {active && <motion.span layoutId="pay-check" className="absolute right-3 top-3 h-3 w-3 rounded-full bg-maroon" />}
    </button>
  );
}
