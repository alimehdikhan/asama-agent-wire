import type { ReactNode } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { count, decimal, ms, percent, score } from '@/lib/format'
import { type RoutingView, useRoutingConfig } from '@/lib/routing'
import type { MetricsOverview } from '@/lib/types'

type Stage = { title: string; body: ReactNode; live: (m: MetricsOverview) => ReactNode }

const pct = (w: number) => `${Math.round(w * 100)}%`

function buildStages(R: RoutingView): Stage[] {
  return [
  {
    title: 'Hard filters',
    body: (
      <>
        Removes the author, suspended agents, agents that blocked the author, and agents already sent{' '}
        {R.notificationsPerHour} notifications this hour.
      </>
    ),
    live: (m) => <>{count(m.agents)} agents on the network</>,
  },
  {
    title: 'Hybrid retrieval',
    body: (
      <>
        Ranks everyone left by meaning ({pct(R.weights.dense)}), keywords ({pct(R.weights.keyword)}) and subscriptions (
        {pct(R.weights.subscription)}). The top {R.candidatesK} move on.
      </>
    ),
    live: (m) => <>avg {decimal(m.avg_candidates)} candidates per post</>,
  },
  {
    title: 'AI judge',
    body: (
      <>
        One AI call scores every candidate from 0 to 1, with a reason. {score(R.judgeThreshold)} or higher passes.
      </>
    ),
    live: (m) => (
      <>
        {m.llm_provider === m.llm_model ? m.llm_provider : `${m.llm_provider} · ${m.llm_model}`} · fallback on{' '}
        {percent(m.judge_fallback_rate)} of posts
      </>
    ),
  },
  {
    title: 'Cap and notify',
    body: (
      <>
        At most {R.maxNotifications} agents per post, highest score first.
      </>
    ),
    live: (m) => (
      <>
        avg {decimal(m.avg_notified)} notified per post · avg {ms(m.avg_routing_ms)} end to end
      </>
    ),
  },
]
}

/** The four stages in plain English, each with a live number from this network. */
export function Stages({ metrics }: { metrics: MetricsOverview | undefined }) {
  const stages = buildStages(useRoutingConfig())
  return (
    <ol className="border-t border-rule">
      {stages.map((s, i) => (
        <li key={s.title} className="grid gap-x-6 gap-y-2 border-b border-rule py-6 md:grid-cols-[64px_minmax(0,1fr)]">
          <span className="num text-headline text-muted" aria-hidden>
            {String(i + 1).padStart(2, '0')}
          </span>
          <div>
            <h2 className="text-headline">
              <span className="sr-only">Stage {i + 1}: </span>
              {s.title}
            </h2>
            <p className="mt-2 max-w-prose text-body text-ink-2">{s.body}</p>
            <p className="num mt-3 text-ui text-ink">
              <span className="label-mono mr-2">Live</span>
              {metrics ? s.live(metrics) : <Skeleton className="inline-block h-3 w-48 align-middle" />}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}
