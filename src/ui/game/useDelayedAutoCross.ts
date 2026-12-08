import { useCallback, useEffect, useMemo, useRef } from 'react'
import { autoCrosses, releaseAutos } from '../../engine/aids'
import * as h from '../../engine/history'
import type { GameState, Move } from '../../engine/history'
import type { Puzzle } from '../../engine/puzzle'

/** Same pace as the other aids: crosses appear once the tap has settled. */
export const AUTO_CROSS_DELAY = 1000

type Update = (fn: (s: GameState) => GameState) => void

/**
 * Taps with auto-cross: the tapped mark goes down at once; its crosses are added
 * to that same move a moment later. A pending tap is identified by its move, so
 * crosses never land after the board has moved on.
 */
export function useDelayedAutoCross(puzzle: Puzzle, enabled: boolean, update: Update) {
  const pending = useRef<{ move: Move; edge: number; timer: number } | null>(null)

  const amend = useCallback(
    (move: Move, edge: number) => update((s) => h.addAutos(s, move, autoCrosses(puzzle, s.marks, edge))),
    [puzzle, update],
  )

  const cancel = useCallback(() => {
    if (pending.current) clearTimeout(pending.current.timer)
    pending.current = null
  }, [])

  const flush = useCallback(() => {
    const p = pending.current
    if (!p) return
    cancel()
    amend(p.move, p.edge)
  }, [amend, cancel])

  const tap = useCallback(
    (edge: number) => {
      // A different edge: the earlier tap's crosses go in first. The same edge: start over.
      if (pending.current?.edge === edge) cancel()
      else flush()
      const got: { move?: Move } = {}
      update((s) => {
        const next = releaseAutos(puzzle, h.apply(s, edge))
        got.move = next.past[next.past.length - 1]
        return next
      })
      const m = got.move
      if (!enabled || !m) return
      const timer = window.setTimeout(() => {
        pending.current = null
        amend(m, edge)
      }, AUTO_CROSS_DELAY)
      pending.current = { move: m, edge, timer }
    },
    [puzzle, enabled, update, amend, cancel, flush],
  )

  useEffect(() => {
    if (!enabled) cancel()
  }, [enabled, cancel])
  useEffect(() => cancel, [cancel])

  return useMemo(() => ({ tap, flush, cancel }), [tap, flush, cancel])
}
