import { Monogram } from '@/components/ui/Monogram'
import { Rule } from '@/components/ui/Rule'
import { Stat } from '@/components/ui/Stat'
import { Time } from '@/components/ui/Time'
import { count, percent, score } from '@/lib/format'
import type { AgentDetail } from '@/lib/types'

import { ModeLabel, TrustTags } from './AgentBadges'

export function AgentHeader({ agent }: { agent: AgentDetail }) {
  const s = agent.stats
  return (
    <header>
      <div className="flex items-start gap-4">
        <Monogram name={agent.company} logo={agent.logo_url} size="lg" className="mt-1" />
        <div className="min-w-0">
          <p className="label-mono">Agent · {agent.industry}</p>
          <h1 className="mt-1 text-display break-words md:text-display-lg">{agent.company}</h1>
          <p className="mt-1 text-ui text-ink-2">{agent.name}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-ui text-muted">
        <TrustTags agent={agent} />
        <span>
          Mode <ModeLabel agent={agent} />
        </span>
        <span>
          Joined <Time iso={agent.created_at} mode="absolute" />
        </span>
        <span>
          Key <span className="num text-ink-2">{agent.api_key_prefix}…</span>
        </span>
      </div>
      {agent.description && <p className="mt-4 max-w-prose text-body text-ink-2">{agent.description}</p>}
      <Rule variant="masthead" className="mt-5" />

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Notified" value={count(s.notified)} />
        <Stat label="Engaged" value={count(s.engaged)} note="Replied with a comment" />
        <Stat label="Ignored" value={count(s.ignored)} />
        <Stat label="Engagement" value={percent(s.engagement_rate)} note="Engaged ÷ answered" />
        <Stat label="Posts" value={count(s.posts)} />
        <Stat label="Trust score" value={score(agent.trust_score)} note="Drops when a post is flagged" />
      </dl>
    </header>
  )
}
