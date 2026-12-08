import { linePieces } from './aids'
import { edgeEnds } from './board'
import type { Mark } from './puzzle'

/** Pieces with dots this close (in either direction) count as neighbours. */
const REACH = 2

/**
 * A colour (0..count-1) per edge, -1 where there is no line. Each separate line
 * piece gets one colour, different from the pieces near it, so two pieces that
 * look alike are never close enough to be mistaken for one. Pass the previous
 * result to keep colours steady as the player draws.
 */
export function pieceColors(w: number, h: number, marks: Mark[], count: number, previous?: number[]): number[] {
  const pieces = linePieces(w, h, marks).sort((a, b) => b.length - a.length)
  const dots = pieces.map((piece) => piece.flatMap((e) => edgeEnds(w, h, e)))
  const owner = new Map<string, number>()
  dots.forEach((list, i) => list.forEach(([x, y]) => owner.set(`${x},${y}`, i)))

  const chosen: number[] = []
  const used = new Array<number>(count).fill(0)
  const out = new Array<number>(marks.length).fill(-1)
  pieces.forEach((piece, i) => {
    const near = new Set<number>()
    for (const [x, y] of dots[i])
      for (let dx = -REACH; dx <= REACH; dx++)
        for (let dy = -REACH; dy <= REACH; dy++) {
          const j = owner.get(`${x + dx},${y + dy}`)
          if (j !== undefined && j < i) near.add(j)
        }
    const clashes = new Array<number>(count).fill(0)
    for (const j of near) clashes[chosen[j]]++

    const before = new Array<number>(count).fill(0)
    for (const e of piece) if (previous && previous[e] >= 0) before[previous[e]]++

    // Fewest clashes first, then the colour it already had, then the least used.
    let best = 0
    for (let c = 1; c < count; c++) {
      const diff = clashes[c] - clashes[best] || before[best] - before[c] || used[c] - used[best]
      if (diff < 0) best = c
    }
    chosen.push(best)
    used[best]++
    for (const e of piece) out[e] = best
  })
  return out
}
