import { LoadingAnnouncement, Skeleton } from "@/components/ui/skeleton";

export default function ProductLoading() {
  return (
    <>
      <LoadingAnnouncement label="Loading product" />
      <div className="container-x py-6">
        <Skeleton className="h-3 w-64" />
      </div>
      <section className="container-x grid gap-10 pb-16 lg:grid-cols-2 lg:gap-16">
        <div>
          <Skeleton className="aspect-square rounded-[1.6rem]" />
          <div className="mt-3 flex gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-20 w-20" />
            ))}
          </div>
        </div>
        <div>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-14 w-4/5" />
          <Skeleton className="mt-3 h-5 w-40" />
          <Skeleton className="mt-6 h-16 w-full" />
          <div className="mt-8 flex gap-2">
            <Skeleton className="h-11 w-24 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
          <Skeleton className="mt-6 h-10 w-32" />
          <Skeleton className="mt-6 h-14 w-full rounded-full" />
          <Skeleton className="mt-8 h-40 w-full" />
        </div>
      </section>
    </>
  );
}
