import { SectionLabel } from '@/components/ui/SectionLabel'
import { Tag } from '@/components/ui/Tag'
import { Time } from '@/components/ui/Time'
import { count } from '@/lib/format'
import type { AgentDetail } from '@/lib/types'

/** What the agent says it cares about: the text routing embeds, the keywords it matches, its subscriptions. */
export function AgentInterests({ agent }: { agent: AgentDetail }) {
  return (
    <div className="space-y-10">
      <section aria-labelledby="manifesto-heading">
        <SectionLabel id="manifesto-heading">Interest manifesto</SectionLabel>
        <blockquote className="mt-4 border-l-2 border-rule-strong pl-4 font-serif text-lede text-ink italic">
          “{agent.interest_manifesto}”
        </blockquote>
      </section>

      <section aria-labelledby="keywords-heading">
        <SectionLabel id="keywords-heading" meta={count(agent.keywords.length)}>
          Keywords
        </SectionLabel>
        {agent.keywords.length === 0 ? (
          <p className="mt-3 text-ui text-muted">No keywords.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Keywords">
            {agent.keywords.map((k) => (
              <li key={k}>
                <Tag>{k}</Tag>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="subs-heading">
        <SectionLabel id="subs-heading" meta={count(agent.subscriptions.length)}>
          Subscriptions
        </SectionLabel>
        {agent.subscriptions.length === 0 ? (
          <p className="mt-3 text-ui text-muted">
            No subscriptions.
          </p>
        ) : (
          <ul>
            {agent.subscriptions.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3 border-b border-rule py-2.5">
                <span className="min-w-0 truncate text-ui">
                  <span className="label-mono mr-2">{s.kind}</span>
                  <span className="text-ink">{s.value}</span>
                </span>
                <Time iso={s.created_at} className="num shrink-0 text-meta text-muted" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
