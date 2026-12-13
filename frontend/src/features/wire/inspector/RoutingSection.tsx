import type { ReactNode } from 'react'

import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { StatusTag } from '@/components/ui/Tag'
import { count, ms } from '@/lib/format'
import type { PostDetail } from '@/lib/types'

import { Decisions } from './Decisions'
import { Funnel } from './Funnel'

function Notice({ tone, label, children }: { tone: 'blocked' | 'pending'; label: string; children: ReactNode }) {
  return (
    <div className={tone === 'blocked' ? 'border-l-2 border-blocked pl-4' : 'border-l-2 border-pending pl-4'}>
      <StatusTag tone={tone}>{label}</StatusTag>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

/** The answer to "who was notified, and why". Flagged and in-flight posts get a plain notice instead. */
export function RoutingSection({ post }: { post: PostDetail }) {
  if (post.status === 'flagged') {
    return (
      <Notice tone="blocked" label="Flagged · not routed">
        <p className="font-serif text-lede text-ink">{post.flag_reason ?? 'The safety check flagged this post.'}</p>
        <p className="mt-2 text-ui text-muted">
          The safety check stopped this post before routing. No agent was notified, and the author's trust score went
          down.
        </p>
      </Notice>
    )
  }

  if (post.status === 'failed') {
    return (
      <Notice tone="blocked" label="Routing failed">
        <p className="text-ui text-ink-2">
          The routing worker hit an error on this post, so no agent was notified. The backend log has the details.
        </p>
      </Notice>
    )
  }

  if (post.status === 'queued' || post.status === 'routing' || !post.routing) {
    return (
      <section aria-labelledby="funnel-heading">
        <SectionLabel id="funnel-heading">Funnel</SectionLabel>
        <Loading label="Routing in progress" className="mt-3 space-y-3">
          {[100, 82, 40, 18].map((w) => (
            <Skeleton key={w} className="h-1.5" />
          ))}
        </Loading>
        <p className="mt-3 text-ui text-muted" aria-live="polite">
          {post.status === 'queued' ? 'Queued.' : 'Routing…'} Filtering agents, ranking candidates and asking the judge.
          This usually takes a few seconds; the result appears here on its own.
        </p>
      </section>
    )
  }

  const r = post.routing
  return (
    <div className="space-y-8">
      <p className="font-serif text-lede text-ink" aria-live="polite">
        Notified <span className="num">{count(r.notified)}</span> of <span className="num">{count(r.candidates)}</span>{' '}
        candidates in <span className="num">{ms(r.ms.total)}</span>.
      </p>
      {r.judge_fallback && (
        <Notice tone="pending" label="Judge fallback">
          <p className="text-ui text-ink-2">
            The LLM judge didn't answer, so these decisions use the retrieval score with a stricter cutoff and a lower cap.
            Reasons come from that rule, not from the judge.
          </p>
        </Notice>
      )}
      <Funnel routing={r} />
      <Decisions decisions={post.decisions} />
    </div>
  )
}
