"use client";

import { AlertTriangle, CheckCircle2, Loader2, PackageX } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn, formatDate } from "@/lib/utils";

type Item = { variantId: number; name: string; label: string; image: string; remaining: number };

/** Customer form for the only supported return reason: received the wrong product. */
export function ReportWrongItem({ orderNumber, deadline, items }: { orderNumber: string; deadline: string; items: Item[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const chosen = Object.entries(qty).filter(([, n]) => n > 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!chosen.length) return setError("Choose the item(s) that were wrong.");
    setBusy(true);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          reason: "wrong_product",
          items: chosen.map(([variantId, quantity]) => ({ variantId: Number(variantId), quantity })),
          description,
          photoUrls: photo.trim() ? [photo.trim()] : [],
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { returnNumber?: string; error?: string };
      if (!res.ok || !data.returnNumber) throw new Error(data.error ?? "Couldn't send your report.");
      setDone(data.returnNumber);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your report.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-xl bg-leaf/10 px-3 py-2.5 text-sm text-leaf">
        <CheckCircle2 className="h-4 w-4" /> Thanks — request {done} is logged. We&apos;ll email you within 1–2 working days.
      </p>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon hover:underline">
        <PackageX className="h-4 w-4" /> Received the wrong product?
        <span className="font-normal text-ink-muted">Report by {formatDate(deadline)}</span>
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-sand/50 p-4 ring-1 ring-line">
      <div>
        <p className="font-semibold text-ink">Report a wrong product</p>
        <p className="mt-0.5 text-xs text-ink-muted">We only accept returns when you received a different product from the one you ordered. Keep the item and packaging until we reply.</p>
      </div>

      <fieldset className="space-y-2">
        <legend className="label">Which item was wrong?</legend>
        {items.map((i) => {
          const n = qty[i.variantId] ?? 0;
          return (
            <label key={i.variantId} className={cn("flex items-center gap-3 rounded-xl bg-ivory p-2.5 ring-1 ring-line", n > 0 && "ring-maroon")}>
              <input type="checkbox" checked={n > 0} onChange={(e) => setQty((q) => ({ ...q, [i.variantId]: e.target.checked ? 1 : 0 }))} className="accent-maroon" />
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">{i.image && <Image src={i.image} alt="" fill sizes="40px" className="object-cover" />}</span>
              <span className="flex-1 text-sm">
                {i.name}
                <span className="block text-xs text-ink-muted">{i.label}</span>
              </span>
              {n > 0 && i.remaining > 1 && (
                <select value={n} onChange={(e) => setQty((q) => ({ ...q, [i.variantId]: Number(e.target.value) }))} className="input !w-auto !py-1 text-xs" aria-label={`How many ${i.name} were wrong`}>
                  {Array.from({ length: i.remaining }, (_, k) => (
                    <option key={k + 1} value={k + 1}>
                      {k + 1} jar{k ? "s" : ""}
                    </option>
                  ))}
                </select>
              )}
            </label>
          );
        })}
      </fieldset>

      <div>
        <label htmlFor={`rw-desc-${orderNumber}`} className="label">
          What did you receive instead?
        </label>
        <textarea id={`rw-desc-${orderNumber}`} required minLength={10} maxLength={1000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="input" placeholder="e.g. Ordered Gongura 500g but received Tomato pickle 500g." />
      </div>
      <div>
        <label htmlFor={`rw-photo-${orderNumber}`} className="label">
          Photo link (optional)
        </label>
        <input id={`rw-photo-${orderNumber}`} type="url" pattern="https://.*" value={photo} onChange={(e) => setPhoto(e.target.value)} className="input" placeholder="https://… (Google Photos / Drive link)" />
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-maroon/10 px-3 py-2 text-sm text-maroon">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="btn-primary !py-2.5">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send report
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-outline !py-2.5">
          Cancel
        </button>
      </div>
    </form>
  );
}
