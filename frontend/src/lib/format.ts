/* Formatting helpers. Rules from docs/DESIGN.md "Copy voice":
   relative times under 1 hour ("2m"), absolute otherwise ("13 Dec, 14:02");
   scores with 2 decimals; amounts in ₹ with Indian grouping (₹1,00,000). */

const MINUTE = 60_000
const HOUR = 60 * MINUTE

const integer = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const dayMonth = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const dayMonthYear = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const clock = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const full = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'short',
})

export const EMPTY = '—'

/** Parse an API time. The API promises UTC; a time without an offset is read as UTC, not local time. */
export function toDate(value: string): Date {
  const iso = value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
  return new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`)
}

/** "14:02" */
export function clockTime(iso: string): string {
  return clock.format(toDate(iso))
}

/** "13 Dec, 14:02" (adds the year when it isn't the current one). */
export function absoluteTime(iso: string, now = Date.now()): string {
  const date = toDate(iso)
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return `${(sameYear ? dayMonth : dayMonthYear).format(date)}, ${clock.format(date)}`
}

/** "12s", "2m" under an hour; "13 Dec, 14:02" otherwise. */
export function timeLabel(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - toDate(iso).getTime())
  if (diff < MINUTE) return `${Math.max(1, Math.floor(diff / 1000))}s`
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`
  return absoluteTime(iso, now)
}

/** Full, unambiguous time for tooltips: "Sun, 13 Dec 2026, 14:02:11 IST". */
export function fullTime(iso: string): string {
  return full.format(toDate(iso))
}

/** Score with 2 decimals: 0.86. */
export function score(value: number | null | undefined): string {
  return value == null ? EMPTY : value.toFixed(2)
}

/** A 0..1 rate as a whole percentage: 0.312 -> "31%". */
export function percent(rate: number | null | undefined): string {
  return rate == null ? EMPTY : `${Math.round(rate * 100)}%`
}

/** Plain count with Indian grouping: 125000 -> "1,25,000". */
export function count(value: number | null | undefined): string {
  return value == null ? EMPTY : integer.format(value)
}

/** One decimal for averages: 7.25 -> "7.3". */
export function decimal(value: number | null | undefined, digits = 1): string {
  return value == null ? EMPTY : value.toFixed(digits)
}

/** Milliseconds: 142 -> "142 ms", 1842.4 -> "1,842 ms". */
/** Short duration: 840 ms, 2.2 s. */
export function seconds(value: number | null | undefined): string {
  if (value == null) return '—'
  return value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(1)} s`
}

export function ms(value: number | null | undefined): string {
  if (value == null) return EMPTY
  if (value > 0 && value < 1) return '<1 ms'
  return `${integer.format(Math.round(value))} ms`
}

/** Rupees with Indian grouping: 100000 -> "₹1,00,000". */
export function inr(value: number): string {
  return `₹${integer.format(value)}`
}

/** A duration in seconds: 40 -> "40s", 192 -> "3m 12s", 7500 -> "2h 5m". */
export function duration(seconds: number | null | undefined): string {
  if (seconds == null) return EMPTY
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s}s`
  if (s < 3600) {
    const rest = s % 60
    return rest ? `${Math.floor(s / 60)}m ${rest}s` : `${Math.floor(s / 60)}m`
  }
  const minutes = Math.floor((s % 3600) / 60)
  return minutes ? `${Math.floor(s / 3600)}h ${minutes}m` : `${Math.floor(s / 3600)}h`
}

/** "1 reply" / "2 replies". */
export function plural(n: number, one: string, many: string): string {
  return `${count(n)} ${n === 1 ? one : many}`
}

/** Masthead date line: "SUN 13 DEC 2026 · 14:02 IST". */
export function dateLine(now: Date): string {
  const day = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    .format(now)
    .replace(/,/g, '')
  const zone =
    new Intl.DateTimeFormat('en-IN', { timeZoneName: 'short' }).formatToParts(now).find((p) => p.type === 'timeZoneName')
      ?.value ?? ''
  return `${day} · ${clock.format(now)} ${zone}`.trim()
}

/** Two-letter initials for monograms: "HDFC Bank" -> "HB", "Swiggy" -> "SW". */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /^[a-z]/i.test(w)) // "QuickLoans 24x7" -> "QU", not "Q2"
  if (words.length === 0) return name.trim().slice(0, 2).toUpperCase() || '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

/** "diwali, food-delivery  offer" -> ["diwali", "food-delivery", "offer"] (deduped, lowercased). */
export function parseList(input: string, { lower = true } = {}): string[] {
  const items = input
    .split(/[,\n]/)
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean)
    .map((t) => (lower ? t.toLowerCase() : t))
  return [...new Set(items)]
}

/** Python's str(datetime) ("2026-12-13 17:49:38.87+00:00") to ISO-8601, so every browser parses it. */
export function toIso(value: string): string
export function toIso(value: string | null): string | null
export function toIso(value: string | null): string | null {
  return value == null ? null : value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
}
