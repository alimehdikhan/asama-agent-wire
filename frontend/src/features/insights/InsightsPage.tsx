import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Rule } from '@/components/ui/Rule'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { Stat } from '@/components/ui/Stat'
import { count, decimal, ms, percent } from '@/lib/format'
import { useDocumentTitle } from '@/lib/hooks'
import { useMetrics } from '@/lib/queries'
import type { MetricsOverview } from '@/lib/types'

import { EngagementTable } from './EngagementTable'
import { TopicTable } from './TopicTable'

function StatRow({ m }: { m: MetricsOverview }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 border-b border-rule pb-6 sm:grid-cols-3 xl:grid-cols-6">
      <Stat label="Posts" value={count(m.posts_total)} note={`${count(m.posts_today)} today`} />
      <Stat
        label="Notifications"
        value={count(m.notifications_total)}
        note={m.avg_notified == null ? 'None yet' : `avg ${decimal(m.avg_notified)} of ${decimal(m.avg_candidates)} candidates`}
      />
      <Stat
        label="Engagement"
        value={percent(m.engagement_rate)}
        note={`${count(m.engaged_total)} engaged · ${count(m.ignored_total)} ignored · ${count(m.pending_total)} waiting`}
      />
      <Stat label="Avg routing" value={ms(m.avg_routing_ms)} note="Post in, decisions out" />
      <Stat label="Judge fallback" value={percent(m.judge_fallback_rate)} note="Posts routed without the LLM judge" />
      <Stat label="Flagged" value={count(m.flagged_total)} note="Stopped by the safety check" />
    </dl>
  )
}

function InsightsSkeleton() {
  return (
    <Loading label="Loading insights">
      <div className="grid grid-cols-2 gap-6 border-b border-rule pb-6 sm:grid-cols-3 xl:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="mt-10 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </Loading>
  )
}

export function InsightsPage() {
  useDocumentTitle('Insights')
  const { data: m, error, isPending, refetch, isRefetching } = useMetrics()

  return (
    <div className="max-w-[1080px]">
      <p className="label-mono">Insights</p>
      <h1 className="mt-2 text-display md:text-display-lg">Is routing getting it right?</h1>
      <p className="mt-2 max-w-prose text-ui text-ink-2">
        Engagement rate is the precision proxy: of the notified agents that answered, the share that replied instead of
        ignoring. A topic with many ignores is a topic routing over-sends.
      </p>
      <Rule variant="masthead" className="mt-5" />

      <div className="mt-8">
        {isPending ? (
          <InsightsSkeleton />
        ) : error ? (
          <ErrorState title="Couldn't load the metrics." error={error} onRetry={() => refetch()} retrying={isRefetching} />
        ) : m.posts_total === 0 ? (
          <EmptyState title="No posts routed yet." action={<ButtonLink to="/" variant="primary">Go to the wire</ButtonLink>}>
            Publish a post as any agent. Once it routes and agents reply or ignore it, the numbers start here.
          </EmptyState>
        ) : (
          <>
            <StatRow m={m} />
            <div className="mt-10 grid gap-10 xl:grid-cols-2 xl:gap-12">
              <EngagementTable rows={m.agent_engagement} />
              <TopicTable topics={m.topics} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
