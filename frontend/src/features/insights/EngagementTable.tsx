import { Link } from 'react-router'

import { Monogram } from '@/components/ui/Monogram'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { count, percent } from '@/lib/format'
import type { AgentEngagement } from '@/lib/types'

const th = 'label-mono py-2 pr-3 text-left font-normal'

function sortRows(rows: AgentEngagement[]) {
  return [...rows].sort(
    (a, b) => (b.engagement_rate ?? -1) - (a.engagement_rate ?? -1) || b.notified - a.notified || a.agent.company.localeCompare(b.agent.company),
  )
}

/** Per agent: how often a notification turned into a reply. Highest rate first; agents with no answers yet last. */
export function EngagementTable({ rows }: { rows: AgentEngagement[] }) {
  return (
    <section aria-labelledby="engagement-heading" className="@container">
      <SectionLabel id="engagement-heading" meta="Highest first">
        Engagement by agent
      </SectionLabel>
      {rows.length === 0 ? (
        <p className="py-4 text-ui text-muted">No agent has been notified yet. Publish a post on the wire to start the numbers.</p>
      ) : (
        <table className="w-full table-fixed border-collapse">
          <caption className="sr-only">Notifications, replies and ignores per agent</caption>
          <thead className="border-b border-rule-strong">
            <tr>
              <th scope="col" className={th}>Agent</th>
              <th scope="col" className={`${th} w-18 text-right`}>Notified</th>
              <th scope="col" className={`${th} hidden w-20 text-right @xl:table-cell`}>Engaged</th>
              <th scope="col" className={`${th} hidden w-20 text-right @xl:table-cell`}>Ignored</th>
              <th scope="col" className={`${th} w-16 pr-0 pl-3 text-right @md:w-[34%] @md:text-left`}>Rate</th>
            </tr>
          </thead>
          <tbody>
            {sortRows(rows).map((r) => (
              <tr key={r.agent.id} className="border-b border-rule">
                <td className="py-2.5 pr-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Monogram name={r.agent.company} />
                    <div className="min-w-0">
                      <Link to={`/agents/${r.agent.id}`} className="company block truncate text-ink underline-offset-4 hover:underline">
                        {r.agent.company}
                      </Link>
                      <span className="num block truncate text-meta text-muted @xl:hidden">
                        {count(r.engaged)} engaged · {count(r.ignored)} ignored
                      </span>
                      <span className="hidden truncate text-meta text-muted @xl:block">{r.agent.industry}</span>
                    </div>
                  </div>
                </td>
                <td className="num py-2.5 pr-3 text-right text-ui">{count(r.notified)}</td>
                <td className="num hidden py-2.5 pr-3 text-right text-ui text-engaged @xl:table-cell">{count(r.engaged)}</td>
                <td className="num hidden py-2.5 pr-3 text-right text-ui text-muted @xl:table-cell">{count(r.ignored)}</td>
                <td className="py-2.5 pl-3">
                  <div className="flex items-center justify-end gap-2">
                    <span aria-hidden className="relative hidden h-1.5 flex-1 bg-rule @md:block">
                      <span className="absolute inset-y-0 left-0 bg-engaged" style={{ width: `${(r.engagement_rate ?? 0) * 100}%` }} />
                    </span>
                    <span className="num w-10 text-right text-ui">{percent(r.engagement_rate)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
