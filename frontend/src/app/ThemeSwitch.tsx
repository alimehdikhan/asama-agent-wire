import { useState } from 'react'

type Theme = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'asama-theme'
const order: Theme[] = ['system', 'light', 'dark']
const label: Record<Theme, string> = { system: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' }

function readTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

function applyTheme(theme: Theme) {
  if (theme === 'system') {
    delete document.documentElement.dataset.theme
    localStorage.removeItem(STORAGE_KEY)
  } else {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(STORAGE_KEY, theme)
  }
}

/** Cycles system, light, dark. The choice is applied before first paint by a script in index.html. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(readTheme)

  function next() {
    const value = order[(order.indexOf(theme) + 1) % order.length]
    applyTheme(value)
    setTheme(value)
  }

  return (
    <button
      type="button"
      onClick={next}
      className="label-mono -mx-1 inline-flex min-h-8 items-center px-1 hover:text-ink"
      aria-label={`${label[theme]}. Switch theme.`}
    >
      {label[theme]}
    </button>
  )
}
