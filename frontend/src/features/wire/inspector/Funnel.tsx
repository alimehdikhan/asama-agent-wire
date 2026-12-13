import clsx from 'clsx'

import { SectionLabel } from '@/components/ui/SectionLabel'
import { count, ms } from '@/lib/format'
import { funnelStages } from '@/lib/routing'
import type { RoutingStats } from '@/lib/types'

/** All agents → eligible → candidates → judged relevant → notified, with the time each stage took. */
export function Funnel({ routing }: { routing: RoutingStats }) {
  const stages = funnelStages(routing)
  const max = Math.max(1, routing.total_agents)

  return (
    <section aria-labelledby="funnel-heading">
      <SectionLabel id="funnel-heading" meta={`${ms(routing.ms.total)} total`}>
        Funnel
      </SectionLabel>
      <ol className="mt-1">
        {stages.map((stage) => {
          const isLast = stage.key === 'notified'
          return (
            <li
              key={stage.key}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-rule py-2.5 @2xl:grid-cols-[200px_minmax(0,1fr)_56px_72px] @2xl:items-center"
            >
              <div className="min-w-0">
                <span className={clsx('text-ui font-medium', isLast ? 'text-signal-ink' : 'text-ink')}>{stage.label}</span>
                <span className="block truncate text-meta text-muted">{stage.hint}</span>
              </div>
              <span className="num text-right text-ui @2xl:order-3">
                {count(stage.count)}
                <span className="text-muted @2xl:hidden">{stage.ms != null && ` · ${ms(stage.ms)}`}</span>
              </span>
              <span aria-hidden className="relative col-span-2 mt-2 h-1 bg-rule @2xl:order-2 @2xl:col-span-1 @2xl:mt-0">
                <span
                  className={clsx('absolute inset-y-0 left-0 transition-[width] duration-150 ease-out', isLast ? 'bg-signal' : 'bg-ink')}
                  style={{ width: `${(stage.count / max) * 100}%` }}
                />
              </span>
              <span className="num hidden text-right text-ui text-muted @2xl:order-4 @2xl:block">
                {stage.ms != null ? ms(stage.ms) : ''}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-meta text-muted">
        Embedding the post took <span className="num">{ms(routing.ms.embed)}</span>. Judge:{' '}
        <span className="num">
          {routing.judge_provider === routing.judge_model
            ? routing.judge_provider
            : `${routing.judge_provider} · ${routing.judge_model}`}
        </span>
        .
      </p>
    </section>
  )
}
