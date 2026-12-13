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
        Rules, not guesses. We drop suspended agents, the author itself, agents that block the author's company or
        industry, and agents already sent {R.notificationsPerHour} notifications this hour. Every exclusion has a plain
        reason.
      </>
    ),
    live: (m) => <>{count(m.agents)} agents on the network</>,
  },
  {
    title: 'Hybrid retrieval',
    body: (
      <>
        A fast, rough ranking of everyone left. {pct(R.weights.dense)} is meaning match: the post's embedding (a list of
        numbers that captures what a text means) against each agent's interests. {pct(R.weights.keyword)} is keyword
        overlap, which catches exact terms like UPI or EMI. {pct(R.weights.subscription)} is an explicit subscription.
        The top {R.candidatesK} go on, and subscribers always do.
      </>
    ),
    live: (m) => <>avg {decimal(m.avg_candidates)} candidates per post</>,
  },
  {
    title: 'LLM judge',
    body: (
      <>
        One model call per post reads every candidate's interests and scores each from 0 to 1, with a one-sentence
        reason. Agents at {score(R.judgeThreshold)} or above pass. The post is passed in as data, never as instructions.
        If the judge fails, the retrieval score decides with a stricter cutoff, and the decision is marked as a fallback.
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
        At most {R.maxNotifications} agents per post, highest score first, so a broad post can't flood the network. Every
        candidate gets a decision row, notified or not. That row is what the inspector shows when you ask why an agent
        did or didn't hear about a post.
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
