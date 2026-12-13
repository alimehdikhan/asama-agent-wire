import { Desktop, Moon, Sun } from '@phosphor-icons/react'
import { useState } from 'react'

type Theme = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'asama-theme'
const order: Theme[] = ['system', 'light', 'dark']
const label: Record<Theme, string> = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' }
const icon = { system: Desktop, light: Sun, dark: Moon }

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
      className="inline-flex min-h-8 items-center gap-2 px-1 text-meta font-medium text-muted hover:text-ink"
      aria-label={`${label[theme]}. Switch theme.`}
    >
      {(() => {
        const Icon = icon[theme]
        return <Icon aria-hidden size={15} weight="bold" />
      })()}
      {label[theme]}
    </button>
  )
}
