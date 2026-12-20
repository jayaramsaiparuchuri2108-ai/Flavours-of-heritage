import { Check, X } from "lucide-react";
import { cn, formatDate, STATUS_LABEL } from "@/lib/utils";

const FLOW = ["pending", "confirmed", "packed", "shipped", "delivered"] as const;

export function StatusTimeline({ status, history }: { status: string; history: { status: string; at: string; note?: string }[] }) {
  if (status === "cancelled") {
    const ev = [...history].reverse().find((h) => h.status === "cancelled");
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-stone-100 p-4 text-sm text-stone-700">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-300">
          <X className="h-4 w-4" />
        </span>
        <span>
          This order was cancelled{ev ? ` on ${formatDate(ev.at, true)}` : ""}.{ev?.note ? ` ${ev.note}.` : ""}
        </span>
      </div>
    );
  }
  const current = FLOW.indexOf(status as (typeof FLOW)[number]);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {FLOW.map((s, i) => {
        const done = i <= current;
        const at = history.find((h) => h.status === s)?.at;
        return (
          <li key={s} className="relative flex flex-col items-center text-center" aria-current={i === current ? "step" : undefined}>
            {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2", i <= current ? "bg-maroon" : "bg-line")} />}
            <span className={cn("relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ring-4 ring-ivory", done ? "bg-maroon text-cream" : "bg-sand text-ink-muted", i === current && "shadow-[0_0_0_6px_rgba(122,28,36,0.15)]")}>
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={cn("mt-2 text-[11px] font-semibold sm:text-xs", done ? "text-ink" : "text-ink-muted")}>{STATUS_LABEL[s]}</span>
            {at && <span className="hidden text-[10px] text-ink-muted sm:block">{formatDate(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
