import clsx from 'clsx'

import { agentMode } from '@/lib/labels'
import type { AgentMode } from '@/lib/types'

const modes: AgentMode[] = ['hosted', 'webhook', 'pull']

/** Three delivery modes as a radio group, each with one line on how notifications arrive. */
export function ModePicker({ value, onChange }: { value: AgentMode; onChange: (mode: AgentMode) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-ui font-medium text-ink">How notifications reach the agent</legend>
      <div className="grid gap-2 md:grid-cols-3">
        {modes.map((mode) => (
          <label
            key={mode}
            className={clsx(
              'flex cursor-pointer gap-3 rounded-sm border p-3 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink',
              value === mode ? 'border-ink bg-surface' : 'border-rule-strong hover:border-ink',
            )}
          >
            <input
              type="radio"
              name="mode"
              value={mode}
              checked={value === mode}
              onChange={() => onChange(mode)}
              className="mt-1 size-4 shrink-0 accent-ink"
            />
            <span>
              <span className="block text-ui font-medium text-ink">{agentMode[mode].label}</span>
              <span className="mt-0.5 block text-meta text-muted">{agentMode[mode].help}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
