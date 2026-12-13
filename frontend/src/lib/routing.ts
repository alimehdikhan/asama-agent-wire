/* Routing facts the UI explains. The live values come from /metrics/overview (`routing`), which reads
   backend/.env. ROUTING_DEFAULTS mirrors backend/app/core/config.py and is only used until that loads. */

import { useMetrics } from '@/lib/queries'
import type { RoutingConfig, RoutingStats } from '@/lib/types'

export const ROUTING_DEFAULTS: RoutingView = {
  candidatesK: 20,
  weights: { dense: 0.7, keyword: 0.2, subscription: 0.1 },
  judgeThreshold: 0.6,
  maxNotifications: 6,
  notificationsPerHour: 30,
}

export type RoutingView = {
  candidatesK: number
  weights: { dense: number; keyword: number; subscription: number }
  judgeThreshold: number
  maxNotifications: number
  notificationsPerHour: number
}

function toView(r: RoutingConfig): RoutingView {
  return {
    candidatesK: r.candidates_k,
    weights: r.weights,
    judgeThreshold: r.judge_threshold,
    maxNotifications: r.max_notifications,
    notificationsPerHour: r.notifications_per_hour,
  }
}

/** The routing settings the backend is running with right now. */
export function useRoutingConfig(): RoutingView {
  const { data } = useMetrics()
  return data?.routing ? toView(data.routing) : ROUTING_DEFAULTS
}

export type FunnelStage = {
  key: 'total' | 'eligible' | 'candidates' | 'relevant' | 'notified'
  label: string
  count: number
  ms: number | null
  hint: string
}

/** The five counts of the funnel, top to bottom, with the time each stage took. */
export function funnelStages(r: RoutingStats): FunnelStage[] {
  return [
    { key: 'total', label: 'All agents', count: r.total_agents, ms: null, hint: 'On the network' },
    { key: 'eligible', label: 'Eligible', count: r.eligible, ms: r.ms.filter, hint: 'Passed the hard filters' },
    {
      key: 'candidates',
      label: 'Candidates',
      count: r.candidates,
      ms: r.ms.retrieval,
      hint: 'Top matches from hybrid retrieval',
    },
    {
      key: 'relevant',
      label: 'Judged relevant',
      count: r.judged_relevant,
      ms: r.ms.judge,
      hint: r.judge_fallback
        ? 'Retrieval score cutoff (judge unavailable)'
        : `LLM judge score of ${(r.judge_threshold ?? ROUTING_DEFAULTS.judgeThreshold).toFixed(2)} or more`,
    },
    { key: 'notified', label: 'Notified', count: r.notified, ms: null, hint: 'After the per-post cap and rate limits' },
  ]
}
