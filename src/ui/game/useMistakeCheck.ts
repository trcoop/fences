import { useCallback, useState } from 'react'
import { findMistakes } from '../../engine/aids'
import { cachedSolution } from './solution'
import type { Mark, Puzzle } from '../../engine/puzzle'

interface Result {
  /** The marks that were checked; the result is shown only while they are unchanged. */
  marks: Mark[]
  wrong: number[]
  message: string
  id: number
}

/** Check for mistakes on demand, against the puzzle's one solution. */
export function useMistakeCheck(puzzle: Puzzle, marks: Mark[], record: (correct: boolean, board: string) => void) {
  const [result, setResult] = useState<Result | null>(null)

  const check = useCallback(() => {
    const sol = cachedSolution(puzzle)
    if (!sol) return setResult({ marks, wrong: [], message: 'This puzzle can’t be checked', id: Date.now() })
    const wrong = findMistakes(marks, sol)
    record(wrong.length === 0, marks.join(''))
    const message =
      wrong.length === 0 ? 'No mistakes so far' : wrong.length === 1 ? '1 mark is wrong' : `${wrong.length} marks are wrong`
    setResult({ marks, wrong, message, id: Date.now() })
  }, [puzzle, marks, record])

  const current = result && result.marks === marks ? result : null
  return { check, wrong: current?.wrong ?? NONE, message: current && { text: current.message, id: current.id } }
}

const NONE: number[] = []
