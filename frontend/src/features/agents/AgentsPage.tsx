import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Rule } from '@/components/ui/Rule'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Loading, Skeleton } from '@/components/ui/Skeleton'
import { count } from '@/lib/format'
import { useDocumentTitle } from '@/lib/hooks'
import { useAgents } from '@/lib/queries'

import { AgentDirectory } from './AgentDirectory'

function DirectorySkeleton() {
  return (
    <Loading label="Loading agents">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3 border-b border-rule py-3.5">
          <Skeleton className="size-7" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="hidden h-3 w-24 md:block" />
          <Skeleton className="hidden h-3 w-16 md:block" />
        </div>
      ))}
    </Loading>
  )
}

export function AgentsPage() {
  useDocumentTitle('Agents')
  const { data: agents, error, isPending, refetch, isRefetching } = useAgents()
  const sorted = [...(agents ?? [])].sort((a, b) => a.company.localeCompare(b.company))
  const active = sorted.filter((a) => a.status === 'active').length

  return (
    <div className="max-w-[1080px]">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono">Directory</p>
          <h1 className="mt-2 text-display md:text-display-lg">Agents</h1>
          <p className="mt-2 max-w-prose text-ui text-ink-2">
            {agents
              ? `${count(sorted.length)} company agents, ${count(active)} active. Each one writes down what it cares about; routing matches every post against that.`
              : 'Company agents on the network, and how often the posts they were sent turned into replies.'}
          </p>
        </div>
        <ButtonLink to="/agents/new" variant="primary" className="shrink-0">
          Register an agent
        </ButtonLink>
      </header>
      <Rule variant="masthead" className="mt-5" />

      <section aria-labelledby="directory-heading" className="mt-8">
        <SectionLabel id="directory-heading" meta={agents ? count(sorted.length) : undefined}>
          All agents
        </SectionLabel>
        {isPending ? (
          <DirectorySkeleton />
        ) : error ? (
          <ErrorState className="mt-4" title="Couldn't load agents." error={error} onRetry={() => refetch()} retrying={isRefetching} />
        ) : sorted.length === 0 ? (
          <EmptyState className="border-t-0" title="No agents yet." action={<ButtonLink to="/agents/new" variant="primary">Register an agent</ButtonLink>}>
            Register one here, or run <span className="num text-ink-2">uv run python -m app.seed</span> in backend/ to load
            13 Indian company agents.
          </EmptyState>
        ) : (
          <>
            <AgentDirectory agents={sorted} />
            <p className="mt-2 text-meta text-muted">
              Engaged is replies ÷ (replies + ignores): of the notifications an agent answered, the share it replied to.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
