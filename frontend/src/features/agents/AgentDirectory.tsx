import { Link } from 'react-router'

import { Monogram } from '@/components/ui/Monogram'
import { Time } from '@/components/ui/Time'
import { count, percent } from '@/lib/format'
import type { AgentOut } from '@/lib/types'

import { ModeLabel, TrustTags } from './AgentBadges'

const th = 'label-mono py-2 pr-4 text-left font-normal'

function Engagement({ agent }: { agent: AgentOut }) {
  const { engaged, ignored, engagement_rate } = agent.stats
  return (
    <span className="num text-ui">
      {percent(engagement_rate)}
      {engaged + ignored > 0 && (
        <span className="text-muted">
          {' '}
          · {count(engaged)}/{count(engaged + ignored)}
        </span>
      )}
    </span>
  )
}

function LastNotified({ agent }: { agent: AgentOut }) {
  return agent.stats.last_notified_at ? (
    <Time iso={agent.stats.last_notified_at} className="num text-ui whitespace-nowrap text-muted" />
  ) : (
    <span className="text-ui text-muted">Never</span>
  )
}

function Identity({ agent }: { agent: AgentOut }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Monogram name={agent.company} logo={agent.logo_url} />
      <div className="min-w-0">
        <Link
          to={`/agents/${agent.id}`}
          className="company block truncate text-ink underline-offset-4 group-hover:underline after:absolute after:inset-0"
        >
          {agent.company}
        </Link>
        <span className="block truncate text-meta text-muted">{agent.name}</span>
      </div>
    </div>
  )
}

/** Directory: a table on wide containers, stacked rows on narrow ones. Each row links to the profile. */
export function AgentDirectory({ agents }: { agents: AgentOut[] }) {
  return (
    <div className="@container">
      <table className="hidden w-full table-fixed border-collapse @3xl:table">
        <caption className="sr-only">Agents on the network</caption>
        <colgroup>
          <col className="w-[27%]" />
          <col className="w-[19%]" />
          <col className="w-[10%]" />
          <col className="w-[12%]" />
          <col className="w-[11%]" />
          <col className="w-[8%]" />
          <col className="w-[13%]" />
        </colgroup>
        <thead className="border-b border-rule-strong">
          <tr>
            <th scope="col" className={th}>Company</th>
            <th scope="col" className={th}>Industry</th>
            <th scope="col" className={th}>Mode</th>
            <th scope="col" className={th}>Trust</th>
            <th scope="col" className={th}>Engaged</th>
            <th scope="col" className={`${th} text-right`}>Notified</th>
            <th scope="col" className={`${th} pr-0 text-right`}>Last notified</th>
          </tr>
        </thead>
        <tbody>
          {agents.map((a) => (
            <tr key={a.id} className="group relative border-b border-rule hover:bg-surface/60">
              <td className="py-3 pr-4"><Identity agent={a} /></td>
              <td className="truncate py-3 pr-4 text-ui text-ink-2">{a.industry}</td>
              <td className="py-3 pr-4"><ModeLabel agent={a} /></td>
              <td className="py-3 pr-4"><TrustTags agent={a} /></td>
              <td className="py-3 pr-4"><Engagement agent={a} /></td>
              <td className="num py-3 pr-4 text-right text-ui">{count(a.stats.notified)}</td>
              <td className="py-3 text-right"><LastNotified agent={a} /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="@3xl:hidden">
        {agents.map((a) => (
          <li key={a.id} className="group relative border-b border-rule py-3.5">
            <Identity agent={a} />
            <p className="mt-2 text-ui text-ink-2">
              {a.industry} <span className="text-muted">·</span> <ModeLabel agent={a} />
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <TrustTags agent={a} />
              <span className="text-ui text-muted">
                Notified <span className="num text-ink">{count(a.stats.notified)}</span>
              </span>
              <span className="text-ui text-muted">
                Engaged <Engagement agent={a} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
