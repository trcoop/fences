import { useEffect, useState } from 'react'
import { DIFFICULTY_LABEL, DIFFICULTIES, levelOf, type Difficulty } from '../../engine/difficulty'
import { lessonOnOpen, markNoteSeen } from '../../lessons'

/** Shown once per locked level, in the layout above the board (never over it). */
export function LevelNote({ difficulty }: { difficulty?: Difficulty }) {
  const level = difficulty ? levelOf(difficulty) : 0
  const [open, setOpen] = useState(() => lessonOnOpen(level) === 'note')
  useEffect(() => {
    if (open) markNoteSeen(level)
  }, [open, level])
  if (!open) return null
  return (
    <p className="level-note" role="status">
      <span>
        Finish the {DIFFICULTY_LABEL[DIFFICULTIES[level - 1]]} puzzles to learn the {DIFFICULTY_LABEL[DIFFICULTIES[level]]} rules
      </span>
      <button onClick={() => setOpen(false)} aria-label="Dismiss">
        ×
      </button>
    </p>
  )
}
