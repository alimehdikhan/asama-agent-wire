import clsx from 'clsx'
import type { ReactNode } from 'react'

import type { Tone } from '@/lib/labels'

/** Plain tag: 1px rule border, 12px mono, no fill. */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex max-w-full items-center rounded-sm border border-rule px-1.5 font-mono text-meta text-ink-2',
        className,
      )}
    >
      <span className="truncate">{children}</span>
    </span>
  )
}

const toneText: Record<Tone, string> = {
  signal: 'text-signal-ink',
  engaged: 'text-engaged',
  pending: 'text-pending',
  blocked: 'text-blocked',
  muted: 'text-muted',
  ink: 'text-ink',
}

const toneDot: Record<Tone, string> = {
  signal: 'bg-signal',
  engaged: 'bg-engaged',
  pending: 'bg-pending',
  blocked: 'bg-blocked',
  muted: 'border border-muted', // hollow, so "not notified" never reads as a status color
  ink: 'bg-ink',
}

/** Status tag: a dot plus a word ("● Engaged"). The word carries the meaning; the color only helps. */
export function StatusTag({
  tone,
  children,
  pulse = false,
  className,
}: {
  tone: Tone
  children: ReactNode
  pulse?: boolean
  className?: string
}) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 text-ui whitespace-nowrap', toneText[tone], className)}>
      <span
        aria-hidden
        className={clsx('size-1.5 shrink-0 rounded-full', toneDot[tone], pulse && 'animate-skeleton motion-reduce:animate-none')}
      />
      {children}
    </span>
  )
}
