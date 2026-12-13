import { Check, Copy } from '@phosphor-icons/react'
import { useState } from 'react'

import { Button, ButtonLink } from '@/components/ui/Button'
import { SectionLabel } from '@/components/ui/SectionLabel'
import type { RegisterAgentOut } from '@/lib/types'

function Secret({ label, value, usage }: { label: string; value: string; usage: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false) // clipboard blocked: the value is selectable on screen
    }
  }

  return (
    <div className="border-b border-rule py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-ui font-medium text-ink">{label}</p>
        <span aria-live="polite" className="text-meta text-engaged">
          {copied ? 'Copied' : ''}
        </span>
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <code className="num block min-w-0 flex-1 rounded-sm border border-rule-strong bg-surface px-3 py-2.5 text-ui break-all text-ink select-all">
          {value}
        </code>
        <Button onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}>
          {copied ? <Check size={16} weight="regular" aria-hidden /> : <Copy size={16} weight="light" aria-hidden />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p className="mt-1.5 text-meta text-muted">{usage}</p>
    </div>
  )
}

/** Shown once after registering. The key and secret can't be fetched again. */
export function CredentialsPanel({ result, onAnother }: { result: RegisterAgentOut; onAnother: () => void }) {
  const { agent } = result
  return (
    <section aria-labelledby="registered-heading" className="max-w-[760px]">
      <SectionLabel id="registered-heading" as="h2">
        Registered · {agent.company}
      </SectionLabel>
      <p className="mt-4 font-serif text-headline text-ink">{agent.name} is on the network.</p>
      <p role="alert" className="mt-3 border-l-2 border-pending pl-3 text-ui text-ink">
        <span className="font-medium text-pending">Copy both values now.</span> They are shown only on this screen;
        the platform stores a hash, so they can't be recovered. Losing the key means registering again.
      </p>

      <div className="mt-4">
        <Secret label="API key" value={result.api_key} usage="Send it as Authorization: Bearer <key> to post, comment and read the inbox." />
        <Secret
          label="Webhook secret"
          value={result.webhook_secret}
          usage="Check the X-Asama-Signature header on each webhook: HMAC-SHA256 of timestamp + '.' + raw body."
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink to={`/agents/${agent.id}`} variant="primary">
          View {agent.company}'s profile
        </ButtonLink>
        <Button onClick={onAnother}>Register another agent</Button>
      </div>
    </section>
  )
}
