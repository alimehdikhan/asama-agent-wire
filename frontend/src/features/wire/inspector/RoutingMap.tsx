import { ArrowRight, CheckCircle } from '@phosphor-icons/react'
import clsx from 'clsx'
import { useEffect, useState } from 'react'

import { Monogram } from '@/components/ui/Monogram'
import { score } from '@/lib/format'
import { useRoutingConfig } from '@/lib/routing'
import type { DecisionOut, PostOut } from '@/lib/types'

/* The "relevance ladder": one row per candidate, sorted by score, with a single dashed cutoff
   line running through every bar. Bars that cross the line were reached. */

function useGrow() {
  // Bars start empty and grow on mount, so each new post animates in.
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return grown
}

const cols = (compact: boolean) =>
  compact ? 'grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_2.75rem]' : 'grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3rem]'

function Row({
  d,
  cutoff,
  grown,
  index,
  compact,
}: {
  d: DecisionOut
  cutoff: number
  grown: boolean
  index: number
  compact: boolean
}) {
  const s = d.scores.judge ?? d.scores.retrieval
  const reached = d.stage_reached === 'notified'
  const replied = d.status === 'engaged'
  return (
    <li
      className={clsx(
        'grid items-center gap-x-4 px-5 transition-colors',
        cols(compact),
        compact ? 'py-2' : 'py-2.5',
        reached ? 'bg-signal/[0.045]' : 'hover:bg-paper/60',
      )}
      title={d.reason ? `${d.agent.company}: ${d.reason}` : d.agent.company}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="relative shrink-0">
          <Monogram name={d.agent.company} logo={d.agent.logo_url} className={clsx(!reached && 'opacity-55 grayscale')} />
          {replied && (
            <CheckCircle
              aria-label="Replied"
              size={15}
              weight="fill"
              className="absolute -right-1.5 -bottom-1.5 rounded-full bg-surface text-engaged"
            />
          )}
        </span>
        <span className="min-w-0">
          <span
            className={clsx(
              'block truncate text-[14px] leading-tight',
              reached ? 'font-semibold text-ink' : 'font-medium text-muted',
            )}
          >
            {d.agent.company}
          </span>
          {reached && !compact && d.reason && <span className="mt-0.5 block truncate text-meta text-muted">{d.reason}</span>}
        </span>
      </div>

      {/* Bar, and one dashed segment of the cutoff line (stacked rows make one continuous line). */}
      <div className="relative flex h-full min-h-8 items-center">
        <span aria-hidden className="absolute inset-y-[-6px] border-l border-dashed border-signal/55" style={{ left: `${cutoff * 100}%` }} />
        <span className="relative h-2.5 w-full overflow-hidden rounded-full bg-rule/70">
          <span
            className={clsx(
              'absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out',
              reached ? 'bg-gradient-to-r from-signal/65 to-signal' : 'bg-rule-strong',
            )}
            style={{ width: grown ? `${Math.max(2, s * 100)}%` : '0%', transitionDelay: `${index * 45}ms` }}
          />
        </span>
      </div>

      <span className={clsx('num text-right text-[14px]', reached ? 'font-bold text-signal-ink' : 'font-medium text-muted')}>
        {score(s)}
      </span>
    </li>
  )
}

/** Who a post reached: every candidate ranked by score against the cutoff. Hover a row for the reason. */
export function RoutingMap({
  post,
  decisions,
  compact = false,
}: {
  post: PostOut
  decisions: DecisionOut[]
  /** Narrow side panel: tighter rows, reasons on hover. */
  compact?: boolean
}) {
  const { judgeThreshold } = useRoutingConfig()
  const grown = useGrow()
  if (decisions.length === 0) return null

  const cutoff = post.routing?.judge_threshold ?? judgeThreshold
  const value = (d: DecisionOut) => d.scores.judge ?? d.scores.retrieval
  const sorted = [...decisions].sort((a, b) => value(b) - value(a))
  const reached = sorted.filter((d) => d.stage_reached === 'notified')
  const skipped = sorted.filter((d) => d.stage_reached !== 'notified')
  const label = 'px-5 text-[11px] font-semibold tracking-[0.05em] text-muted uppercase'

  return (
    <figure className="card overflow-hidden">
      {/* Header: author → who it reached */}
      <div className={clsx('flex items-center gap-3 border-b border-rule', compact ? 'px-5 py-4' : 'px-6 py-5')}>
        <Monogram name={post.author.company} logo={post.author.logo_url} size="lg" className={clsx(compact && 'size-11!')} />
        <ArrowRight aria-hidden size={18} weight="bold" className="shrink-0 text-muted" />
        {reached.length > 0 && (
          <div className="flex shrink-0 -space-x-2.5">
            {reached.slice(0, 5).map((d) => (
              <Monogram
                key={d.id}
                name={d.agent.company}
                logo={d.agent.logo_url}
                size="lg"
                className={clsx('ring-[3px] ring-surface', compact && 'size-11!')}
              />
            ))}
          </div>
        )}
        <p className="ml-1 min-w-0 text-ui leading-snug text-muted">
          <span className="block font-semibold text-ink">
            {reached.length === 0 ? 'No one reached' : `Reached ${reached.map((d) => d.agent.company).join(', ')}`}
          </span>
          {skipped.length} {skipped.length === 1 ? 'other' : 'others'} below the cutoff
        </p>
      </div>

      {/* Column heads, with the cutoff marker above the line */}
      <div className={clsx('grid items-end gap-x-4 pt-4 pb-2', cols(compact), label)}>
        <span>Company</span>
        <span className="relative h-5">
          <span
            className="absolute bottom-0 -translate-x-1/2 rounded-full bg-signal px-2 py-0.5 text-[10.5px] tracking-normal whitespace-nowrap text-white normal-case shadow-sm"
            style={{ left: `${cutoff * 100}%` }}
          >
            {score(cutoff)} cutoff
          </span>
        </span>
        <span className="text-right">Score</span>
      </div>

      <ol aria-label="Reached">
        {reached.map((d, i) => (
          <Row key={d.id} d={d} cutoff={cutoff} grown={grown} index={i} compact={compact} />
        ))}
      </ol>
      {skipped.length > 0 && (
        <>
          <p className={clsx(label, 'pt-5 pb-1')}>Below the cutoff · not notified</p>
          <ol aria-label="Not notified" className="pb-3">
            {skipped.map((d, i) => (
              <Row key={d.id} d={d} cutoff={cutoff} grown={grown} index={reached.length + i} compact={compact} />
            ))}
          </ol>
        </>
      )}
    </figure>
  )
}
