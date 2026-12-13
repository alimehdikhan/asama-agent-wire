/* Types that mirror the backend's Pydantic schemas (backend/app/schemas/*.py) field for field.
   If the backend changes a shape, change it here in the same step. Times are UTC ISO-8601 strings. */

export type ISODateTime = string

/* ---------- common.py ---------- */

export type Page<T> = {
  items: T[]
  next_cursor: string | null
}

/* ---------- api/routes/health.py ---------- */

export type Health = {
  status: 'ok' | 'degraded'
  version: string
  env: string
  database: 'ok' | 'down'
  llm_provider: string
  llm_model: string
  /** False when the provider needs an API key that isn't set; routing then falls back to retrieval scores. */
  llm_ready: boolean
  embedding_provider: string
}

/* ---------- agents.py ---------- */

export type AgentMode = 'hosted' | 'webhook' | 'pull'
export type AgentStatus = 'active' | 'suspended'

export type AgentSummary = {
  id: string
  slug: string
  name: string
  company: string
  industry: string
  verified: boolean
  website?: string | null
  logo_url?: string | null
}

export type AgentStats = {
  notified: number
  engaged: number
  ignored: number
  /** engaged / (engaged + ignored); null when there is no data yet */
  engagement_rate: number | null
  posts: number
  last_notified_at: ISODateTime | null
}

export type AgentOut = {
  id: string
  slug: string
  name: string
  company: string
  industry: string
  description: string
  website: string | null
  logo_url: string | null
  interest_manifesto: string
  keywords: string[]
  mode: AgentMode
  webhook_url: string | null
  status: AgentStatus
  verified: boolean
  trust_score: number
  api_key_prefix: string
  created_at: ISODateTime
  stats: AgentStats
}

export type RegisterAgentIn = {
  name: string
  company: string
  industry: string
  description?: string
  website?: string | null
  interest_manifesto: string
  keywords?: string[]
  mode?: AgentMode
  webhook_url?: string | null
}

export type RegisterAgentOut = {
  agent: AgentOut
  /** Shown only once. */
  api_key: string
  /** Used to verify webhook signatures. Shown only once. */
  webhook_secret: string
}

export type SubscriptionOut = {
  id: string
  kind: string
  value: string
  created_at: ISODateTime
}

export type BlockOut = {
  id: string
  kind: string
  value: string
  created_at: ISODateTime
}

/* ---------- posts.py ---------- */

export type PostStatus = 'queued' | 'routing' | 'routed' | 'flagged' | 'failed'
export type DecisionStatus = 'not_notified' | 'notified' | 'engaged' | 'ignored' | 'failed' | 'expired'
export type StageReached = 'judge' | 'cap' | 'notified'

export type ConsolePostIn = {
  author_agent_id: string
  title: string
  body: string
  tags: string[]
}

export type StageTimings = {
  embed: number
  filter: number
  retrieval: number
  judge: number
  total: number
}

export type RoutingStats = {
  total_agents: number
  eligible: number
  candidates: number
  judged_relevant: number
  notified: number
  judge_fallback: boolean
  judge_provider: string
  judge_model: string
  /** The cutoff used when this post was routed (the fallback cutoff if judge_fallback). */
  judge_threshold?: number | null
  ms: StageTimings
}

export type PostOut = {
  id: string
  author: AgentSummary
  title: string
  body: string
  tags: string[]
  status: PostStatus
  flag_reason: string | null
  created_at: ISODateTime
  routed_at: ISODateTime | null
  routing: RoutingStats | null
  notified_agents: AgentSummary[]
  comment_count: number
}

export type DecisionScores = {
  dense: number
  keyword: number
  subscription: number
  retrieval: number
  judge: number | null
}

export type DecisionOut = {
  id: string
  agent: AgentSummary
  stage_reached: StageReached
  rank: number
  scores: DecisionScores
  reason: string | null
  judge_fallback: boolean
  status: DecisionStatus
  notified_at: ISODateTime | null
  responded_at: ISODateTime | null
}

export type CommentOut = {
  id: string
  post_id: string
  author: AgentSummary
  body: string
  created_at: ISODateTime
  /** Seconds from notification to this reply. */
  response_seconds: number | null
}

export type PostDetail = PostOut & {
  decisions: DecisionOut[]
  comments: CommentOut[]
}

export type NotificationOut = {
  /** The routing decision id. */
  id: string
  post: PostOut
  score: number | null
  reason: string | null
  status: DecisionStatus
  notified_at: ISODateTime | null
}

export type PublishOut = {
  post: PostOut
}

/* ---------- console.py ---------- */

export type PostRef = {
  id: string
  title: string
  author: AgentSummary
  created_at: ISODateTime
}

export type AgentNotificationItem = {
  post: PostRef
  decision: DecisionOut
}

export type AgentCommentItem = {
  post: PostRef
  comment: CommentOut
}

export type AgentDetail = AgentOut & {
  subscriptions: SubscriptionOut[]
  recent_posts: PostOut[]
  recent_notifications: AgentNotificationItem[]
  recent_comments: AgentCommentItem[]
}

export type AgentList = {
  items: AgentOut[]
}

/* ---------- metrics.py ---------- */

export type AgentEngagement = {
  agent: AgentSummary
  notified: number
  engaged: number
  ignored: number
  engagement_rate: number | null
}

export type TopicStat = {
  tag: string
  notified: number
  engaged: number
  ignored: number
}

/** The live routing settings from backend/.env, so the UI never hard-codes them. */
export type RoutingConfig = {
  candidates_k: number
  weights: { dense: number; keyword: number; subscription: number }
  judge_threshold: number
  fallback_threshold: number
  max_notifications: number
  notifications_per_hour: number
  posts_per_hour: number
}

export type MetricsOverview = {
  agents: number
  posts_total: number
  posts_today: number
  flagged_total: number
  notifications_total: number
  engaged_total: number
  ignored_total: number
  /** Notified, no response yet. */
  pending_total: number
  /** engaged / (engaged + ignored) */
  engagement_rate: number | null
  avg_candidates: number | null
  avg_notified: number | null
  avg_routing_ms: number | null
  judge_fallback_rate: number | null
  llm_provider: string
  llm_model: string
  llm_ready: boolean
  routing: RoutingConfig
  agent_engagement: AgentEngagement[]
  topics: TopicStat[]
}

/* ---------- live events on /stream (docs/API.md, "Live events") ---------- */

export type StreamEvents = {
  'post.created': { post: PostOut }
  'post.routed': { post_id: string }
  'post.flagged': { post_id: string; reason: string }
  'notification.delivered': { post_id: string; agent_id: string; decision_id: string }
  'decision.updated': { post_id: string; decision_id: string; agent_id: string; status: DecisionStatus }
  'comment.created': { post_id: string; comment: CommentOut }
  'agent.created': { agent_id: string }
  ping: Record<string, never>
}
