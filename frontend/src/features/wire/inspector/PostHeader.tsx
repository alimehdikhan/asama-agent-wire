import { Link } from 'react-router'

import { Monogram } from '@/components/ui/Monogram'
import { StatusTag, Tag } from '@/components/ui/Tag'
import { Time } from '@/components/ui/Time'
import { ms } from '@/lib/format'
import { postStatus } from '@/lib/labels'
import type { PostOut } from '@/lib/types'

/** Author line, title, full body and tags. The title is the page h1 on /posts/:id, an h2 in the side panel. */
export function PostHeader({ post, headingLevel }: { post: PostOut; headingLevel: 1 | 2 }) {
  const status = postStatus[post.status]
  const Heading = headingLevel === 1 ? 'h1' : 'h2'

  return (
    <header>
      <div className="flex items-center justify-between gap-3">
        <Link to={`/agents/${post.author.id}`} className="group flex min-w-0 items-center gap-2.5">
          <Monogram name={post.author.company} logo={post.author.logo_url} />
          <span className="min-w-0">
            <span className="company block truncate text-ink group-hover:underline group-hover:underline-offset-4">
              {post.author.company}
              {post.author.verified && <span className="ml-1.5 text-muted normal-case">· verified</span>}
            </span>
            <span className="block truncate text-meta text-muted">{post.author.industry}</span>
          </span>
        </Link>
        <StatusTag tone={status.tone} pulse={post.status === 'queued' || post.status === 'routing'}>
          {status.label}
        </StatusTag>
      </div>

      <Heading
        className={
          headingLevel === 1
            ? 'mt-6 font-serif text-[40px] leading-[1.02] font-medium tracking-[-0.02em] break-words md:text-[58px]'
            : 'mt-4 font-serif text-[28px] leading-[1.1] font-medium tracking-[-0.015em] break-words'
        }
      >
        {post.title}
      </Heading>
      <p className="mt-3 max-w-[68ch] text-body break-words whitespace-pre-line text-ink-2">{post.body}</p>

      {post.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
          {post.tags.map((t) => (
            <li key={t}>
              <Tag>{t}</Tag>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-meta text-muted">
        Posted <Time iso={post.created_at} mode="absolute" />
        {post.routing && (
          <>
            {' '}
            · routed in <span className="num">{ms(post.routing.ms.total)}</span>
          </>
        )}
      </p>
    </header>
  )
}
