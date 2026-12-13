import { Loading, Skeleton } from '@/components/ui/Skeleton'

/** Shown while a lazy page's code loads: a masthead-shaped skeleton, never a spinner. */
export function PageFallback() {
  return (
    <Loading label="Loading page" className="max-w-[760px]">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-3 h-9 w-56" />
      <Skeleton className="mt-6 h-0.5 w-full" />
      <div className="mt-8 space-y-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </Loading>
  )
}
