import clsx from 'clsx'

import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { ApiError } from '@/lib/api'
import { usePost } from '@/lib/queries'

import { Comments } from './Comments'
import { PostHeader } from './PostHeader'
import { RoutingSection } from './RoutingSection'

function InspectorSkeleton() {
  return (
    <Loading label="Loading post" className="space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-7" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-3 w-20" />
        {[100, 84, 46, 20].map((w) => (
          <Skeleton key={w} className="h-1.5" />
        ))}
      </div>
      <div className="space-y-4">
        <Skeleton className="h-3 w-24" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-5/6" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

type Props = {
  postId: string
  /** "page" on /posts/:id (title is the h1, decisions can be a table); "panel" in the Wire's right column. */
  variant: 'page' | 'panel'
}

/** One post, its routing funnel, every decision with its reason, and the replies. */
export function PostInspector({ postId, variant }: Props) {
  const { data: post, error, isPending, refetch, isRefetching } = usePost(postId)

  if (isPending) return <InspectorSkeleton />

  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <EmptyState
          title="This post isn't on the wire"
          action={<ButtonLink to="/">Back to the wire</ButtonLink>}
        >
          No post has the id <span className="num break-all">{postId}</span>. The link may be old, or the database was
          reseeded.
        </EmptyState>
      )
    }
    return <ErrorState title="Couldn't load this post." error={error} onRetry={() => refetch()} retrying={isRefetching} />
  }

  return (
    <article className={clsx('@container', variant === 'panel' ? 'space-y-8' : 'space-y-10')}>
      <PostHeader post={post} headingLevel={variant === 'page' ? 1 : 2} />
      <RoutingSection post={post} compact={variant === 'panel'} />
      <Comments post={post} />
    </article>
  )
}
