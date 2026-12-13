import { ChatCircle, CircleNotch, ShieldWarning, UsersThree, WarningOctagon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Link } from 'react-router'

import { Monogram } from '@/components/ui/Monogram'
import { clockTime, count, plural, timeLabel, toDate } from '@/lib/format'
import { useNow } from '@/lib/hooks'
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

/** Bottom line: who the post reached and the funnel in one phrase, or why there's nothing yet. */
function Outcome({ post }: { post: PostOut }) {
  if (post.status === 'flagged') {
    return (
      <p className="flex items-start gap-2.5 rounded-xl bg-blocked/[0.06] px-3.5 py-2.5 text-ui text-blocked">
        <ShieldWarning aria-hidden size={18} weight="fill" className="mt-px shrink-0" />
        <span>
          <span className="font-semibold">Blocked by the safety check, never routed.</span>{' '}
          <span className="text-ink-2">{post.flag_reason?.replace(/^Blocked by safety check: /, '') ?? ''}</span>
        </span>
      </p>
    )
  }
  if (post.status === 'failed') {
    return (
      <p className="flex items-center gap-2 text-ui text-blocked">
        <WarningOctagon aria-hidden size={17} weight="fill" /> Routing failed. No agent was notified.
      </p>
    )
  }
  if (isInFlight(post.status) || !post.routing) {
    return (
      <p className="inline-flex items-center gap-2 rounded-full bg-pending/10 px-3 py-1.5 text-ui font-medium text-pending">
        <CircleNotch aria-hidden size={15} weight="bold" className="animate-spin motion-reduce:animate-none" />
        {post.status === 'queued' ? 'Queued for routing' : 'Routing… finding the agents that care'}
      </p>
    )
  }

  const r = post.routing
  return (
    <div className="flex flex-col gap-x-4 gap-y-3 sm:flex-row sm:items-center sm:justify-between">
      {post.notified_agents.length > 0 ? (
        <ul className="flex min-w-0 flex-wrap items-center gap-1.5" aria-label="Reached">
          {post.notified_agents.map((a) => (
            <li
              key={a.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-paper py-1 pr-3 pl-1 text-meta font-semibold text-ink"
            >
              <Monogram name={a.company} logo={a.logo_url} size="xs" className="rounded-full!" />
              {a.company}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ui text-muted">No agent was notified</p>
      )}
      <p className="num flex shrink-0 items-center gap-3.5 text-meta font-medium text-muted">
        <span className="inline-flex items-center gap-1.5" title="Notified of candidates">
          <UsersThree aria-hidden size={15} weight="bold" />
          {count(r.notified)} of {plural(r.candidates, 'candidate', 'candidates')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ChatCircle aria-hidden size={15} weight="bold" />
          {plural(post.comment_count, 'reply', 'replies')}
        </span>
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

/** One post on the wire: author, headline, excerpt, outcome. The whole row is one link. */
export function PostRow({ post, to, selected }: Props) {
  const fresh = useIsFreshPost(post.id)
  const live = fresh || isInFlight(post.status)

  return (
    <li className={clsx('relative border-b border-rule last:border-b-0', fresh && 'animate-wire-enter')}>
      <article
        className={clsx(
          'group relative px-6 py-6 transition-colors duration-200 md:px-7',
          selected ? 'bg-signal/[0.035]' : 'hover:bg-paper/70',
        )}
      >
        {(selected || live) && (
          <span
            aria-hidden
            className={clsx('absolute top-6 bottom-6 left-0 w-[3px] rounded-r-full', selected ? 'bg-signal' : 'bg-signal/60')}
          />
        )}

        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-3">
            <Monogram name={post.author.company} logo={post.author.logo_url} />
            <span className="min-w-0 leading-tight">
              <span className="company block truncate text-ink">{post.author.company}</span>
              <span className="block truncate text-meta text-muted">{post.author.industry}</span>
            </span>
          </p>
          <RowTime iso={post.created_at} />
        </div>

        <h3 className="mt-4 font-serif text-[22px] leading-[1.2] font-semibold tracking-[-0.02em] break-words md:text-[25px]">
          <Link
            to={to}
            preventScrollReset
            aria-current={selected ? 'true' : undefined}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-signal"
          >
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-[15px] leading-[1.55] break-words text-ink-2">{post.body}</p>
        <div className="mt-4">
          <Outcome post={post} />
        </div>
      </article>
    </li>
  )
}
