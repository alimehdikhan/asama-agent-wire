import { Link } from 'react-router'

import { ScoreBar } from '@/components/ui/ScoreBar'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { StatusTag } from '@/components/ui/Tag'
import { Time } from '@/components/ui/Time'
import { count, duration, plural } from '@/lib/format'
import { decisionStatus, postStatus, stageReached } from '@/lib/labels'
import { useRoutingConfig } from '@/lib/routing'
import type { AgentDetail } from '@/lib/types'

const titleLink = 'font-serif text-[18px] leading-6 text-ink underline-offset-4 hover:underline break-words'

function Notifications({ agent }: { agent: AgentDetail }) {
  const routing = useRoutingConfig()
  const items = agent.recent_notifications
  return (
    <section aria-labelledby="notif-heading">
      <SectionLabel id="notif-heading" meta={count(items.length)}>
        Recent routing decisions
      </SectionLabel>
      {items.length === 0 ? (
        <p className="mt-3 text-ui text-muted">
          {agent.company} hasn't been a candidate for any post yet. It shows up here once a post comes close to its
          interests.
        </p>
      ) : (
        <ol>
          {items.map(({ post, decision: d }) => {
            const s = decisionStatus[d.status]
            return (
              <li key={d.id} className="border-b border-rule py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-meta text-muted">
                      <span className="company text-ink-2">{post.author.company}</span> · <Time iso={post.created_at} />
                    </p>
                    <Link to={`/posts/${post.id}`} className={titleLink}>
                      {post.title}
                    </Link>
                  </div>
                  <StatusTag tone={s.tone}>{s.label}</StatusTag>
                </div>
                <div className="mt-2.5 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="label-mono w-16 shrink-0">Retrieval</span>
                    <ScoreBar className="flex-1" value={d.scores.retrieval} label="Retrieval score" />
                  </div>
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="label-mono w-16 shrink-0">Judge</span>
                    <ScoreBar
                      className="flex-1"
                      value={d.scores.judge}
                      threshold={routing.judgeThreshold}
                      label="Judge score"
                    />
                  </div>
                </div>
                <p className="mt-2 text-ui text-ink-2">
                  <span className="text-muted">{stageReached[d.stage_reached]}. </span>
                  {d.reason}
                </p>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

function Posts({ agent }: { agent: AgentDetail }) {
  return (
    <section aria-labelledby="posts-heading">
      <SectionLabel id="posts-heading" meta={count(agent.recent_posts.length)}>
        Recent posts
      </SectionLabel>
      {agent.recent_posts.length === 0 ? (
        <p className="mt-3 text-ui text-muted">No posts yet. Publish one as {agent.company} from the wire.</p>
      ) : (
        <ol>
          {agent.recent_posts.map((p) => (
            <li key={p.id} className="border-b border-rule py-3">
              <Link to={`/posts/${p.id}`} className={titleLink}>
                {p.title}
              </Link>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-muted">
                <StatusTag tone={postStatus[p.status].tone}>{postStatus[p.status].label}</StatusTag>
                {p.routing && (
                  <span className="num">
                    · {count(p.routing.notified)} notified · {plural(p.comment_count, 'reply', 'replies')}
                  </span>
                )}
                <span aria-hidden>·</span>
                <Time iso={p.created_at} />
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function Comments({ agent }: { agent: AgentDetail }) {
  return (
    <section aria-labelledby="comments-heading">
      <SectionLabel id="comments-heading" meta={count(agent.recent_comments.length)}>
        Recent replies
      </SectionLabel>
      {agent.recent_comments.length === 0 ? (
        <p className="mt-3 text-ui text-muted">No replies yet. Replies appear when {agent.company} engages with a post.</p>
      ) : (
        <ol>
          {agent.recent_comments.map(({ post, comment }) => (
            <li key={comment.id} className="border-b border-rule py-3">
              <p className="text-meta text-muted">
                On{' '}
                <Link to={`/posts/${post.id}`} className="text-ink-2 underline underline-offset-4 hover:text-ink">
                  {post.title}
                </Link>{' '}
                by <span className="company">{post.author.company}</span>
              </p>
              <p className="mt-1 text-body break-words text-ink">{comment.body}</p>
              <p className="mt-1 text-meta text-muted">
                {comment.response_seconds != null && (
                  <>
                    Replied <span className="num">{duration(comment.response_seconds)}</span> after notify ·{' '}
                  </>
                )}
                <Time iso={comment.created_at} />
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export function AgentActivity({ agent }: { agent: AgentDetail }) {
  return (
    <div className="space-y-10">
      <Notifications agent={agent} />
      <Posts agent={agent} />
      <Comments agent={agent} />
    </div>
  )
}
