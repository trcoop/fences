import { linePieces } from './aids'
import { edgeEnds } from './board'
import type { Mark } from './puzzle'

/** Pieces with dots this close (in either direction) count as neighbours. */
const REACH = 6
/** The cost of sharing a colour, by distance: each step closer outweighs several farther clashes. */
const WEIGHT = Array.from({ length: REACH + 1 }, (_, d) => 4 ** (REACH - Math.max(1, d)))
/** A piece keeps its old colour if that costs no more than this over the best: a far-off clash. */
const KEEP = WEIGHT[REACH - 1]

/**
 * A colour (0..count-1) per edge, -1 where there is no line. Each separate line
 * piece gets one colour, preferring one no nearby piece has, the closest pieces
 * mattering most. Pass the previous result to keep colours steady as the player draws.
 */
export function pieceColors(w: number, h: number, marks: Mark[], count: number, previous?: number[]): number[] {
  const pieces = linePieces(w, h, marks).sort((a, b) => b.length - a.length)
  const dots = pieces.map((piece) => piece.flatMap((e) => edgeEnds(w, h, e)))
  const owner = new Int32Array((w + 1) * (h + 1)).fill(-1)
  dots.forEach((list, i) => list.forEach(([x, y]) => (owner[y * (w + 1) + x] = i)))

  const chosen: number[] = []
  const used = new Array<number>(count).fill(0)
  const out = new Array<number>(marks.length).fill(-1)
  // Per earlier piece: how close it comes to the current one (REACH + 1 = not near).
  const nearest = new Uint8Array(pieces.length).fill(REACH + 1)
  const near: number[] = []
  pieces.forEach((piece, i) => {
    for (const [x, y] of dots[i])
      for (let b = Math.max(0, y - REACH); b <= Math.min(h, y + REACH); b++)
        for (let a = Math.max(0, x - REACH); a <= Math.min(w, x + REACH); a++) {
          const j = owner[b * (w + 1) + a]
          if (j < 0 || j >= i) continue
          const d = Math.max(Math.abs(a - x), Math.abs(b - y))
          if (d >= nearest[j]) continue
          if (nearest[j] > REACH) near.push(j)
          nearest[j] = d
        }
    const cost = new Array<number>(count).fill(0)
    for (const j of near) {
      cost[chosen[j]] += WEIGHT[nearest[j]]
      nearest[j] = REACH + 1
    }
    near.length = 0

    const before = new Array<number>(count).fill(0)
    for (const e of piece) if (previous && previous[e] >= 0) before[previous[e]]++

    // Least cost, then the least used colour...
    let best = 0
    for (let c = 1; c < count; c++) if ((cost[c] - cost[best] || used[c] - used[best]) < 0) best = c
    // ...but stay with the colour it mostly had when that is nearly as good.
    const had = before.indexOf(Math.max(...before))
    if (before[had] > 0 && cost[had] - cost[best] <= KEEP) best = had

    chosen.push(best)
    used[best]++
    for (const e of piece) out[e] = best
  })
  return out
}
