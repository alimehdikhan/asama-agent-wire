/* Typed fetch client. Every request to the backend goes through here. */

export const CONSOLE_TOKEN: string = import.meta.env.VITE_CONSOLE_TOKEN ?? 'dev-console-token'

const UNREACHABLE = "Couldn't reach the API. Check that the backend is running on port 8000, then retry."

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string
  /** For `invalid_input`: the request field the message is about ("interest_manifesto"), when known. */
  readonly field?: string

  constructor(status: number, code: string, message: string, requestId?: string, field?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
    this.field = field
  }
}

type ErrorBody = { error?: { code?: string; message?: string; request_id?: string } }

/* The backend reports validation errors as "field: message" (see backend/app/core/errors.py).
   Split them so forms can show the message next to the right field. */
function splitFieldMessage(message: string): { field?: string; message: string } {
  const match = /^([a-z_][\w.]*): (.+)$/i.exec(message)
  if (!match) return { message }
  const text = match[2].charAt(0).toUpperCase() + match[2].slice(1)
  return { field: match[1].split('.')[0], message: text.endsWith('.') ? text : `${text}.` }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Console-Token': CONSOLE_TOKEN,
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'network', UNREACHABLE)
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ErrorBody
    const error = body.error
    // No JSON error body on a 5xx means the dev proxy couldn't reach FastAPI at all.
    if (!error && response.status >= 500) throw new ApiError(response.status, 'network', UNREACHABLE)
    const raw = error?.message ?? `Request failed with status ${response.status}.`
    const { field, message } = error?.code === 'invalid_input' ? splitFieldMessage(raw) : { field: undefined, message: raw }
    throw new ApiError(response.status, error?.code ?? 'http_error', message, error?.request_id, field)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function postJson<T>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: 'POST', body: JSON.stringify(body) })
}
