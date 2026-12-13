import { useEffect, useState } from 'react'

/* Logos are only shown when the image is sharp enough (32px+). Tiny favicons look cheap when
   scaled up, so those companies get their colour mark instead. Results are cached per URL. */
const MIN_PX = 32
const verdicts = new Map<string, boolean>()

export function useSharpLogo(url: string | null | undefined): boolean {
  const [checked, setChecked] = useState<{ url: string; ok: boolean } | null>(null)

  useEffect(() => {
    if (!url || verdicts.has(url)) return
    let alive = true
    const img = new Image()
    const done = (ok: boolean) => {
      verdicts.set(url, ok)
      if (alive) setChecked({ url, ok })
    }
    img.onload = () => done(img.naturalWidth >= MIN_PX)
    img.onerror = () => done(false)
    img.src = url
    return () => {
      alive = false
    }
  }, [url])

  if (!url) return false
  return verdicts.get(url) ?? (checked?.url === url ? checked.ok : false)
}
