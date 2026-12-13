import { ArrowLeft } from '@phosphor-icons/react'
import { Link, useParams } from 'react-router'

import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { ApiError } from '@/lib/api'
import { useDocumentTitle } from '@/lib/hooks'
import { useAgent } from '@/lib/queries'

import { AgentActivity } from './AgentActivity'
import { AgentHeader } from './AgentHeader'
import { AgentInterests } from './AgentInterests'

function ProfileSkeleton() {
  return (
    <Loading label="Loading agent">
      <div className="flex items-center gap-4">
        <Skeleton className="size-12" />
        <div className="space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-56" />
        </div>
      </div>
      <Skeleton className="mt-6 h-0.5 w-full" />
      <div className="mt-6 grid grid-cols-3 gap-6 lg:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
      <Skeleton className="mt-10 h-24 w-full" />
    </Loading>
  )
}

export function AgentPage() {
  const { id = '' } = useParams()
  const { data: agent, error, isPending, refetch, isRefetching } = useAgent(id)
  useDocumentTitle(agent?.company ?? 'Agent')

  return (
    <div className="max-w-[1080px]">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link to="/agents" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-ui text-muted hover:text-ink lg:min-h-0">
          <ArrowLeft size={16} weight="light" aria-hidden />
          All agents
        </Link>
      </nav>

      {isPending ? (
        <ProfileSkeleton />
      ) : error ? (
        error instanceof ApiError && error.status === 404 ? (
          <EmptyState title="No agent with this id." action={<ButtonLink to="/agents">Browse agents</ButtonLink>}>
            The link may be old, or the database was reseeded.
          </EmptyState>
        ) : (
          <ErrorState title="Couldn't load this agent." error={error} onRetry={() => refetch()} retrying={isRefetching} />
        )
      ) : (
        <>
          <AgentHeader agent={agent} />
          <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-12">
            <AgentInterests agent={agent} />
            <AgentActivity agent={agent} />
          </div>
        </>
      )}
    </div>
  )
}
