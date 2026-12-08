import { getGrid } from './grid'
import type { GameState } from './history'
import type { Mark, Puzzle } from './puzzle'

/** Every edge around a 0 clue. */
export function zeroEdges(p: Puzzle): Set<number> {
  const g = getGrid(p.width, p.height)
  const out = new Set<number>()
  p.clues.forEach((c, i) => {
    if (c === 0) for (let k = i * 4; k < i * 4 + 4; k++) out.add(g.cellEdges[k])
  })
  return out
}

/**
 * Auto-cross for 0s: crosses every empty edge around a 0, in the marks and in
 * any checkpoints, without an undo step (it is not a player move). Lines stay.
 */
export function crossZeros(p: Puzzle, s: GameState): GameState {
  const zeros = zeroEdges(p)
  const fill = (marks: Mark[]) => {
    let out: Mark[] | null = null
    for (const e of zeros) if (marks[e] === 0) (out ??= marks.slice())[e] = 2
    return out ?? marks
  }
  const marks = fill(s.marks)
  const checkpoints = s.checkpoints.map(fill)
  if (marks === s.marks && checkpoints.every((c, i) => c === s.checkpoints[i])) return s
  return { ...s, marks, checkpoints }
}

/** Has the player marked anything? Crosses around 0s don't count (auto-cross places them). */
export function hasPlayerMarks(p: Puzzle, marks: Mark[]): boolean {
  const zeros = zeroEdges(p)
  return marks.some((m, e) => m === 1 || (m === 2 && !zeros.has(e)))
}
