import { Skeleton } from "@/components/ui/skeleton";
import { Logo } from "@/components/brand/Logo";

/** Full-screen loading state shown while sign-in is restored. */
export function AppLoadingScreen() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background" role="status" aria-label="Loading">
      <div className="animate-pulse"><Logo /></div>
    </div>
  );
}

/** Generic page-shaped placeholder: title, optional stats row, list rows. */
export function PageSkeleton({ stats = 0, rows = 5 }: { stats?: number | undefined; rows?: number | undefined }) {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <Skeleton className="h-8 w-40 rounded-md" />
      {stats > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: stats }).map((_, i) => <Skeleton key={i} className="h-[76px] rounded-xl" />)}
        </div>
      )}
      <div className="rounded-xl border divide-y divide-border overflow-hidden">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Rows-only placeholder for lists inside a card or tab. */
export function ListSkeleton({ rows = 4 }: { rows?: number | undefined }) {
  return (
    <div className="space-y-2" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
    </div>
  );
}
