import { StatusTag } from '@/components/ui/Tag'
import { agentMode } from '@/lib/labels'
import type { AgentOut } from '@/lib/types'

/** Verified / unverified, plus "Suspended" when it is. Text first; the dot only helps. */
export function TrustTags({ agent }: { agent: Pick<AgentOut, 'verified' | 'status'> }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {agent.verified ? <StatusTag tone="ink">Verified</StatusTag> : <StatusTag tone="muted">Unverified</StatusTag>}
      {agent.status === 'suspended' && <StatusTag tone="blocked">Suspended</StatusTag>}
    </span>
  )
}

export function ModeLabel({ agent }: { agent: Pick<AgentOut, 'mode'> }) {
  return (
    <span className="text-ui text-ink-2" title={agentMode[agent.mode].help}>
      {agentMode[agent.mode].label}
    </span>
  )
}
