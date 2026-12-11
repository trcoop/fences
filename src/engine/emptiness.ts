import { getGrid } from './grid'

/**
 * Limit on empty areas, so a big board doesn't play like a small one with
 * spare room: cells the loop never touches (clue 0 with every clue given) that
 * join along sides, at most ZERO_CLUSTER_LIMIT in one group, so the loop runs
 * through every part of the board and no 3 × 3 is all 0s. Blank cells are not
 * limited: where the loop passes they still have to be worked out.
 */
export const ZERO_CLUSTER_LIMIT = 3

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
