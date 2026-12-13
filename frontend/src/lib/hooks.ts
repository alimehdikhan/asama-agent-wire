/* Small browser hooks shared across features. */

import { useEffect, useSyncExternalStore } from 'react'

/** True while the media query matches, e.g. useMediaQuery('(min-width: 1280px)'). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/* One shared clock so every relative time ("2m") on screen ticks together, without one timer per row. */
const TICK_MS = 15_000
let now = Date.now()
const clockListeners = new Set<() => void>()
let timer: number | undefined

function subscribeClock(listener: () => void) {
  clockListeners.add(listener)
  if (timer === undefined) {
    now = Date.now() // the clock was stopped while nothing was on screen; catch up first
    timer = window.setInterval(() => {
      now = Date.now()
      clockListeners.forEach((l) => l())
    }, TICK_MS)
  }
  return () => {
    clockListeners.delete(listener)
    if (clockListeners.size === 0 && timer !== undefined) {
      window.clearInterval(timer)
      timer = undefined
    }
  }
}

/** The current time in ms, refreshed every 15 seconds. */
export function useNow(): number {
  return useSyncExternalStore(subscribeClock, () => now)
}

/** Sets the browser tab title: "Agents · Asama Agent Wire". */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · Asama Agent Wire` : 'Asama Agent Wire'
  }, [title])
}
