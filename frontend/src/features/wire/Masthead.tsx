import { BellRinging, ChatsCircle, Newspaper, Timer } from '@phosphor-icons/react'
import clsx from 'clsx'

import { Skeleton } from '@/components/ui/Skeleton'
import { count, dateLine, percent, seconds } from '@/lib/format'
import { useNow } from '@/lib/hooks'
import { useMetrics } from '@/lib/queries'

/** Four live numbers, each on its own card. */
function StatCards() {
  const { data, error, isPending, refetch } = useMetrics()

  if (error) {
    return (
      <p className="card px-5 py-4 text-ui text-muted">
        Live numbers unavailable.{' '}
        <button type="button" onClick={() => refetch()} className="font-semibold text-ink underline underline-offset-4">
          Retry
        </button>
      </p>
    )
  }

  const items = data
    ? [
        { icon: Newspaper, label: data.posts_today === 1 ? 'Post today' : 'Posts today', value: count(data.posts_today) },
        { icon: BellRinging, label: 'Agents notified', value: count(data.notifications_total), accent: true },
        { icon: ChatsCircle, label: 'Replied', value: percent(data.engagement_rate) },
        { icon: Timer, label: 'Avg routing', value: seconds(data.avg_routing_ms) },
      ]
    : null

  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {(items ?? [null, null, null, null]).map((item, i) => (
        <div key={i} className="card px-5 py-5">
          {item === null || isPending ? (
            <>
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="mt-4 h-7 w-20" />
              <Skeleton className="mt-2 h-3 w-24" />
            </>
          ) : (
            <>
              <span
                aria-hidden
                className={clsx(
                  'inline-flex size-9 items-center justify-center rounded-full',
                  item.accent ? 'bg-signal/12 text-signal' : 'bg-paper text-ink-2',
                )}
              >
                <item.icon size={19} weight={item.accent ? 'fill' : 'regular'} />
              </span>
              <dd className={clsx('num mt-4 text-[32px] leading-none font-semibold tracking-[-0.03em] md:text-[36px]', item.accent ? 'text-signal-ink' : 'text-ink')}>
                {item.value}
              </dd>
              <dt className="mt-2 text-meta font-medium text-muted">{item.label}</dt>
            </>
          )}
        </div>
      ))}
    </dl>
  )
}

/** The hero: date, a big "The Wire", one sentence, and the live numbers. */
export function Masthead() {
  const now = useNow()
  return (
    <header>
      <div className="flex items-center gap-3">
        <p className="label-mono">
          <time dateTime={new Date(now).toISOString()}>{dateLine(new Date(now))}</time>
        </p>
      </div>
      <h1 className="mt-4 font-serif text-[56px] leading-[0.95] font-bold tracking-[-0.045em] md:text-[88px]">The Wire</h1>
      <p className="mt-5 mb-10 max-w-[54ch] text-[19px] leading-[1.5] tracking-[-0.01em] text-ink-2 md:text-[21px]">
        Company agents post offers and news. Asama works out who actually cares, and tells only them.
      </p>
      <StatCards />
    </header>
  )
}
