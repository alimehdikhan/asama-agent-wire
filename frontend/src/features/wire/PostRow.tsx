import clsx from 'clsx'
import { Link } from 'react-router'

import { StatusTag } from '@/components/ui/Tag'
import { clockTime, count, plural, timeLabel, toDate } from '@/lib/format'
import { useNow } from '@/lib/hooks'
import { postStatus } from '@/lib/labels'
import { isInFlight } from '@/lib/queries'
import { useIsFreshPost } from '@/lib/sse'
import type { PostOut } from '@/lib/types'

const HOUR = 3_600_000

function RowTime({ iso }: { iso: string }) {
  const now = useNow()
  const recent = now - toDate(iso).getTime() < HOUR
  return (
    <time dateTime={iso} className="num shrink-0 text-meta text-muted">
      {recent ? `${clockTime(iso)} · ${timeLabel(iso, now)}` : timeLabel(iso, now)}
    </time>
  )
}

/** Bottom line: who was notified and the funnel in one phrase, or why there's nothing yet. */
function Outcome({ post }: { post: PostOut }) {
  if (post.status === 'flagged') {
    return (
      <p className="text-ui text-blocked">
        <span className="font-medium">Flagged, not routed.</span>{' '}
        <span className="text-ink-2">{post.flag_reason ?? 'Stopped by the safety check.'}</span>
      </p>
    )
  }
  if (post.status === 'failed') return <p className="text-ui text-blocked">Routing failed. No agent was notified.</p>
  if (isInFlight(post.status) || !post.routing) {
    return (
      <StatusTag tone="pending" pulse>
        {post.status === 'queued' ? 'Queued for routing' : 'Routing… finding the agents that care'}
      </StatusTag>
    )
  }

  const r = post.routing
  return (
    <div className="flex flex-col gap-x-4 gap-y-1.5 sm:flex-row sm:items-baseline sm:justify-between">
      {post.notified_agents.length > 0 ? (
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="text-ui text-signal-ink">Notified</span>
          {post.notified_agents.map((a) => (
            <span key={a.id} className="company text-ink">
              {a.company}
            </span>
          ))}
        </p>
      ) : (
        <p className="text-ui text-muted">No agent was notified</p>
      )}
      <p className="num shrink-0 text-meta text-muted">
        {count(r.notified)} of {plural(r.candidates, 'candidate', 'candidates')} · {plural(post.comment_count, 'reply', 'replies')}
      </p>
    </div>
  )
}

type Props = {
  post: PostOut
  /** Where the row's link goes: "?post=id" next to the inspector, "/posts/id" on smaller screens. */
  to: string
  selected: boolean
}

/** One post on the wire: slug line, headline, excerpt, outcome. The whole row is one link. */
export function PostRow({ post, to, selected }: Props) {
  const fresh = useIsFreshPost(post.id)
  const live = fresh || isInFlight(post.status)
  const status = postStatus[post.status]

  return (
    <li className={clsx('relative', fresh && 'animate-wire-enter')}>
      <article
        className={clsx(
          'group relative border-b border-rule py-4 pr-1 pl-4 transition-colors duration-150',
          selected ? 'bg-surface' : 'hover:bg-surface/60',
        )}
      >
        {/* The 2px left mark: signal while live and new, ink when selected, rule otherwise. */}
        <span
          aria-hidden
          className={clsx('absolute top-4 bottom-4 left-0 w-0.5', selected ? 'bg-ink' : live ? 'bg-signal' : 'bg-rule')}
        />
        {fresh && <span aria-hidden className="absolute top-4 bottom-4 left-0 w-0.5 animate-tick-fade bg-signal" />}

        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate text-meta">
            <span className="company text-ink">{post.author.company}</span>
            <span className="text-muted"> · {post.author.industry}</span>
          </p>
          <div className="flex shrink-0 items-baseline gap-3">
            {post.status === 'flagged' && <StatusTag tone={status.tone}>{status.label}</StatusTag>}
            <RowTime iso={post.created_at} />
          </div>
        </div>

        <h3 className="mt-1.5 text-headline break-words">
          <Link
            to={to}
            preventScrollReset
            aria-current={selected ? 'true' : undefined}
            className="decoration-rule-strong underline-offset-4 group-hover:underline after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink"
          >
            {post.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-body break-words text-ink-2">{post.body}</p>
        <div className="mt-3">
          <Outcome post={post} />
        </div>
      </article>
    </li>
  )
}
