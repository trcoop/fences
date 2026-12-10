import type { GameState } from './history'

/** Where a trial began: an edge of the first move made after checkpoint `level`. */
export interface CheckpointStart {
  edge: number
  level: number
}

/**
 * For each open checkpoint, the edges of the first move made after it (the
 * player's own: auto-crosses added to that move are left out). Derived from the
 * history, so undo, redo, revert and keep all follow.
 */
export function checkpointStarts({ past }: Pick<GameState, 'past'>): CheckpointStart[] {
  const open: (number[] | null)[] = []
  for (const m of past) {
    if (m.cp === 'push') open.push(null)
    else if (m.cp === 'pop') open.splice(open.length - (m.snaps?.length ?? 0))
    else if (open.length && !open[open.length - 1]) {
      const autos = new Set(m.autos)
      const own = m.edges.filter((e) => !autos.has(e))
      if (own.length) open[open.length - 1] = own
    }
  }
  return open.flatMap((edges, i) => (edges ?? []).map((edge) => ({ edge, level: i + 1 })))
}

/** The start of the latest checkpoint's trial: what a revert now would discard. */
export function revertStarts(s: Pick<GameState, 'past' | 'checkpoints'>): number[] {
  const top = s.checkpoints.length
  return checkpointStarts(s).filter((c) => c.level === top).map((c) => c.edge)
}
