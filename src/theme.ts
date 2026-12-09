import { PREFIX, read, write } from './storage'

export type Theme = 'auto' | 'light' | 'dark'
export const THEMES: Theme[] = ['auto', 'light', 'dark']
const KEY = `${PREFIX}theme`

export function loadTheme(): Theme {
  const v = read(KEY)
  return v === 'light' || v === 'dark' ? v : 'auto'
}

const BAR_MEDIA = { '#f4f1ea': 'light', '#111214': 'dark' } as const

/** Auto leaves the device's choice to CSS; light and dark override it. */
export function applyTheme(t: Theme): void {
  const root = document.documentElement
  if (t === 'auto') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', t)
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    const which = BAR_MEDIA[m.getAttribute('content') as keyof typeof BAR_MEDIA]
    m.setAttribute('media', t === 'auto' ? `(prefers-color-scheme: ${which})` : which === t ? 'all' : 'not all')
  })
}

export function setTheme(t: Theme): void {
  write(KEY, t)
  applyTheme(t)
}
