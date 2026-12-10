import { getGrid } from './grid'
import type { Puzzle } from './puzzle'

/**
 * Limits on empty areas, so a big board doesn't play like a small one with
 * spare room:
 * - untouched cluster: cells the loop never touches (clue 0 with every clue
 *   given) that join along sides, at most ZERO_CLUSTER_LIMIT in one group;
 * - bare window: cells that tell the player little (no clue, or a 0) in any
 *   3 × 3 window, at most BARE_LIMIT, so every 3 × 3 patch keeps a few real
 *   clues and no blank or 0 blob of any shape forms.
 */
export const ZERO_CLUSTER_LIMIT = 3
export const BARE_WINDOW = 3
export const BARE_LIMIT = 5

/** A cell that tells the player little: no clue, or a 0. */
export const isBare = (clue: number | null | undefined) => clue == null || clue === 0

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

/** The most bare cells (no clue, or 0) in any 3 × 3 window. */
export function bareWindow(p: Puzzle): number {
  return mostInWindow(p.width, p.height, BARE_WINDOW, (c) => isBare(p.clues[c]))
}

/** Whether some 3 × 3 window holding cell c has more than BARE_LIMIT bare cells. */
export function bareAround(w: number, h: number, c: number, clues: ArrayLike<number | null>): boolean {
  const k = BARE_WINDOW, cx = c % w, cy = Math.floor(c / w)
  for (let y0 = Math.max(0, cy - k + 1); y0 <= Math.min(cy, h - k); y0++)
    for (let x0 = Math.max(0, cx - k + 1); x0 <= Math.min(cx, w - k); x0++) {
      let n = 0
      for (let y = y0; y < y0 + k; y++) for (let x = x0; x < x0 + k; x++) if (isBare(clues[y * w + x])) n++
      if (n > BARE_LIMIT) return true
    }
  return false
}

/** The size of the largest side-joined group of cells for which `pick` holds. */
export function largestCluster(w: number, h: number, pick: (cell: number) => boolean): number {
  const seen = new Uint8Array(w * h)
  const stack: number[] = []
  let best = 0
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !pick(s)) continue
    seen[s] = 1
    stack.push(s)
    let n = 0
    while (stack.length) {
      const c = stack.pop()!, x = c % w
      n++
      for (const d of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w])
        if (d >= 0 && d < w * h && !seen[d] && pick(d)) {
          seen[d] = 1
          stack.push(d)
        }
    }
    best = Math.max(best, n)
  }
  return best
}

/** The largest side-joined group of cells the solution loop (marks: 1 = line) never touches. */
export function untouchedCluster(w: number, h: number, marks: ArrayLike<number>): number {
  const g = getGrid(w, h)
  return largestCluster(w, h, (c) => {
    for (let i = 0; i < 4; i++) if (marks[g.cellEdges[c * 4 + i]] === 1) return false
    return true
  })
}
