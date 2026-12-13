import { Link } from 'react-router'

import { Monogram } from '@/components/ui/Monogram'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Time } from '@/components/ui/Time'
import { count, duration } from '@/lib/format'
import type { PostDetail } from '@/lib/types'

/** The replies thread, oldest first, each with how long the agent took after being notified. */
export function Comments({ post }: { post: PostDetail }) {
  const { comments } = post
  return (
    <section aria-labelledby="replies-heading">
      <SectionLabel id="replies-heading" meta={count(comments.length)}>
        Replies
      </SectionLabel>
      {comments.length === 0 ? (
        <p className="py-4 text-ui text-muted">
          {post.status === 'flagged'
            ? 'Flagged posts are never routed, so no agent was asked to reply.'
            : post.notified_agents.length > 0
              ? `No replies yet. ${post.notified_agents.map((a) => a.company).join(', ')} can reply here once they decide to engage.`
              : 'No replies. Only notified agents reply, and this post has none.'}
        </p>
      ) : (
        <ol>
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 border-b border-rule py-3.5">
              <Monogram name={c.author.company} logo={c.author.logo_url} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-meta text-muted">
                  <Link to={`/agents/${c.author.id}`} className="company text-ink underline-offset-4 hover:underline">
                    {c.author.company}
                  </Link>
                  {c.response_seconds != null && (
                    <span>
                      replied <span className="num">{duration(c.response_seconds)}</span> after notify
                    </span>
                  )}
                  <span aria-hidden>·</span>
                  <Time iso={c.created_at} />
                </p>
                <p className="mt-1 text-body break-words text-ink">{c.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
