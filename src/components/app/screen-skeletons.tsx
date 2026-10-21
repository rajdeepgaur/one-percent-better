// Shared by each route's loading.tsx (instant navigation shell) and by the
// screens' own isLoading state (when the server prefetch didn't seed the cache).

function SkeletonScreen({ blocks, gap = "gap-5" }: { blocks: string[]; gap?: string }) {
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className={`mx-auto flex w-full max-w-md flex-col ${gap}`}>
        {blocks.map((className, index) => (
          <div
            key={index}
            className={`animate-pulse rounded-2xl border border-line ${className}`}
          />
        ))}
      </div>
    </main>
  );
}

export function TodaySkeleton() {
  return <SkeletonScreen blocks={["h-28 bg-card", "h-72 bg-surface", "h-44 bg-card"]} />;
}

export function JourneySkeleton() {
  return (
    <SkeletonScreen blocks={["h-24 bg-card", "h-36 bg-card", "h-44 bg-card", "h-48 bg-card"]} />
  );
}

export function ProfileSkeleton() {
  return <SkeletonScreen blocks={["h-24 bg-card", "h-36 bg-surface", "h-28 bg-card"]} />;
}

export function FocusAreaDetailSkeleton() {
  return (
    <SkeletonScreen gap="gap-4" blocks={["h-28 bg-card", "h-20 bg-surface", "h-64 bg-card"]} />
  );
}
