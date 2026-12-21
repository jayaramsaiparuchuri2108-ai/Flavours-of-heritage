import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { SpinWheel } from "@/components/spin/spin-wheel";

export const metadata: Metadata = pageMetadata({
  title: "Spin & Win Discount Coupons",
  path: "/earn-with-fun",
  description:
    "Spin the Heritage Wheel once a day to win real discount coupons on homemade Andhra pickles, karam podis and sweets from Flavours of Heritage. Sign in to play.",
});

export default function EarnWithFunPage() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="grain absolute inset-0 opacity-60" />
      <div className="container-x relative py-16 sm:py-24">
        <SpinWheel />
        <div className="mt-20 grid gap-4 sm:grid-cols-3">
          {[
            { t: "1. Sign in", d: "Create a free account with your email — it takes 20 seconds." },
            { t: "2. Spin daily", d: "One spin per day. Every segment is a real, working coupon." },
            { t: "3. Save at checkout", d: "Apply your code in the bag. Check each coupon's minimum order." },
          ].map((s) => (
            <div key={s.t} className="card p-6">
              <p className="font-display text-2xl text-maroon">{s.t}</p>
              <p className="mt-2 text-sm text-ink-soft">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
