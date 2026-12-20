import { cn } from "@/lib/utils";

/** Static shimmer block. Pure CSS (no JS), so it paints instantly while a route streams in. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-sand/80", className)} />;
}

export function ProductGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[1.4rem] border border-line bg-ivory">
          <Skeleton className="aspect-square rounded-none" />
          <div className="space-y-2.5 p-4 sm:p-5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-24" />
            <div className="flex gap-1.5 pt-2">
              <Skeleton className="h-7 w-14 rounded-full" />
              <Skeleton className="h-7 w-14 rounded-full" />
              <Skeleton className="h-7 w-14 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-11 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Announces the pending route to screen readers without stealing focus. */
export function LoadingAnnouncement({ label = "Loading" }: { label?: string }) {
  return (
    <p role="status" className="sr-only">
      {label}…
    </p>
  );
}
