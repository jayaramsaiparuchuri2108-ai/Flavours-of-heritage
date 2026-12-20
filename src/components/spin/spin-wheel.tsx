"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { Check, Copy, Gift, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/cart-context";

type Segment = { id: number; label: string; code: string };
type Status = { segments: Segment[]; signedIn: boolean; spunToday: boolean; todayCode: string | null };

const COLORS = ["#7A1C24", "#C88A2B", "#4A0E14", "#E86F24", "#6E161E", "#E9C88E", "#241612", "#B8662A"];
const TEXT = ["#FAF6F2", "#241612", "#FAF6F2", "#241612", "#FAF6F2", "#241612", "#FAF6F2", "#FAF6F2"];

export function SpinWheel() {
  const reduce = useReducedMotion();
  const rotation = useMotionValue(0);
  const { applyCoupon } = useCart();
  const [status, setStatus] = useState<Status | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<{ code: string; label: string; description: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/spin")
      .then(async (r) => {
        const d = (await r.json()) as Status & { error?: string };
        if (!r.ok) throw new Error(d.error ?? "Couldn't load the wheel.");
        setStatus(d);
      })
      .catch((e: Error) => setLoadError(e.message));
  }, []);

  const segments = status?.segments ?? [];
  const n = segments.length;
  const seg = 360 / Math.max(n, 1);

  async function spin() {
    if (spinning || n === 0) return;
    setSpinning(true);
    setError(null);
    try {
      const res = await fetch("/api/spin", { method: "POST" });
      const data = (await res.json()) as { code?: string; label?: string; description?: string; segmentIndex?: number; error?: string };
      if (!res.ok || !data.code) throw new Error(data.error ?? "Couldn't spin right now.");
      const idx = data.segmentIndex ?? 0;
      const jitter = (Math.random() - 0.5) * seg * 0.6;
      const current = rotation.get();
      const base = current - (current % 360);
      const target = base + 360 * (reduce ? 1 : 6) + (360 - (idx * seg + seg / 2)) + jitter;
      await animate(rotation, target, { duration: reduce ? 0.6 : 5.2, ease: [0.12, 0.8, 0.18, 1] });
      setWon({ code: data.code, label: data.label ?? data.code, description: data.description ?? "" });
      setStatus((s) => (s ? { ...s, spunToday: true, todayCode: data.code! } : s));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't spin right now.");
    } finally {
      setSpinning(false);
    }
  }

  const code = won?.code ?? status?.todayCode ?? null;

  return (
    <div className="grid items-center gap-12 lg:grid-cols-2">
      <div className="relative mx-auto aspect-square w-full max-w-[460px]">
        <div aria-hidden className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(232,111,36,0.35),transparent_65%)]" />
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1" aria-hidden>
          <svg width="40" height="48" viewBox="0 0 40 48">
            <path d="M20 46 L4 10 A18 18 0 1 1 36 10 Z" fill="#241612" />
            <circle cx="20" cy="16" r="6" fill="#C88A2B" />
          </svg>
        </div>
        <div className="absolute inset-0 rounded-full bg-ink p-3 shadow-[0_40px_80px_-30px_rgba(36,22,18,0.8)]">
          {n === 0 ? (
            <div className="flex h-full items-center justify-center rounded-full bg-maroon text-center text-cream">
              {loadError || status ? <p className="max-w-[60%] font-display text-2xl">{loadError ?? "The wheel is resting — check back soon!"}</p> : <Loader2 className="h-8 w-8 animate-spin" />}
            </div>
          ) : (
            <motion.svg viewBox="-100 -100 200 200" className="h-full w-full" style={{ rotate: rotation, willChange: "transform" }} role="img" aria-label={`Prize wheel with ${n} rewards: ${segments.map((s) => s.label).join(", ")}`}>
              {segments.map((s, i) => {
                const a0 = ((i * seg - 90) * Math.PI) / 180;
                const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
                const large = seg > 180 ? 1 : 0;
                const d = `M0 0 L${96 * Math.cos(a0)} ${96 * Math.sin(a0)} A96 96 0 ${large} 1 ${96 * Math.cos(a1)} ${96 * Math.sin(a1)} Z`;
                const mid = i * seg + seg / 2;
                return (
                  <g key={s.id}>
                    <path d={d} fill={COLORS[i % COLORS.length]} stroke="#FAF6F2" strokeWidth="0.8" />
                    <g transform={`rotate(${mid}) translate(0 -62)`}>
                      <text textAnchor="middle" fill={TEXT[i % TEXT.length]} fontSize={n > 6 ? 9 : 11} fontWeight={700} style={{ fontFamily: "var(--font-jakarta)" }}>
                        {s.label}
                      </text>
                    </g>
                  </g>
                );
              })}
              <circle r="16" fill="#FAF6F2" stroke="#C88A2B" strokeWidth="3" />
              <text textAnchor="middle" dy="4" fontSize="9" fontWeight={700} fill="#7A1C24">
                FOH
              </text>
            </motion.svg>
          )}
        </div>
      </div>

      <div>
        <p className="eyebrow">Earn with fun</p>
        <h2 className="mt-3 font-display text-5xl font-medium leading-[1.02]">Spin the Heritage Wheel once a day</h2>
        <p className="mt-4 max-w-md text-ink-soft">Every spin wins a real coupon you can use at checkout. One spin per account per day — resets at midnight IST.</p>

        <div className="mt-8" aria-live="polite">
          {code ? (
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="rounded-3xl border-2 border-dashed border-gold bg-gold/10 p-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
                <Gift className="h-4 w-4 text-maroon" /> {won ? `You won ${won.label}!` : "Today's reward"}
              </p>
              {won?.description && <p className="mt-1 text-sm text-ink-muted">{won.description}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="rounded-xl bg-ivory px-5 py-3 font-mono text-2xl font-bold tracking-[0.2em] text-maroon ring-1 ring-line">{code}</span>
                <button
                  type="button"
                  className="btn-outline !py-3"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(code);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    } catch {
                      /* ignore */
                    }
                  }}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  className="btn-primary !py-3"
                  onClick={async () => {
                    const r = await applyCoupon(code);
                    setApplied(r.message);
                  }}
                >
                  Apply to bag
                </button>
              </div>
              {applied && <p className="mt-3 text-sm text-ink-soft">{applied}</p>}
              <p className="mt-4 text-xs text-ink-muted">Come back tomorrow for another spin.</p>
            </motion.div>
          ) : status && !status.signedIn ? (
            <Link href="/sign-in?redirect_url=/earn-with-fun" className="btn-primary !px-8 !py-4 text-base">
              <Sparkles className="h-5 w-5" /> Sign in to spin
            </Link>
          ) : (
            <button type="button" onClick={spin} disabled={spinning || n === 0 || !status} className="btn-primary !px-10 !py-4 text-base">
              {spinning ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
              {spinning ? "Spinning…" : "Spin the wheel"}
            </button>
          )}
          {error && (
            <p role="alert" className="mt-4 text-sm text-maroon">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
