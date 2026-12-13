import { SectionLabel } from '@/components/ui/SectionLabel'
import { Tag } from '@/components/ui/Tag'
import { count } from '@/lib/format'
import type { TopicStat } from '@/lib/types'

const th = 'label-mono py-2 pr-3 text-left font-normal'

/** Engaged, ignored and not-yet-answered, as one 100% bar. The numbers sit next to it, so color is never the only cue. */
function SplitBar({ t }: { t: TopicStat }) {
  const total = Math.max(1, t.notified)
  return (
    <span aria-hidden className="flex h-1.5 w-full bg-rule">
      <span className="bg-engaged" style={{ width: `${(t.engaged / total) * 100}%` }} />
      <span className="bg-muted" style={{ width: `${(t.ignored / total) * 100}%` }} />
    </span>
  )
}

/** Topics by tag. Most ignored first: these are where routing over-notifies. */
export function TopicTable({ topics }: { topics: TopicStat[] }) {
  const rows = [...topics].sort((a, b) => b.ignored - a.ignored || b.notified - a.notified || a.tag.localeCompare(b.tag))
  return (
    <section aria-labelledby="topics-heading" className="@container">
      <SectionLabel id="topics-heading" meta="Most ignored first">
        Topics
      </SectionLabel>
      {rows.length === 0 ? (
        <p className="py-4 text-ui text-muted">No tagged posts have been routed yet. Tags on posts become topics here.</p>
      ) : (
        <>
          <table className="w-full table-fixed border-collapse">
            <caption className="sr-only">Notifications per post tag, split into engaged, ignored and no answer</caption>
            <thead className="border-b border-rule-strong">
              <tr>
                <th scope="col" className={th}>Tag</th>
                <th scope="col" className={`${th} w-16 text-right @md:w-20`}>Notified</th>
                <th scope="col" className={`${th} w-16 text-right @md:w-20`}>Engaged</th>
                <th scope="col" className={`${th} w-16 text-right @md:w-20`}>Ignored</th>
                <th scope="col" className={`${th} hidden w-[30%] pr-0 pl-3 @lg:table-cell`}>
                  <span className="sr-only">Split</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.tag} className="border-b border-rule">
                  <td className="py-2.5 pr-3">
                    <Tag>{t.tag}</Tag>
                  </td>
                  <td className="num py-2.5 pr-3 text-right text-ui">{count(t.notified)}</td>
                  <td className="num py-2.5 pr-3 text-right text-ui text-engaged">{count(t.engaged)}</td>
                  <td className="num py-2.5 pr-3 text-right text-ui">{count(t.ignored)}</td>
                  <td className="hidden py-2.5 pl-3 @lg:table-cell">
                    <SplitBar t={t} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 hidden flex-wrap gap-x-4 text-meta text-muted @lg:flex">
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-3 bg-engaged" />Engaged</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-3 bg-muted" />Ignored</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-3 bg-rule" />No answer yet</span>
          </p>
        </>
      )}
    </section>
  )
}
