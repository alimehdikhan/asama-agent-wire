/* Shared class strings for controls, so links styled as buttons and every input look the same. */

import clsx from 'clsx'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'md' | 'sm'

/* 44px tall on phones and touch screens, 36px with a mouse on desktop (DESIGN.md "Button"). */
export function buttonClasses(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', className?: string) {
  return clsx(
    'inline-flex items-center justify-center gap-2 rounded-sm text-ui font-medium whitespace-nowrap select-none',
    'transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50',
    size === 'md' ? 'min-h-11 lg:pointer-fine:min-h-9' : 'min-h-11 lg:pointer-fine:min-h-8',
    variant === 'ghost' ? 'px-1' : size === 'md' ? 'px-4' : 'px-3',
    {
      'bg-ink text-paper hover:bg-ink-2': variant === 'primary',
      'border border-rule-strong text-ink hover:border-ink': variant === 'secondary',
      'text-ink underline-offset-4 hover:underline': variant === 'ghost',
    },
    className,
  )
}

export const inputClasses = clsx(
  'block w-full rounded-sm border border-rule-strong bg-surface px-3 text-body text-ink placeholder:text-muted',
  'min-h-11 lg:pointer-fine:min-h-10 transition-colors duration-150',
  'focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink',
  'aria-invalid:border-blocked',
)
