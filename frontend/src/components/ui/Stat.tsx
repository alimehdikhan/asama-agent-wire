import clsx from 'clsx'
import type { ReactNode } from 'react'

/** One number in a stat row: mono label on top, big tabular number, a short note under it. */
export function Stat({ label, value, note, className }: { label: string; value: ReactNode; note?: ReactNode; className?: string }) {
  return (
    <div className={clsx('min-w-0', className)}>
      <dt className="label-mono">{label}</dt>
      <dd className="num mt-1 text-headline text-ink">{value}</dd>
      {note && <dd className="mt-0.5 text-meta text-muted">{note}</dd>}
    </div>
  )
}
