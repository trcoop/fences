import { useCallback, useEffect, useMemo, useRef } from 'react'
import { autoCrosses, releaseAutos } from '../../engine/aids'
import * as h from '../../engine/history'
import type { GameState, Move } from '../../engine/history'
import type { Placement } from '../../engine/hints/types'
import type { Puzzle } from '../../engine/puzzle'

/** Same pace as the other aids: crosses appear once the tap has settled. */
export const AUTO_CROSS_DELAY = 1000

/** A tap this soon after an auto-cross landed on its edge was aimed at the blank edge: it wanted a cross, so it is dropped. */
export const CROSS_GRACE_MS = 400

type Update = (fn: (s: GameState) => GameState) => void

/**
 * Taps and hints with auto-cross: the marks go down at once; their crosses are added
 * to that same move a moment later. A pending tap is identified by its move, so
 * crosses never land after the board has moved on.
 */
export function useDelayedAutoCross(puzzle: Puzzle, enabled: boolean, update: Update) {
  const pending = useRef<{ move: Move; edges: number[]; timer: number } | null>(null)

  const crossedAt = useRef(new Map<number, number>())

  const amend = useCallback(
    (move: Move, edges: number[], skip = -1) =>
      update((s) => {
        const next = h.addAutos(s, move, edges.flatMap((e) => autoCrosses(puzzle, s.marks, e)).filter((e) => e !== skip))
        if (next !== s) {
          const now = performance.now()
          next.marks.forEach((m, e) => m !== s.marks[e] && crossedAt.current.set(e, now))
        }
        return next
      }),
    [puzzle, update],
  )

  const cancel = useCallback(() => {
    if (pending.current) clearTimeout(pending.current.timer)
    pending.current = null
  }, [])

  /** `skip`: an edge being tapped right now. It looked blank on screen, so it must not be crossed under the finger. */
  const flush = useCallback((skip = -1) => {
    const p = pending.current
    if (!p) return
    cancel()
    amend(p.move, p.edges, skip)
  }, [amend, cancel])

  /** Makes `change` the latest move, and schedules the crosses for the edges it set to a line. */
  const run = useCallback(
    (change: (s: GameState) => GameState, edges: (s: GameState) => number[]) => {
      const got: { move?: Move; edges: number[] } = { edges: [] }
      update((s) => {
        const next = releaseAutos(puzzle, change(s))
        if (next !== s) {
          got.move = next.past[next.past.length - 1]
          got.edges = edges(next).filter((e) => next.marks[e] === 1)
        }
        return next
      })
      const m = got.move
      if (!enabled || !m || !got.edges.length) return
      const mine = got.edges
      const timer = window.setTimeout(() => {
        pending.current = null
        amend(m, mine)
      }, AUTO_CROSS_DELAY)
      pending.current = { move: m, edges: mine, timer }
    },
    [puzzle, enabled, update, amend],
  )

  const tap = useCallback(
    (edge: number) => {
      const at = crossedAt.current.get(edge)
      if (at !== undefined && performance.now() - at < CROSS_GRACE_MS) return
      // A different edge: the earlier tap's crosses go in first. The same edge: start over.
      const p = pending.current
      if (p?.edges.length === 1 && p.edges[0] === edge) cancel()
      else flush(edge)
      run((s) => h.apply(s, edge), () => [edge])
    },
    [run, cancel, flush],
  )

  /** A hint's marks, as one move; crosses follow for any lines it drew. */
  const place = useCallback(
    (ps: Placement[]) => {
      flush()
      run((s) => h.place(s, ps), () => ps.map((p) => p.edge))
    },
    [run, flush],
  )

  useEffect(() => {
    if (!enabled) cancel()
  }, [enabled, cancel])
  useEffect(() => cancel, [cancel])

  return useMemo(() => ({ tap, place, flush, cancel }), [tap, place, flush, cancel])
}
