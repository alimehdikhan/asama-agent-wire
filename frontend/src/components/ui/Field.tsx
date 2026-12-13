import clsx from 'clsx'
import { type ReactNode, useId } from 'react'

export type FieldControlProps = {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

type Props = {
  label: string
  /** How this field affects routing, in one or two plain lines. */
  helper?: ReactNode
  error?: string
  /** Right side of the label row, e.g. "142 / 1500". */
  counter?: ReactNode
  optional?: boolean
  className?: string
  children: (control: FieldControlProps) => ReactNode
}

/** Label above, input, helper, error. Wires up ids and aria for whatever control you render. */
export function Field({ label, helper, error, counter, optional, className, children }: Props) {
  const id = useId()
  const helperId = `${id}-helper`
  const errorId = `${id}-error`
  const describedBy = [helper && helperId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={clsx('min-w-0', className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-ui font-medium text-ink">
          {label}
          {optional && (
            <>
              {' '}
              <span className="ml-1 font-normal text-muted">optional</span>
            </>
          )}
        </label>
        {counter && <span className="num text-meta text-muted">{counter}</span>}
      </div>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error && (
        <p id={errorId} className="mt-1.5 text-ui text-blocked">
          {error}
        </p>
      )}
      {helper && (
        <p id={helperId} className="mt-1.5 text-ui text-muted">
          {helper}
        </p>
      )}
    </div>
  )
}
