import { useEffect, useState } from 'react'
import { levelOf, type Difficulty } from '../../engine/difficulty'
import { lessonOnOpen, markNoteSeen } from '../../lessons'

/** Whether the "learn these rules later" note shows for this puzzle, once per locked level. */
export function useLevelNote(difficulty?: Difficulty) {
  const level = difficulty ? levelOf(difficulty) : 0
  const [open, setOpen] = useState(() => lessonOnOpen(level) === 'note')
  useEffect(() => {
    if (open) markNoteSeen(level)
  }, [open, level])
  return { open, level, dismiss: () => setOpen(false) }
}
