import { useCallback, useEffect, useState } from 'react'
import { findMistakes } from '../../engine/aids'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { cachedSolution } from './solution'

interface Result {
  /** The marks that were checked; the result stands only while they are unchanged. */
  marks: Mark[]
  correct: boolean | null
  /** Still announced (dismissing keeps the result). */
  shown: boolean
}

/** How long the verdict stays up before the usual buttons come back. */
const SHOWN_MS = 3000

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

  // The verdict takes the place of Lock, Checkpoint and the rest, so it steps aside by itself.
  useEffect(() => {
    if (!result?.shown) return
    const t = setTimeout(() => setResult((r) => r === result ? { ...r, shown: false } : r), SHOWN_MS)
    return () => clearTimeout(t)
  }, [result])

  return {
    check,
    result: result && result.marks === marks ? result : null,
    dismiss: useCallback(() => setResult((r) => r && { ...r, shown: false }), []),
  }
}
