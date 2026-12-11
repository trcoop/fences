import { useCallback, useMemo, useState } from 'react'
import { hintFor, hintMoves } from '../../engine/hints/hint'
import type { Hint, Placement } from '../../engine/hints/types'
import type { Mark, Puzzle } from '../../engine/puzzle'
import { cachedSolution } from '../game/solution'
import { hintStages } from './hintStages'

type State = { kind: 'closed' } | { kind: 'open'; hint: Hint; stage: number; key: number } | { kind: 'done' | 'none' | 'out' }

/**
 * The hint being shown and how far it is revealed. Any other change to the board
 * closes it (call `close`), so it never explains a position that is gone.
 */
export function useHint(puzzle: Puzzle, marks: Mark[], place: (ps: Placement[]) => void, pay: (sig: string) => boolean) {
  const [state, setState] = useState<State>({ kind: 'closed' })
  const stages = useMemo(() => (state.kind === 'open' ? hintStages(puzzle, state.hint) : []), [puzzle, state])

  const open = useCallback(
    (prefer?: 'cross') => {
      const hint = hintFor(puzzle, marks, cachedSolution(puzzle), true, prefer)
      if (!hint) return setState({ kind: 'none' })
      // The same step asked for again is the same hint.
      const sig = hint.moves.map((m) => `${m.edge}:${m.mark}`).sort().join()
      setState(pay(sig) ? { kind: 'open', hint, stage: 0, key: Date.now() } : { kind: 'out' })
    },
    [puzzle, marks, pay],
  )
  const show = useCallback(() => open(), [open])
  /** A hint opening by itself leans toward an x that unblocks the player. */
  const showAuto = useCallback(() => open('cross'), [open])

  const go = useCallback(
    (by: number) =>
      setState((s) => (s.kind === 'open' ? { ...s, stage: Math.max(0, Math.min(s.stage + by, stagesOf(puzzle, s.hint) - 1)) } : s)),
    [puzzle],
  )

  const apply = useCallback(() => {
    if (state.kind !== 'open') return
    place(hintMoves(state.hint))
    setState({ kind: 'done' })
  }, [state, place])

  const close = useCallback(() => setState((s) => (s.kind === 'closed' ? s : { kind: 'closed' })), [])

  return {
    state,
    stages,
    stage: state.kind === 'open' ? stages[state.stage] : null,
    /** Pan/zoom target: moves only when the player asks for a hint or steps through it. */
    focus: state.kind === 'open' ? { box: state.hint.focus, key: `${state.key}:${state.stage}` } : undefined,
    show,
    showAuto,
    next: useCallback(() => go(1), [go]),
    back: useCallback(() => go(-1), [go]),
    apply,
    close,
  }
}

const stagesOf = (p: Puzzle, h: Hint) => hintStages(p, h).length
