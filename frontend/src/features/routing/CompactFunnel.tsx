import { count, ms } from '@/lib/format'
import type { RoutingStats } from '@/lib/types'

/** The whole funnel in one 8px bar: nested widths for eligible, candidates, judged relevant, notified.
    The numbers are printed under it, so the shades are never the only cue. */
export function CompactFunnel({ routing: r }: { routing: RoutingStats }) {
  const total = Math.max(1, r.total_agents)
  const layers = [
    { n: r.eligible, className: 'bg-ink/15' },
    { n: r.candidates, className: 'bg-ink/30' },
    { n: r.judged_relevant, className: 'bg-ink/70' },
    { n: r.notified, className: 'bg-signal' },
  ]
  return (
    <div>
      <span aria-hidden className="relative block h-2 bg-rule">
        {layers.map((l, i) => (
          <span key={i} className={`absolute inset-y-0 left-0 ${l.className}`} style={{ width: `${(l.n / total) * 100}%` }} />
        ))}
      </span>
      <p className="num mt-1.5 text-meta text-muted">
        {count(r.total_agents)} agents → {count(r.eligible)} eligible → {count(r.candidates)} candidates →{' '}
        {count(r.judged_relevant)} relevant → <span className="text-signal-ink">{count(r.notified)} notified</span> ·{' '}
        {ms(r.ms.total)}
        {r.judge_fallback && ' · judge fallback'}
      </p>
    </div>
  )
}
