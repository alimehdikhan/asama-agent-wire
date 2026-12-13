import { absoluteTime, fullTime, timeLabel } from '@/lib/format'
import { useNow } from '@/lib/hooks'

/** "2m" under an hour, "13 Dec, 14:02" after; the full time is in the tooltip. */
export function Time({ iso, mode = 'auto', className }: { iso: string; mode?: 'auto' | 'absolute'; className?: string }) {
  const now = useNow()
  return (
    <time dateTime={iso} title={fullTime(iso)} className={className ?? 'num'}>
      {mode === 'auto' ? timeLabel(iso, now) : absoluteTime(iso, now)}
    </time>
  )
}
