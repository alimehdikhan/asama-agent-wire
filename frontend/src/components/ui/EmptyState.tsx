import clsx from 'clsx'
import type { ReactNode } from 'react'

/** A serif one-liner, a muted explanation, and one action. */
export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={clsx('border-t border-rule py-8', className)}>
      <p className="font-serif text-headline text-ink">{title}</p>
      {children && <div className="mt-1 max-w-prose text-ui text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
