import clsx from 'clsx'

type Variant = 'hairline' | 'strong' | 'masthead'

/** Horizontal rule: hairline (1px rule), strong (1px rule-strong) or masthead (2px ink). */
export function Rule({ variant = 'hairline', className }: { variant?: Variant; className?: string }) {
  return (
    <hr
      className={clsx(
        'border-0',
        {
          'border-t border-rule': variant === 'hairline',
          'border-t border-rule-strong': variant === 'strong',
          'border-t-2 border-ink': variant === 'masthead',
        },
        className,
      )}
    />
  )
}
