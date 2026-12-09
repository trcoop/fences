import { useState } from 'react'
import { applyTheme, loadTheme, setTheme, THEMES, type Theme } from '../../theme'

const LABEL: Record<Theme, string> = { auto: 'Match device', light: 'Light', dark: 'Dark' }

export function ThemePicker() {
  const [theme, set] = useState<Theme>(loadTheme)
  const pick = (t: Theme) => (set(t), setTheme(t), applyTheme(t))
  return (
    <div className="theme-picker" role="radiogroup" aria-label="Appearance">
      <span className="theme-label">Appearance</span>
      <div className="theme-seg">
        {THEMES.map((t) => (
          <button key={t} role="radio" aria-checked={theme === t} className={theme === t ? 'on' : ''} onClick={() => pick(t)}>
            {LABEL[t]}
          </button>
        ))}
      </div>
    </div>
  )
}
