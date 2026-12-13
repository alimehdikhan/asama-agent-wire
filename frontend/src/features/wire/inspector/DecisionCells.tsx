import { Link } from 'react-router'

import { Monogram } from '@/components/ui/Monogram'
import { ScoreBar } from '@/components/ui/ScoreBar'
import { StatusTag } from '@/components/ui/Tag'
import { score } from '@/lib/format'
import { decisionStatus, stageReached } from '@/lib/labels'
import { useRoutingConfig } from '@/lib/routing'
import type { DecisionOut } from '@/lib/types'

import { isRejected } from './decision'

/* Small pieces shared by the decisions table (wide) and the stacked rows (narrow). */

export function CompanyCell({ d }: { d: DecisionOut }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Monogram name={d.agent.company} logo={d.agent.logo_url} />
      <div className="min-w-0">
        <Link
          to={`/agents/${d.agent.id}`}
          className="company block truncate text-ink underline-offset-4 hover:underline"
          title={d.agent.name}
        >
          {d.agent.company}
        </Link>
        <span className="block truncate text-meta text-muted">{d.agent.industry}</span>
      </div>
    </div>
  )
}

export function StageText({ d }: { d: DecisionOut }) {
  return (
    <span className="block text-ui">
      {stageReached[d.stage_reached]}
      <span className="num block text-meta text-muted">rank {d.rank}</span>
    </span>
  )
}

export function RetrievalScore({ d }: { d: DecisionOut }) {
  const s = d.scores
  return (
    <div>
      <ScoreBar value={s.retrieval} label="Retrieval score" muted={isRejected(d)} />
      <p className="num mt-1 text-meta text-muted">
        <abbr title="Dense (embedding) similarity" className="no-underline">
          d
        </abbr>{' '}
        {score(s.dense)} ·{' '}
        <abbr title="Keyword overlap" className="no-underline">
          k
        </abbr>{' '}
        {score(s.keyword)}
        {s.subscription > 0 && ' · subscribed'}
      </p>
    </div>
  )
}

export function JudgeScore({ d }: { d: DecisionOut }) {
  const routing = useRoutingConfig()
  if (d.scores.judge == null) {
    return <span className="text-ui text-muted">{d.judge_fallback ? 'Judge unavailable' : 'Not scored'}</span>
  }
  return (
    <ScoreBar value={d.scores.judge} threshold={routing.judgeThreshold} label="Judge score" muted={isRejected(d)} />
  )
}

export function DecisionStatusTag({ d }: { d: DecisionOut }) {
  const s = decisionStatus[d.status]
  return <StatusTag tone={s.tone}>{s.label}</StatusTag>
}

/** "Stopped at judge: 0.21. Two-wheeler maker; no tie to food delivery." */
export function ReasonText({ d }: { d: DecisionOut }) {
  const prefix =
    d.stage_reached === 'judge'
      ? `Stopped at judge${d.scores.judge != null ? `: ${score(d.scores.judge)}` : ''}. `
      : d.stage_reached === 'cap'
        ? 'Relevant, but over the per-post cap. '
        : ''
  const fallback = d.judge_fallback ? ' (Judge unavailable; decided by retrieval score.)' : ''
  return (
    <p className="text-ui text-ink-2 group-data-[rejected=true]:text-muted">
      {prefix && <span className="text-muted">{prefix}</span>}
      {d.reason ?? (prefix ? '' : 'No reason recorded.')}
      {fallback && <span className="text-muted">{fallback}</span>}
    </p>
  )
}
