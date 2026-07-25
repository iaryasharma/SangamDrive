type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-border/80 ${className}`}
      aria-hidden
    />
  );
}

export function FileRowSkeleton() {
  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-5 w-2/3 max-w-xs" />
        <Skeleton className="h-3.5 w-40" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="h-10 w-20" />
      </div>
    </li>
  );
}

export function FileListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <ul
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      aria-busy="true"
      aria-label="Loading files"
    >
      {Array.from({ length: Math.max(rows, 6) }, (_, i) => (
        <li
          key={i}
          className="overflow-hidden rounded-xl border border-border bg-surface-card"
        >
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="space-y-2 p-2.5">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function StorageSummarySkeleton() {
  return (
    <div
      className="rounded-xl border border-border bg-surface-card p-5"
      aria-busy="true"
      aria-label="Loading storage"
    >
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-8 w-48" />
      <Skeleton className="mt-4 h-3 w-full rounded-full" />
      <div className="mt-3 flex gap-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}

export function VolumeGridSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2"
      aria-busy="true"
      aria-label="Loading drives"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border bg-surface-card p-5"
        >
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 h-2.5 w-full rounded-full" />
          <Skeleton className="mt-3 h-3.5 w-32" />
        </div>
      ))}
    </div>
  );
}

export function AccountCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-surface-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-24" />
        </div>
        <Skeleton className="h-10 w-24" />
      </div>
      <Skeleton className="mt-4 h-2.5 w-full rounded-full" />
      <Skeleton className="mt-2 h-3.5 w-36" />
    </div>
  );
}

export function PageHeaderSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-4 w-full max-w-md" />
    </div>
  );
}
