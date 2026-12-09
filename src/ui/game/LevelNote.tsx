import { DIFFICULTY_LABEL, DIFFICULTIES } from '../../engine/difficulty'

/** In the layout above the board (never over it); see useLevelNote. */
export function LevelNote({ level, onDismiss }: { level: number; onDismiss: () => void }) {
  return (
    <p className="level-note" role="status">
      <span>
        Finish the {DIFFICULTY_LABEL[DIFFICULTIES[level - 1]]} puzzles to learn the {DIFFICULTY_LABEL[DIFFICULTIES[level]]} rules.
      </span>
      <button onClick={onDismiss} aria-label="Dismiss">
        ×
      </button>
    </p>
  )
}
