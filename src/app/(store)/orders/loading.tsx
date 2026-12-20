import { LoadingAnnouncement, Skeleton } from "@/components/ui/skeleton";

export default function OrdersLoading() {
  return (
    <div className="container-x py-12 sm:py-16">
      <LoadingAnnouncement label="Loading your orders" />
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-12 w-56" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-10 space-y-6">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="card overflow-hidden">
            <Skeleton className="h-14 rounded-none" />
            <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.2fr]">
              <div className="space-y-3">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
              <Skeleton className="h-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
