import { getGrid } from './grid'
import type { Puzzle } from './puzzle'

/**
 * Limits on empty areas, so a big board doesn't play like a small one with
 * spare room. Both are the side of the largest square allowed, and grow slowly
 * with the board (side = sqrt(width × height)):
 * - loop gap: cells the loop never touches (all clue 0), up to 2 below side 20,
 *   3 below 40, then 4;
 * - clue gap: cells without a clue, one more than the loop gap.
 */
export function loopGapLimit(w: number, h: number): number {
  return 2 + Math.floor(Math.sqrt(w * h) / 20)
}

export function clueGapLimit(w: number, h: number): number {
  return loopGapLimit(w, h) + 1
}

/** The largest square of cells for which `empty` holds: its side and top-left cell. */
export function findSquare(w: number, h: number, empty: (cell: number) => boolean): { side: number; x: number; y: number } {
  const row = new Int32Array(w + 1)
  const best = { side: 0, x: 0, y: 0 }
  for (let y = 0; y < h; y++) {
    let diag = 0
    for (let x = 0; x < w; x++) {
      const up = row[x + 1]
      const n = (row[x + 1] = empty(y * w + x) ? Math.min(diag, up, row[x]) + 1 : 0)
      diag = up
      if (n > best.side) [best.side, best.x, best.y] = [n, x - n + 1, y - n + 1]
    }
  }
  return best
}

export const largestSquare = (w: number, h: number, empty: (cell: number) => boolean) => findSquare(w, h, empty).side

/** Largest square the solution loop (marks: 1 = line) never touches. */
export function loopGap(w: number, h: number, marks: ArrayLike<number>): number {
  const g = getGrid(w, h)
  return largestSquare(w, h, (c) => {
    for (let i = 0; i < 4; i++) if (marks[g.cellEdges[c * 4 + i]] === 1) return false
    return true
  })
}

/** Largest square of cells without a clue. */
export function clueGap(p: Puzzle): number {
  return largestSquare(p.width, p.height, (c) => p.clues[c] == null)
}
