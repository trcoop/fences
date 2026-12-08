import { cellEdges, dotEdges, edgeEnds, edgeInfo } from './board'
import type { Mark, Puzzle } from './puzzle'
import { solveWith } from './solver'
import { uniqueSolutionWithin } from './solve'

/**
 * Auto-cross: after `edge` became a line, the empty edges around any clue next
 * to it that now has exactly its number of lines, and around either end dot
 * that now has two lines.
 */
export function autoCrosses(p: Puzzle, marks: Mark[], edge: number): number[] {
  if (marks[edge] !== 1) return []
  const { width: w, height: h } = p
  const groups: number[][] = []
  const { dir, x, y } = edgeInfo(w, h, edge)
  const cells = dir === 'h' ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]]
  for (const [cx, cy] of cells) {
    if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue
    const clue = p.clues[cy * w + cx]
    const es = cellEdges(w, h, cx, cy)
    if (clue != null && es.filter((e) => marks[e] === 1).length === clue) groups.push(es)
  }
  for (const [dx, dy] of edgeEnds(w, h, edge)) {
    const es = dotEdges(w, h, dx, dy)
    if (es.filter((e) => marks[e] === 1).length === 2) groups.push(es)
  }
  const out = new Set<number>()
  for (const es of groups) for (const e of es) if (marks[e] === 0) out.add(e)
  return [...out]
}

/** Line pieces: each connected group of line edges, ordered by their lowest edge. */
export function linePieces(w: number, h: number, marks: Mark[]): number[][] {
  const byDot = new Map<string, number[]>()
  marks.forEach((m, e) => {
    if (m !== 1) return
    for (const [x, y] of edgeEnds(w, h, e)) {
      const k = `${x},${y}`
      const list = byDot.get(k)
      if (list) list.push(e)
      else byDot.set(k, [e])
    }
  })
  const seen = new Set<number>()
  const pieces: number[][] = []
  marks.forEach((m, e) => {
    if (m !== 1 || seen.has(e)) return
    const piece: number[] = []
    const stack = [e]
    seen.add(e)
    while (stack.length) {
      const cur = stack.pop()!
      piece.push(cur)
      for (const [x, y] of edgeEnds(w, h, cur))
        for (const n of byDot.get(`${x},${y}`)!) if (!seen.has(n)) (seen.add(n), stack.push(n))
    }
    pieces.push(piece.sort((a, b) => a - b))
  })
  return pieces
}

/** The puzzle's only solution (line or x on every edge), or null if it can't be found quickly or isn't unique. */
export function solutionOf(p: Puzzle): Mark[] | null {
  const r = solveWith(p, { level: 3, lookLength: 8, lookCount: Infinity })
  if (r.solved) return Array.from(r.marks, (v) => (v === 1 ? 1 : 2)) as Mark[]
  return uniqueSolutionWithin(p, 200_000)
}

/** Marked edges that disagree with the solution (an empty edge is never a mistake). */
export function findMistakes(marks: Mark[], solution: Mark[]): number[] {
  const out: number[] = []
  marks.forEach((m, e) => m !== 0 && m !== solution[e] && out.push(e))
  return out
}

/**
 * Is clue cell `c` finished (for dimming)? It has exactly its number of lines;
 * a 0 counts only once all four sides are crossed.
 */
export function clueFinished(p: Puzzle, marks: Mark[], c: number): boolean {
  const clue = p.clues[c]
  if (clue == null) return false
  const es = cellEdges(p.width, p.height, c % p.width, Math.floor(c / p.width))
  if (clue === 0) return es.every((e) => marks[e] === 2)
  return es.filter((e) => marks[e] === 1).length === clue
}
