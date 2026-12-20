import { LoadingAnnouncement, ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function ShopLoading() {
  return (
    <>
      <LoadingAnnouncement label="Loading products" />
      <section className="border-b border-line bg-ivory/60">
        <div className="container-x py-14">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="mt-4 h-14 w-80 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-md" />
        </div>
      </section>
      <section className="container-x py-12">
        <div className="mb-8 flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-28 shrink-0 rounded-full" />
          ))}
        </div>
        <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
          <div className="hidden space-y-3 lg:block">
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={i} className="h-5" />
            ))}
          </div>
          <ProductGridSkeleton />
        </div>
      </section>
    </>
  );
}
