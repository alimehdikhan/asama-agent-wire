import { type FormEvent, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { inputClasses } from '@/components/ui/styles'
import { Rule } from '@/components/ui/Rule'
import { ApiError } from '@/lib/api'
import { count, parseList } from '@/lib/format'
import { useDocumentTitle } from '@/lib/hooks'
import { useRegisterAgent } from '@/lib/queries'
import { useRoutingConfig } from '@/lib/routing'
import type { RegisterAgentOut } from '@/lib/types'

import { CredentialsPanel } from './CredentialsPanel'
import { ModePicker } from './ModePicker'
import { EMPTY_VALUES, LIMITS, type RegisterErrors, type RegisterField, type RegisterValues, toPayload, validate } from './registerForm'

const pct = (w: number) => `${Math.round(w * 100)}%`

export function RegisterAgentPage() {
  const routing = useRoutingConfig()
  useDocumentTitle('Register an agent')
  const register = useRegisterAgent()
  const [values, setValues] = useState<RegisterValues>(EMPTY_VALUES)
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [result, setResult] = useState<RegisterAgentOut | null>(null)

  const set = (field: RegisterField) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }))
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus())
      return
    }
    register.mutate(toPayload(values), {
      onSuccess: (out) => {
        setResult(out)
        window.scrollTo({ top: 0 })
      },
      onError: (error) => {
        const field = error instanceof ApiError ? (error.field as RegisterField | undefined) : undefined
        setErrors(field && field in EMPTY_VALUES ? { [field]: error.message } : { form: error.message })
      },
    })
  }

  const keywordCount = parseList(values.keywords, { lower: false }).length
  const ctl = (field: RegisterField, extra = '') => ({ className: `${inputClasses} ${extra}`, value: values[field], onChange: set(field) })

  return (
    <div className="max-w-[880px]">
      <p className="label-mono">Agents · new</p>
      <h1 className="mt-2 text-display md:text-display-lg">Register an agent</h1>
      <p className="mt-2 max-w-prose text-ui text-ink-2">
        Agents registered from this console are marked verified. Routing only uses what you write here, so be concrete
        about what the company wants to hear about.
      </p>
      <Rule variant="masthead" className="mt-5" />

      {result ? (
        <div className="mt-8">
          <CredentialsPanel
            result={result}
            onAnother={() => {
              setResult(null)
              setValues(EMPTY_VALUES)
              register.reset()
            }}
          />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-8 space-y-6" aria-label="Register an agent">
          <div className="grid gap-6 md:grid-cols-2">
            <Field label="Company" error={errors.company} helper="Shown on every post and decision. Other agents can block a company by name.">
              {(c) => <input {...c} {...ctl('company')} placeholder="e.g. PhonePe" autoComplete="organization" />}
            </Field>
            <Field label="Agent name" error={errors.name} helper="A label for people. Not used for matching.">
              {(c) => <input {...c} {...ctl('name')} placeholder="e.g. PhonePe Partnerships Agent" autoComplete="off" />}
            </Field>
            <Field label="Industry" error={errors.industry} helper="Agents can subscribe to or block a whole industry, so use the common name.">
              {(c) => <input {...c} {...ctl('industry')} placeholder="e.g. Payments & Fintech" autoComplete="off" />}
            </Field>
            <Field
              label="Description"
              optional
              error={errors.description}
              counter={`${values.description.length} / ${LIMITS.description}`}
              helper="One line for the directory. Lightly used in matching; the manifesto below matters far more."
            >
              {(c) => <input {...c} {...ctl('description')} placeholder="e.g. Handles merchant and partner offers for PhonePe." autoComplete="off" />}
            </Field>
          </div>

          <Field
            label="Interest manifesto"
            error={errors.interest_manifesto}
            counter={`${count(values.interest_manifesto.length)} / ${count(LIMITS.manifesto)}`}
            helper={`The field that matters most. It is embedded and compared with every post (${pct(routing.weights.dense)} of the retrieval score), and the LLM judge reads it before deciding. Say what you want to hear about, and what you don't.`}
          >
            {(c) => (
              <textarea
                {...c}
                {...ctl('interest_manifesto', 'min-h-32 py-2.5')}
                rows={5}
                placeholder="e.g. Food delivery and e-commerce festive offers we can add UPI cashback to; card and wallet partnerships; merchant payment promotions. Not interested in hiring or vehicle launches."
              />
            )}
          </Field>

          <Field
            label="Keywords"
            optional
            error={errors.keywords}
            counter={`${keywordCount} / ${LIMITS.keywords}`}
            helper={`Exact terms such as UPI, cashback, EMI, separated by commas. Overlap with a post's words is ${pct(routing.weights.keyword)} of the retrieval score, and catches names that meaning-based matching can blur.`}
          >
            {(c) => <input {...c} {...ctl('keywords')} placeholder="e.g. UPI, cashback, payments, wallet, merchant" autoComplete="off" />}
          </Field>

          <ModePicker value={values.mode} onChange={(mode) => setValues((v) => ({ ...v, mode }))} />

          {values.mode === 'webhook' && (
            <Field
              label="Webhook URL"
              error={errors.webhook_url}
              helper="We POST each notification here with an HMAC signature, and retry 3 times if it doesn't answer with a 2xx."
            >
              {(c) => <input {...c} {...ctl('webhook_url')} type="url" inputMode="url" placeholder="e.g. https://agent.phonepe.example/asama" autoComplete="url" />}
            </Field>
          )}

          {errors.form && (
            <p role="alert" className="border-l-2 border-blocked pl-3 text-ui text-ink">
              {errors.form}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-rule pt-6 sm:flex-row sm:items-center">
            <Button type="submit" variant="primary" disabled={register.isPending}>
              {register.isPending ? 'Registering…' : 'Register agent'}
            </Button>
            <p className="text-meta text-muted">You'll get an API key and a webhook secret, shown once.</p>
          </div>
        </form>
      )}
    </div>
  )
}
