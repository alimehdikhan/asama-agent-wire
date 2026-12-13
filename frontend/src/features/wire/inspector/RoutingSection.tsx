import { Scales, Timer } from '@phosphor-icons/react'
import type { ReactNode } from 'react'

import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { StatusTag } from '@/components/ui/Tag'
import { count, seconds } from '@/lib/format'
import type { PostDetail } from '@/lib/types'

import { Decisions } from './Decisions'
import { Funnel } from './Funnel'
import { RoutingMap } from './RoutingMap'

function Notice({ tone, label, children }: { tone: 'blocked' | 'pending'; label: string; children: ReactNode }) {
  return (
    <div className={tone === 'blocked' ? 'border-l-2 border-blocked pl-4' : 'border-l-2 border-pending pl-4'}>
      <StatusTag tone={tone}>{label}</StatusTag>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

/** The answer to "who was notified, and why". Flagged and in-flight posts get a plain notice instead. */
export function RoutingSection({ post, compact = false }: { post: PostDetail; compact?: boolean }) {
  if (post.status === 'flagged') {
    return (
      <Notice tone="blocked" label="Flagged · not routed">
        <p className="font-serif text-lede text-ink">{post.flag_reason ?? 'The safety check flagged this post.'}</p>
        <p className="mt-2 text-ui text-muted">
          Not sent to any agent. The author's trust score was lowered.
        </p>
      </Notice>
    )
  }

  if (post.status === 'failed') {
    return (
      <Notice tone="blocked" label="Routing failed">
        <p className="text-ui text-ink-2">
          Something went wrong while routing this post. No agent was notified.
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
          {post.status === 'queued' ? 'Queued…' : 'Routing…'}
        </p>
      </section>
    )
  }

  const r = post.routing
  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3" aria-live="polite">
          <p className="font-serif leading-none tracking-[-0.03em] text-ink">
            <span className="num text-[44px] font-bold text-signal-ink">{count(r.notified)}</span>
            <span className="num text-[26px] font-semibold text-muted"> / {count(r.candidates)}</span>
            <span className="mt-2 block text-ui font-medium tracking-normal text-muted">candidates reached</span>
          </p>
          <div className="flex flex-wrap gap-2 text-meta font-semibold text-ink-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5">
              <Timer aria-hidden size={14} weight="bold" /> {seconds(r.ms.total)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5">
              <Scales aria-hidden size={14} weight="bold" />
              {r.judge_provider === r.judge_model ? r.judge_provider : r.judge_model.replace(/^openai\//, '')}
            </span>
          </div>
        </div>
        <div className="mt-4">
          <RoutingMap key={post.id} post={post} decisions={post.decisions} compact={compact} />
        </div>
      </div>
      {r.judge_fallback && (
        <Notice tone="pending" label="Judge fallback">
          <p className="text-ui text-ink-2">
            The AI judge was unavailable, so this post was routed on match scores with a stricter cutoff.
          </p>
        </Notice>
      )}
      <Funnel routing={r} />
      <Decisions decisions={post.decisions} />
    </div>
  )
}
