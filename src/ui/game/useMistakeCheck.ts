import { useCallback, useState } from 'react'
import { findMistakes } from '../../engine/aids'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { cachedSolution } from './solution'

interface Result {
  /** The marks that were checked; the result stands only while they are unchanged. */
  marks: Mark[]
  correct: boolean | null
  /** Still announced (dismissing keeps the result, so Lock it in stays offered). */
  shown: boolean
}

/** Check on demand: says only whether everything marked agrees with the puzzle's one solution. */
export function useMistakeCheck(puzzle: Puzzle, marks: Mark[], record: (correct: boolean, board: string) => void) {
  const [result, setResult] = useState<Result | null>(null)

  const check = useCallback(
    (now: Mark[]) => {
      const sol = cachedSolution(puzzle)
      const correct = sol ? findMistakes(now, sol).length === 0 : null
      if (correct !== null) record(correct, now.join(''))
      setResult({ marks: now, correct, shown: true })
    },
    [puzzle, record],
  )

  return {
    check,
    result: result && result.marks === marks ? result : null,
    dismiss: useCallback(() => setResult((r) => r && { ...r, shown: false }), []),
  }
}
