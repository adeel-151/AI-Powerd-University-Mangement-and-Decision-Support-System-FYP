export function Skeleton({ className = '', ...props }) {
  return (
    <div
      className={`skeleton-shimmer shrink-0 ${className}`}
      {...props}
    />
  );
}

export function TableSkeleton({ rows = 6, cols = 5, className = '' }) {
  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-border bg-card ${className}`}>
      {/* Table Header Shimmer */}
      <div className="flex items-center gap-4 px-6 py-4 border-b border-border bg-muted/30">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton
            key={`th-${i}`}
            className={`h-4 ${i === 0 ? 'w-36' : i === cols - 1 ? 'w-20 ml-auto' : 'w-24'}`}
          />
        ))}
      </div>

      {/* Table Rows Shimmer */}
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={`tr-${r}`} className="flex items-center gap-4 px-6 py-4 animate-in fade-in duration-150">
            {Array.from({ length: cols }).map((_, c) => (
              <div
                key={`td-${r}-${c}`}
                className={`flex items-center gap-2.5 ${
                  c === 0 ? 'w-36' : c === cols - 1 ? 'w-20 ml-auto justify-end' : 'w-24'
                }`}
              >
                {c === 0 && <Skeleton className="w-8 h-8 rounded-full shrink-0" />}
                <Skeleton
                  className={`h-4 ${
                    c === 0 ? 'w-24' : c === 1 ? 'w-20' : c === cols - 1 ? 'w-16 rounded-lg h-7' : 'w-16'
                  }`}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MetricCardSkeleton({ className = '' }) {
  return (
    <div className={`bento-card p-5 space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="w-8 h-8 rounded-lg" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}

export function ChartSkeleton({ height = 280, title = true, className = '' }) {
  return (
    <div className={`bento-card p-6 space-y-4 ${className}`}>
      {title && (
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
      )}
      <div
        className="w-full rounded-xl bg-muted/20 p-4 flex items-end gap-3 justify-between"
        style={{ height: `${height}px` }}
      >
        {Array.from({ length: 8 }).map((_, i) => {
          const heights = ['40%', '70%', '55%', '90%', '65%', '80%', '45%', '75%'];
          return (
            <div key={`bar-${i}`} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <Skeleton
                className="w-full max-w-[40px] rounded-t-md"
                style={{ height: heights[i % heights.length] }}
              />
              <Skeleton className="h-2.5 w-8" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 4, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={`item-${i}`} className="p-4 rounded-xl border border-border bg-card flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
