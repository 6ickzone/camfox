interface StreamSkeletonGridProps {
  count?: number;
}

export default function StreamSkeletonGrid({ count = 15 }: StreamSkeletonGridProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading live streams"
      className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-zinc-800/70 bg-zinc-900/60"
        >
          <div className="aspect-video w-full animate-pulse bg-zinc-800/80" />
          <div className="space-y-2 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-4 w-28 animate-pulse rounded bg-zinc-800" />
              <div className="h-3 w-12 animate-pulse rounded bg-zinc-800/80" />
            </div>
            <div className="h-3 w-36 animate-pulse rounded bg-zinc-800/60" />
          </div>
        </div>
      ))}
    </div>
  );
}
