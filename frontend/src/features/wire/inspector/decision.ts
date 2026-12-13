import type { DecisionOut } from '@/lib/types'

/** Candidates that were considered but not notified (stopped at the judge or cut by the cap). */
export function isRejected(d: DecisionOut): boolean {
  return d.stage_reached !== 'notified'
}
