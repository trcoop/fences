import { getGrid } from './grid'
import type { Puzzle } from './puzzle'

/**
 * Limits on empty areas, so a big board doesn't play like a small one with
 * spare room:
 * - loop gap: the largest square of cells the loop never touches (all clue 0),
 *   up to 2 below side 20 (side = sqrt(width × height)), 3 below 40, then 4;
 * - clue blob: cells without a clue in any 3 × 3 window, at most CLUE_BLOB_LIMIT
 *   at every size, so every 3 × 3 patch keeps a few clues and no blank blob of
 *   any shape (an L, a ring, a 3 × 3 with a clued corner) forms.
 */
export function loopGapLimit(w: number, h: number): number {
  return 2 + Math.floor(Math.sqrt(w * h) / 20)
}

export const CLUE_BLOB_WINDOW = 3
export const CLUE_BLOB_LIMIT = 6

/** The most cells for which `empty` holds in any k × k window of the board. */
export function mostInWindow(w: number, h: number, k: number, empty: (cell: number) => boolean): number {
  // Summed-area table: sum[(y) * (w + 1) + x] counts empty cells above and left of (x, y).
  const sum = new Int32Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      sum[(y + 1) * (w + 1) + x + 1] = (empty(y * w + x) ? 1 : 0) + sum[y * (w + 1) + x + 1] + sum[(y + 1) * (w + 1) + x] - sum[y * (w + 1) + x]
  let best = 0
  for (let y = k; y <= h; y++)
    for (let x = k; x <= w; x++)
      best = Math.max(best, sum[y * (w + 1) + x] - sum[(y - k) * (w + 1) + x] - sum[y * (w + 1) + x - k] + sum[(y - k) * (w + 1) + x - k])
  return best
}

/** The most cells without a clue in any 3 × 3 window. */
export function clueBlob(p: Puzzle): number {
  return mostInWindow(p.width, p.height, CLUE_BLOB_WINDOW, (c) => p.clues[c] == null)
}

/** Whether some 3 × 3 window holding cell c has more than CLUE_BLOB_LIMIT cells without a clue. */
export function blobAround(w: number, h: number, c: number, clues: ArrayLike<number | null>): boolean {
  const k = CLUE_BLOB_WINDOW, cx = c % w, cy = Math.floor(c / w)
  for (let y0 = Math.max(0, cy - k + 1); y0 <= Math.min(cy, h - k); y0++)
    for (let x0 = Math.max(0, cx - k + 1); x0 <= Math.min(cx, w - k); x0++) {
      let n = 0
      for (let y = y0; y < y0 + k; y++) for (let x = x0; x < x0 + k; x++) if (clues[y * w + x] == null) n++
      if (n > CLUE_BLOB_LIMIT) return true
    }
  return false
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
