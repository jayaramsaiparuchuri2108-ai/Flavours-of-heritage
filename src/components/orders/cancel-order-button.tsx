"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CancelOrderButton({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderNumber}/cancel`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Couldn't cancel this order.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't cancel this order.");
      setBusy(false);
      setConfirming(false);
    }
  }

  if (!confirming) {
    return (
      <div>
        <button type="button" onClick={() => setConfirming(true)} className="text-sm font-semibold text-maroon underline underline-offset-4 hover:text-maroon-deep">
          Cancel order
        </button>
        {error && <p className="mt-1 text-xs text-maroon">{error}</p>}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-maroon/5 p-2 text-sm">
      <span className="px-1">Cancel {orderNumber}?</span>
      <button type="button" onClick={cancel} disabled={busy} className="btn !px-4 !py-1.5 bg-maroon text-cream">
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Yes, cancel
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="btn !px-4 !py-1.5 text-ink-soft">
        Keep it
      </button>
    </div>
  );
}
