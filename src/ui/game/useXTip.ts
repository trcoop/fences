import { useEffect, useMemo, useState } from 'react'
import { levelOf } from '../../engine/difficulty'
import { findXNudge, followNudge, nudgeAt, type XNudge } from '../../engine/hints/xNudge'
import type { Mark, Puzzle } from '../../engine/puzzle'
import type { HintMarks } from '../board/HintLayer'
import { autoHintsOff, markXTipSeen, xTipSeen } from '../../settings'
import { wantsXTip } from '../../xTip'
import { cachedSolution } from './solution'

export type XTipView =
  | { kind: 'x'; index: number; total: number; why: string; half: boolean }
  | { kind: 'line'; why: string }
  | { kind: 'done' }
  | { kind: 'mistake'; clue: boolean }
  | { kind: 'generic' }

/**
 * The one-time x tip, for a player drawing lots of lines and hardly any x's (see wantsXTip): a short chain
 * on their own board (x's that make a line forced), shown at most once ever.
 * It follows their taps, and goes when dismissed or once the chain is done and they play on.
 */
export function useXTip(puzzle: Puzzle, marks: Mark[]) {
  const [nudge, setNudge] = useState<XNudge | null>(null)
  const [finished, setFinished] = useState(false)
  const level = puzzle.difficulty ? levelOf(puzzle.difficulty) : 4

  useEffect(() => {
    if (finished) return setNudge(null) // the move after "Nice!" closes it
    setNudge((n) => {
      if (n) return followNudge(puzzle, marks, n, cachedSolution(puzzle), level)
      if (!wantsXTip(marks, xTipSeen(), !autoHintsOff())) return null
      markXTipSeen()
      return findXNudge(puzzle, marks, cachedSolution(puzzle), level)
    })
  }, [puzzle, marks, level]) // eslint-disable-line react-hooks/exhaustive-deps

  const at = nudge?.kind === 'chain' ? nudgeAt(nudge, marks) : null
  useEffect(() => setFinished(at?.phase === 'done'), [at?.phase])

  const view: XTipView | null = !nudge
    ? null
    : nudge.kind === 'mistake'
      ? { kind: 'mistake', clue: nudge.cells.length > 0 }
      : nudge.kind === 'generic' || !at
        ? { kind: 'generic' }
        : at.phase === 'done'
          ? { kind: 'done' }
          : at.phase === 'line'
            ? { kind: 'line', why: at.step.why }
            : { kind: 'x', index: at.index, total: nudge.kind === 'chain' ? nudge.steps.length : 0, why: at.step.why, half: marks[at.step.edge] === 1 }

  const step = at && at.phase !== 'done' ? at.step : null
  const board: HintMarks | undefined = useMemo(() => {
    if (nudge?.kind === 'mistake') return { cells: nudge.cells, dots: nudge.dots }
    return step ? { cells: step.cells, dots: step.dots, pulse: [step.edge] } : undefined
  }, [nudge, step])

  return { open: view !== null, view, board, dismiss: () => setNudge(null) }
}
