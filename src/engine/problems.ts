import { cellEdges, dotEdges, dotIndex, edgeEnds } from './board'
import type { Mark, Puzzle } from './puzzle'

/** Places where the player's own marks can't be part of any solution. */
export interface Problems {
  /** Clues with too many lines, or too many crosses to be met. */
  cells: number[]
  /** Dots with three or more lines, or a line with nowhere to go. */
  dots: number[]
  /** Edges of closed loops that can't be the answer (other lines exist, or a clue is unmet). */
  loop: number[]
}

/** Judged only from the marks, never against the solution. */
export function findProblems(p: Puzzle, marks: Mark[]): Problems {
  const { width: w, height: h } = p
  const cells: number[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const clue = p.clues[y * w + x]
      if (clue == null) continue
      let lines = 0, crosses = 0
      for (const e of cellEdges(w, h, x, y)) {
        if (marks[e] === 1) lines++
        else if (marks[e] === 2) crosses++
      }
      if (lines > clue || 4 - crosses < clue) cells.push(y * w + x)
    }

  const dots: number[] = []
  const adj = new Map<number, number[]>() // dot -> line edges
  for (let y = 0; y <= h; y++)
    for (let x = 0; x <= w; x++) {
      const es = dotEdges(w, h, x, y)
      const lines = es.filter((e) => marks[e] === 1)
      const open = es.filter((e) => marks[e] === 0).length
      if (lines.length >= 3 || (lines.length === 1 && open === 0)) dots.push(dotIndex(w, x, y))
      if (lines.length) adj.set(dotIndex(w, x, y), lines)
    }

  // Closed loops: line pieces where every dot has exactly two lines.
  const loop: number[] = []
  const seen = new Set<number>()
  const total = marks.filter((m) => m === 1).length
  for (let e = 0; e < marks.length; e++) {
    if (marks[e] !== 1 || seen.has(e)) continue
    const piece: number[] = []
    const stack = [e]
    let closed = true
    seen.add(e)
    while (stack.length) {
      const cur = stack.pop()!
      piece.push(cur)
      for (const [dx, dy] of edgeEnds(w, h, cur)) {
        const lines = adj.get(dotIndex(w, dx, dy))!
        if (lines.length !== 2) closed = false
        for (const n of lines) if (!seen.has(n)) (seen.add(n), stack.push(n))
      }
    }
    if (!closed) continue
    const unmet = p.clues.some((clue, c) => {
      if (clue == null) return false
      const x = c % w, y = Math.floor(c / w)
      return cellEdges(w, h, x, y).filter((ce) => marks[ce] === 1).length !== clue
    })
    if (piece.length < total || unmet) loop.push(...piece)
  }
  return { cells, dots, loop }
}
