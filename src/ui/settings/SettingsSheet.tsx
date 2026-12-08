import { setSetting, type Settings } from '../../settings'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { Toggle } from '../components/Toggle'
import { useSettings } from './useSettings'

const ROWS: { key: keyof Settings; label: string; hint: string }[] = [
  { key: 'impossible', label: 'Highlight impossible states', hint: 'Judged from your marks only, never the answer' },
  { key: 'dimDone', label: 'Dim finished clues', hint: 'A clue with exactly its number of lines fades' },
  { key: 'overview', label: 'Show overview map', hint: 'While panning or zooming a large board; never takes taps' },
  { key: 'pieceColors', label: 'Colour separate line pieces', hint: 'Paused while a checkpoint is open' },
  { key: 'autoCross', label: 'Auto-cross finished clues and dots', hint: 'Undone together with the move that caused it' },
]

interface Props {
  onClose: () => void
  onTutorial: () => void
  /** In a game: restart the puzzle (undoable). */
  onRestart?: () => void
}

export function SettingsSheet({ onClose, onTutorial, onRestart }: Props) {
  const s = useSettings()
  return (
    <Sheet
      label="Settings"
      className="settings"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <h2>Settings</h2>
      <div className="toggles">
        {ROWS.map((r) => (
          <Toggle key={r.key} label={r.label} hint={r.hint} checked={s[r.key]} onChange={(on) => setSetting(r.key, on)} />
        ))}
      </div>
      <div className="settings-links">
        <button className="link-btn" onClick={onTutorial}>
          How to play
        </button>
        {onRestart && (
          <button
            className="link-btn danger"
            onClick={() => {
              onRestart()
              onClose()
            }}
          >
            Restart puzzle
          </button>
        )}
      </div>
    </Sheet>
  )
}
