export function Skeleton({ className = "" }) {
  return <div className={`skeleton-shimmer rounded-md ${className}`} aria-hidden="true" />;
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border p-5">
      <Skeleton className="h-3.5 w-28" />
      <Skeleton className="mt-4 h-10 w-16" />
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="divide-y divide-border rounded-2xl border border-border">
      {Array.from({ length: rows }).map((_, i) => (
        <RowSkeleton key={i} />
      ))}
    </div>
  );
}

export function DashboardHomeSkeleton() {
  return (
    <div className="mt-7 animate-fade-in">
      <div className="grid gap-5 md:grid-cols-3">
        <StatCardSkeleton />
        <div className="rounded-2xl border border-border p-5 md:col-span-2">
          <Skeleton className="h-3.5 w-20" />
          <div className="mt-4 flex flex-wrap gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-24 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-8">
        <Skeleton className="h-3.5 w-32" />
        <div className="mt-3">
          <ListSkeleton rows={3} />
        </div>
      </div>
    </div>
  );
}
