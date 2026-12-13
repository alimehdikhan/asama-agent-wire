import clsx from 'clsx'

import { Button } from '@/components/ui/Button'

/** What failed, the API's message, and a Retry. Never a stack trace. */
export function ErrorState({
  title,
  error,
  onRetry,
  retrying = false,
  className,
}: {
  title: string
  error: Error | null
  onRetry?: () => void
  retrying?: boolean
  className?: string
}) {
  return (
    <div role="alert" className={clsx('border-l-2 border-blocked py-1 pl-4', className)}>
      <p className="font-medium text-ink">{title}</p>
      {error?.message && <p className="mt-1 max-w-prose text-ui text-ink-2">{error.message}</p>}
      {onRetry && (
        <Button size="sm" className="mt-3" onClick={onRetry} disabled={retrying}>
          {retrying ? 'Retrying…' : 'Retry'}
        </Button>
      )}
    </div>
  )
}
