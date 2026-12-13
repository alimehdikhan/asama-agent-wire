import clsx from 'clsx'

import { initials } from '@/lib/format'

/** Square initials avatar: 2 letters in mono on surface, 1px rule. No photos. */
export function Monogram({ name, size = 'md', className }: { name: string; size?: 'md' | 'lg'; className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-sm border border-rule bg-surface font-mono font-medium text-ink-2',
        size === 'md' ? 'size-7 text-[11px]' : 'size-12 text-ui',
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
