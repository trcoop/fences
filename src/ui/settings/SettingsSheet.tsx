import { setSetting, type Settings } from '../../settings'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { Toggle } from '../components/Toggle'
import { useSettings } from './useSettings'
import { StorageUse } from './StorageUse'
import { ThemePicker } from './ThemePicker'

const ROWS: { key: keyof Settings; label: string; hint: string }[] = [
  { key: 'impossible', label: 'Highlight impossible states', hint: 'Judged from your marks only, never the answer' },
  { key: 'dimDone', label: 'Dim finished clues', hint: 'A clue with exactly its number of lines fades' },
  { key: 'pieceColors', label: 'Colour separate line pieces', hint: 'Each connected piece gets its own colour' },
  { key: 'autoCross', label: 'Auto-cross finished clues and dots', hint: 'Also crosses around 0s. Crosses appear after a moment and undo with the move' },
]

interface Props {
  onClose: () => void
  onTutorial: () => void
  /** Open the rule guide. */
  onRules?: () => void
  /** Offered on the list when some of the player's own puzzles are solved. */
  clearSolved?: { count: number; onClear: () => void }
}

export function SettingsSheet({ onClose, onTutorial, onRules, clearSolved }: Props) {
  const s = useSettings()
  return (
    <Sheet
      label="Settings"
      className="settings"
      align="start"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <h2>Settings</h2>
      <ThemePicker />
      <div className="toggles">
        {ROWS.map((r) => (
          <Toggle key={r.key} label={r.label} hint={r.hint} checked={s[r.key]} onChange={(on) => setSetting(r.key, on)} />
        ))}
      </div>
      <div className="settings-links">
        <button className="link-btn" onClick={onTutorial}>
          How to play
        </button>
        {onRules && (
          <button className="link-btn" onClick={onRules}>
            Rule guide
          </button>
        )}
      </div>
      <StorageUse />
      {clearSolved && (
        <button className="soft-btn danger settings-clear" onClick={clearSolved.onClear}>
          Clear solved puzzles you made ({clearSolved.count})
        </button>
      )}
    </Sheet>
  )
}
