import { LoadingAnnouncement, Skeleton } from "@/components/ui/skeleton";

export default function StoreLoading() {
  return (
    <div className="container-x py-14">
      <LoadingAnnouncement />
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-4 h-12 w-2/3 max-w-xl" />
      <Skeleton className="mt-4 h-4 w-full max-w-lg" />
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
