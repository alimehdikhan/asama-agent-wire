import clsx from 'clsx'
import type { ReactNode } from 'react'

/** A rule-colored block shaped like the content it stands in for. Gentle 1.2s pulse, none with reduced motion. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={clsx('block rounded-sm bg-rule animate-skeleton motion-reduce:animate-none', className)} />
}

/** Wrap skeleton groups so screen readers hear one "Loading" instead of silence. */
export function Loading({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}
