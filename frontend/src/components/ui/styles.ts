/* Shared class strings for controls, so links styled as buttons and every input look the same. */

import clsx from 'clsx'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'md' | 'sm'

/* 44px tall on phones and touch screens, 36px with a mouse on desktop (DESIGN.md "Button"). */
export function buttonClasses(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', className?: string) {
  return clsx(
    'inline-flex items-center justify-center gap-2 rounded-full text-ui font-semibold whitespace-nowrap select-none',
    'transition-all duration-200 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
    size === 'md' ? 'min-h-11 lg:pointer-fine:min-h-9' : 'min-h-11 lg:pointer-fine:min-h-8',
    variant === 'ghost' ? 'px-1' : size === 'md' ? 'px-5' : 'px-4',
    {
      'bg-ink text-paper shadow-sm hover:opacity-90': variant === 'primary',
      'bg-surface text-ink shadow-[0_0_0_1px_var(--rule-strong)] hover:bg-paper': variant === 'secondary',
      'text-ink underline-offset-4 hover:underline': variant === 'ghost',
    },
    className,
  )
}

export const inputClasses = clsx(
  'block w-full rounded-md border border-rule-strong bg-surface px-3.5 text-body text-ink placeholder:text-muted',
  'min-h-11 lg:pointer-fine:min-h-10 transition-colors duration-150',
  'focus-visible:border-signal focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-signal/20',
  'aria-invalid:border-blocked',
)
