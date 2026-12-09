import { cellEdges, dotEdges, edgeEnds, edgeInfo } from './board'
import { autoState, type GameState } from './history'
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
  for (const [cx, cy] of cellsBeside(w, h, edge)) {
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

/** Does a finished number or a full dot next to `edge` still call for a cross there? */
function justified(p: Puzzle, marks: Mark[], edge: number): boolean {
  const { width: w, height: h } = p
  const lines = (es: number[]) => es.filter((e) => marks[e] === 1).length
  return (
    cellsBeside(w, h, edge).some(([x, y]) => {
      const clue = p.clues[y * w + x]
      return clue != null && lines(cellEdges(w, h, x, y)) >= clue
    }) || edgeEnds(w, h, edge).some(([x, y]) => lines(dotEdges(w, h, x, y)) >= 2)
  )
}

function cellsBeside(w: number, h: number, edge: number): [number, number][] {
  const { dir, x, y } = edgeInfo(w, h, edge)
  const cells: [number, number][] = dir === 'h' ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]]
  return cells.filter(([cx, cy]) => cx >= 0 && cy >= 0 && cx < w && cy < h)
}

/**
 * After the latest move, if it stopped any edge being a line: clear the untouched
 * automatic crosses around it that nothing else calls for, as part of that move
 * (so undo brings them back).
 */
export function releaseAutos(p: Puzzle, s: GameState): GameState {
  const move = s.past[s.past.length - 1]
  const lost = move?.edges.filter((_, i) => move.from[i] === 1 && move.to[i] !== 1) ?? []
  if (!lost.length) return s
  const { width: w, height: h } = p
  const near = new Set<number>()
  for (const e of lost) {
    for (const [x, y] of cellsBeside(w, h, e)) cellEdges(w, h, x, y).forEach((n) => near.add(n))
    for (const [x, y] of edgeEnds(w, h, e)) dotEdges(w, h, x, y).forEach((n) => near.add(n))
  }
  const { auto } = autoState(s.past)
  const free = [...near].filter((e) => auto.has(e) && !s.locked?.[e] && !move.edges.includes(e) && s.marks[e] === 2 && !justified(p, s.marks, e))
  if (!free.length) return s
  const marks = s.marks.slice()
  for (const e of free) marks[e] = 0
  const amended = {
    ...move,
    edges: [...move.edges, ...free],
    from: [...move.from, ...free.map((): Mark => 2)],
    to: [...move.to, ...free.map((): Mark => 0)],
  }
  return { ...s, marks, past: [...s.past.slice(0, -1), amended] }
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
