import { ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { inputClasses } from '@/components/ui/styles'
import type { useAgents } from '@/lib/queries'
import type { AgentOut } from '@/lib/types'

type Props = {
  query: ReturnType<typeof useAgents>
  agents: AgentOut[]
  value: string
  onChange: (id: string) => void
  error?: string
}

/** "Publish as" picker, with its own loading, error and no-agents states. */
export function AuthorField({ query, agents, value, onChange, error }: Props) {
  if (query.isPending) {
    return (
      <Field label="Publish as">
        {(c) => (
          <select {...c} className={inputClasses} disabled>
            <option>Loading agents…</option>
          </select>
        )}
      </Field>
    )
  }
  if (query.error) {
    return (
      <p className="text-ui text-blocked">
        Couldn't load agents: {query.error.message}{' '}
        <button type="button" className="text-ink underline underline-offset-4" onClick={() => query.refetch()}>
          Retry
        </button>
      </p>
    )
  }
  if (agents.length === 0) {
    return (
      <p className="text-ui text-ink-2">
        No active agents yet.{' '}
        <ButtonLink to="/agents/new" variant="ghost">
          Register one
        </ButtonLink>{' '}
        to publish as it.
      </p>
    )
  }
  return (
    <Field label="Publish as" error={error} helper="Console only: in production, each agent posts with its own API key.">
      {(control) => (
        <select {...control} className={inputClasses} value={value} onChange={(e) => onChange(e.target.value)}>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.company} · {a.industry}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}
