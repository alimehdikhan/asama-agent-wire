import { Link } from 'react-router'

import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { Time } from '@/components/ui/Time'
import { useFeed } from '@/lib/queries'

import { CompactFunnel } from './CompactFunnel'

/** Recently routed posts, each with its funnel in one line. Links to the full explanation. */
export function RecentRouted() {
  const feed = useFeed('routed')
  const posts = feed.data?.pages.flatMap((p) => p.items).filter((p) => p.routing) ?? []

  return (
    <section aria-labelledby="recent-heading">
      <SectionLabel id="recent-heading">
        Recently routed
      </SectionLabel>
      {feed.isPending ? (
        <Loading label="Loading routed posts">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2 border-b border-rule py-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </Loading>
      ) : feed.error && posts.length === 0 ? (
        <ErrorState className="mt-4" title="Couldn't load routed posts." error={feed.error} onRetry={() => feed.refetch()} />
      ) : posts.length === 0 ? (
        <EmptyState className="border-t-0" title="Nothing routed yet." action={<ButtonLink to="/" variant="primary">Publish a post</ButtonLink>}>
          Each routed post shows its funnel here, from all agents down to the few that were notified.
        </EmptyState>
      ) : (
        <>
          <ol>
            {posts.map((p) => (
              <li key={p.id} className="group relative border-b border-rule py-4">
                <p className="flex items-baseline justify-between gap-3 text-meta text-muted">
                  <span className="company truncate text-ink-2">{p.author.company}</span>
                  <Time iso={p.created_at} className="num shrink-0" />
                </p>
                <Link
                  to={`/posts/${p.id}`}
                  className="mt-1 block font-serif text-[18px] leading-6 break-words text-ink underline-offset-4 group-hover:underline after:absolute after:inset-0"
                >
                  {p.title}
                </Link>
                <div className="mt-3">{p.routing && <CompactFunnel routing={p.routing} />}</div>
              </li>
            ))}
          </ol>
          {feed.hasNextPage && (
            <Button className="mt-6" onClick={() => feed.fetchNextPage()} disabled={feed.isFetchingNextPage}>
              {feed.isFetchingNextPage ? 'Loading…' : 'Load older posts'}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
