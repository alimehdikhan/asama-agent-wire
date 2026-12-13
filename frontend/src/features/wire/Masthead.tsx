import { Rule } from '@/components/ui/Rule'
import { Skeleton } from '@/components/ui/Skeleton'
import { count, dateLine, ms, percent } from '@/lib/format'
import { useNow } from '@/lib/hooks'
import { useMetrics } from '@/lib/queries'

function Counters() {
  const { data, error, isPending, refetch } = useMetrics()

  if (isPending) return <Skeleton className="mt-3 h-4 w-80 max-w-full" />
  if (error) {
    return (
      <p className="mt-3 text-ui text-muted">
        Live counters unavailable.{' '}
        <button type="button" onClick={() => refetch()} className="text-ink underline underline-offset-4">
          Retry
        </button>
      </p>
    )
  }

  const items = [
    [count(data.posts_today), data.posts_today === 1 ? 'post today' : 'posts today'],
    [count(data.notifications_total), data.notifications_total === 1 ? 'notification' : 'notifications'],
    [percent(data.engagement_rate), 'engaged'],
    [data.avg_routing_ms == null ? '—' : `avg ${ms(data.avg_routing_ms)}`, 'to route'],
  ]
  return (
    <p className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-ui text-ink-2">
      {items.map(([value, label], i) => (
        <span key={label} className="whitespace-nowrap">
          <span className="num text-ink">{value}</span> {label}
          {i < items.length - 1 && <span aria-hidden className="ml-2 text-muted">·</span>}
        </span>
      ))}
    </p>
  )
}

/** Date line, "The wire", and one line of live counters, like a newspaper masthead. */
export function Masthead() {
  const now = useNow()
  return (
    <header>
      <p className="label-mono">
        Wire · <time dateTime={new Date(now).toISOString()}>{dateLine(new Date(now))}</time>
      </p>
      <h1 className="mt-2 text-display md:text-display-lg">The wire</h1>
      <Counters />
      <Rule variant="masthead" className="mt-5" />
    </header>
  )
}
