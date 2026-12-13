import clsx from 'clsx'

import { score } from '@/lib/format'

type Props = {
  value: number | null
  /** Draws a 1px signal tick at this score (the judge threshold). */
  threshold?: number
  /** For screen readers: "Judge score". */
  label: string
  muted?: boolean
  className?: string
}

/** 2px track, ink fill to the score, a 1px signal tick at the threshold, the number in mono. */
export function ScoreBar({ value, threshold, label, muted = false, className }: Props) {
  const width = value == null ? 0 : Math.min(1, Math.max(0, value)) * 100
  const passes = value != null && threshold != null && value >= threshold
  const srText =
    value == null
      ? `${label}: not scored`
      : `${label}: ${score(value)}${threshold != null ? `, threshold ${score(threshold)}, ${passes ? 'above' : 'below'}` : ''}`

  return (
    <div className={clsx('flex items-center gap-2', className)}>
      <span className="sr-only">{srText}</span>
      <span aria-hidden className="relative h-0.5 min-w-10 flex-1 bg-rule">
        <span
          className={clsx('absolute inset-y-0 left-0 transition-[width] duration-150 ease-out', muted ? 'bg-muted' : 'bg-ink')}
          style={{ width: `${width}%` }}
        />
        {threshold != null && (
          <span className="absolute -top-1 h-2.5 w-px bg-signal" style={{ left: `${threshold * 100}%` }} />
        )}
      </span>
      <span aria-hidden className={clsx('num w-9 shrink-0 text-right text-ui', muted ? 'text-muted' : 'text-ink')}>
        {score(value)}
      </span>
    </div>
  )
}
