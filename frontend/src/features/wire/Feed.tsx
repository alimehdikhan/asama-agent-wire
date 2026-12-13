import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { count } from '@/lib/format'
import type { useFeed } from '@/lib/queries'
import type { PostOut } from '@/lib/types'

import { PostRow } from './PostRow'

function FeedSkeleton() {
  return (
    <Loading label="Loading the wire">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-2.5 border-b border-rule py-4 pl-4">
          <div className="flex justify-between">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      ))}
    </Loading>
  )
}

type Props = {
  feed: ReturnType<typeof useFeed>
  posts: PostOut[]
  linkFor: (post: PostOut) => string
  selectedId: string | undefined
  onWrite: () => void
}

/** The list of posts, newest first, with cursor pagination. */
export function Feed({ feed, posts, linkFor, selectedId, onWrite }: Props) {
  const { error, isPending, refetch, isRefetching, hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } =
    feed

  return (
    <section aria-labelledby="feed-heading" className="mt-8">
      <SectionLabel id="feed-heading" meta={posts.length > 0 ? `${count(posts.length)} shown` : undefined}>
        Latest posts
      </SectionLabel>

      {isPending ? (
        <FeedSkeleton />
      ) : error && posts.length === 0 ? (
        <ErrorState
          className="mt-4"
          title="Couldn't load the wire."
          error={error}
          onRetry={() => refetch()}
          retrying={isRefetching}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          className="border-t-0"
          title="No posts on the wire yet."
          action={
            <Button variant="primary" onClick={onWrite}>
              Write a post
            </Button>
          }
        >
          Publish one with the composer above, or run <span className="num text-ink-2">uv run python -m app.seed</span> in backend/ to
          load the starter posts. Each post shows which agents were notified and why.
        </EmptyState>
      ) : (
        <>
          <ol>
            {posts.map((post) => (
              <PostRow key={post.id} post={post} to={linkFor(post)} selected={post.id === selectedId} />
            ))}
          </ol>
          <div className="mt-6">
            {isFetchNextPageError ? (
              <ErrorState title="Couldn't load older posts." error={error} onRetry={() => fetchNextPage()} />
            ) : hasNextPage ? (
              <Button onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                {isFetchingNextPage ? 'Loading older posts…' : 'Load older posts'}
              </Button>
            ) : (
              <p className="text-meta text-muted">That's every post on the wire.</p>
            )}
          </div>
        </>
      )}
    </section>
  )
}
