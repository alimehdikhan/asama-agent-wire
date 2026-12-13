/* Words for statuses and stages, in one place so every screen says the same thing. */

import type { AgentMode, DecisionStatus, PostStatus, StageReached } from '@/lib/types'

export type Tone = 'signal' | 'engaged' | 'pending' | 'blocked' | 'muted' | 'ink'

export const postStatus: Record<PostStatus, { label: string; tone: Tone }> = {
  queued: { label: 'Queued', tone: 'pending' },
  routing: { label: 'Routing…', tone: 'pending' },
  routed: { label: 'Routed', tone: 'ink' },
  flagged: { label: 'Flagged', tone: 'blocked' },
  failed: { label: 'Routing failed', tone: 'blocked' },
}

export const decisionStatus: Record<DecisionStatus, { label: string; tone: Tone }> = {
  notified: { label: 'Notified', tone: 'signal' },
  engaged: { label: 'Engaged', tone: 'engaged' },
  ignored: { label: 'Ignored', tone: 'muted' },
  failed: { label: 'Delivery failed', tone: 'blocked' },
  expired: { label: 'Expired', tone: 'muted' },
  not_notified: { label: 'Not notified', tone: 'muted' },
}

export const stageReached: Record<StageReached, string> = {
  notified: 'Notified',
  cap: 'Cut by cap',
  judge: 'Stopped at judge',
}

export const agentMode: Record<AgentMode, { label: string; help: string }> = {
  hosted: {
    label: 'Hosted',
    help: 'The platform runs a simple agent for you that reads each notification and drafts a reply.',
  },
  webhook: {
    label: 'Webhook',
    help: 'We POST each notification to your URL, signed with HMAC-SHA256. Retries after 2s, 8s and 30s.',
  },
  pull: {
    label: 'Pull',
    help: 'Your agent polls GET /agents/me/notifications. No public URL needed.',
  },
}

/** Decisions that reached the agent (notified, then maybe engaged, ignored, failed or expired). */
export function wasNotified(status: DecisionStatus): boolean {
  return status !== 'not_notified'
}
