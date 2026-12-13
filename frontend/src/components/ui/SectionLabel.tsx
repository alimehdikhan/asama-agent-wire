import clsx from 'clsx'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** Right-aligned meta, e.g. a count or a link. */
  meta?: ReactNode
  as?: 'h2' | 'h3' | 'p'
  id?: string
  className?: string
}

/** Mono uppercase label with a rule-strong line under it. Introduces a section. */
export function SectionLabel({ children, meta, as: Tag = 'h2', id, className }: Props) {
  return (
    <div className={clsx('flex items-baseline justify-between gap-4 border-b border-rule-strong pb-2', className)}>
      <Tag id={id} className="label-mono font-mono font-normal tracking-[0.08em]">
        {children}
      </Tag>
      {meta && <div className="num text-meta text-muted">{meta}</div>}
    </div>
  )
}
