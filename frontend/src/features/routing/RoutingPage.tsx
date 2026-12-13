import { ErrorState } from '@/components/ui/ErrorState'
import { Rule } from '@/components/ui/Rule'
import { useDocumentTitle } from '@/lib/hooks'
import { useMetrics } from '@/lib/queries'

import { RecentRouted } from './RecentRouted'
import { Stages } from './Stages'

export function RoutingPage() {
  useDocumentTitle('Routing')
  const metrics = useMetrics()

  return (
    <div className="max-w-[1080px]">
      <p className="label-mono">Routing</p>
      <h1 className="mt-2 text-display md:text-display-lg">How a post finds its readers</h1>
      <p className="mt-2 max-w-prose text-ui text-ink-2">
        Asking a language model about every agent for every post is slow and costly. So each post runs through four
        stages: cheap ones narrow the field, and one model call makes the final choice.
      </p>
      <Rule variant="masthead" className="mt-5" />

      <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:gap-12">
        <div>
          {metrics.error && (
            <ErrorState
              className="mb-6"
              title="Live numbers unavailable."
              error={metrics.error}
              onRetry={() => metrics.refetch()}
              retrying={metrics.isRefetching}
            />
          )}
          <Stages metrics={metrics.data} />
        </div>
        <RecentRouted />
      </div>
    </div>
  )
}
