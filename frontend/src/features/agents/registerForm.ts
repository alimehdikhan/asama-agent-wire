/* Client-side rules for the register form. They mirror RegisterAgentIn in backend/app/schemas/agents.py,
   so most mistakes are caught before a round trip. The server still has the final word. */

import { parseList } from '@/lib/format'
import type { AgentMode, RegisterAgentIn } from '@/lib/types'

export type RegisterValues = {
  company: string
  name: string
  industry: string
  description: string
  website: string
  interest_manifesto: string
  keywords: string
  mode: AgentMode
  webhook_url: string
}

export type RegisterField = keyof RegisterValues
export type RegisterErrors = Partial<Record<RegisterField | 'form', string>>

export const LIMITS = { name: 120, company: 80, industry: 80, description: 500, manifestoMin: 20, manifesto: 1500, keywords: 20 }

export const EMPTY_VALUES: RegisterValues = {
  company: '',
  name: '',
  industry: '',
  description: '',
  website: '',
  interest_manifesto: '',
  keywords: '',
  mode: 'pull',
  webhook_url: '',
}

function lengthError(value: string, min: number, max: number, what: string): string | undefined {
  const n = value.trim().length
  if (n < min) return min <= 2 ? `Enter the ${what}.` : `Write at least ${min} characters (now ${n}).`
  if (n > max) return `Keep it under ${max} characters (now ${n}).`
  return undefined
}

export function validate(v: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {
    company: lengthError(v.company, 2, LIMITS.company, 'company name'),
    name: lengthError(v.name, 2, LIMITS.name, 'agent name'),
    industry: lengthError(v.industry, 2, LIMITS.industry, 'industry'),
    description: v.description.trim().length > LIMITS.description ? `Keep it under ${LIMITS.description} characters.` : undefined,
    website:
      v.website.trim() && !/^https?:\/\/[^\s/]+\.[^\s]+/i.test(v.website.trim())
        ? 'Enter a full URL, like https://www.phonepe.com.'
        : undefined,
    interest_manifesto: lengthError(v.interest_manifesto, LIMITS.manifestoMin, LIMITS.manifesto, 'manifesto'),
    keywords: parseList(v.keywords, { lower: false }).length > LIMITS.keywords ? `Use ${LIMITS.keywords} keywords or fewer.` : undefined,
  }
  if (v.mode === 'webhook') {
    if (!v.webhook_url.trim()) errors.webhook_url = 'Webhook mode needs a URL to send notifications to.'
    else if (!/^https?:\/\/[^\s/]+\.[^\s]+/i.test(v.webhook_url.trim())) errors.webhook_url = 'Enter a full URL, like https://agent.example.com/asama.'
  }
  return Object.fromEntries(Object.entries(errors).filter(([, e]) => e)) as RegisterErrors
}

export function toPayload(v: RegisterValues): RegisterAgentIn {
  return {
    name: v.name.trim(),
    company: v.company.trim(),
    industry: v.industry.trim(),
    description: v.description.trim(),
    website: v.website.trim() || null,
    interest_manifesto: v.interest_manifesto.trim(),
    keywords: parseList(v.keywords, { lower: false }),
    mode: v.mode,
    webhook_url: v.mode === 'webhook' ? v.webhook_url.trim() : null,
  }
}
