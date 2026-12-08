import { getGrid } from './grid'
import type { Mark, Puzzle } from './puzzle'
import { LINE, type Ctx } from './rules/types'

/**
 * A rule context for any position (for example the player's board, for hints).
 * Line pieces are traced so piece ends know each other; branching dots are left alone.
 */
export function contextFor(p: Puzzle, marks: ArrayLike<Mark>): Ctx {
  const g = getGrid(p.width, p.height)
  const m = Uint8Array.from(marks as ArrayLike<number>)
  const deg = new Uint8Array(g.dots)
  let lines = 0
  for (let e = 0; e < g.edges; e++)
    if (m[e] === LINE) {
      lines++
      deg[g.edgeDots[2 * e]]++
      deg[g.edgeDots[2 * e + 1]]++
    }
  const end = new Int32Array(g.dots)
  const len = new Int32Array(g.dots)
  for (let d = 0; d < g.dots; d++) {
    if (deg[d] !== 1 || len[d]) continue
    let prevEdge = -1, cur = d, n = 0
    for (;;) {
      let next = -1
      for (let i = cur * 4; i < cur * 4 + 4; i++) {
        const e = g.dotEdges[i]
        if (e >= 0 && e !== prevEdge && m[e] === LINE) next = e
      }
      if (next < 0 || deg[cur] > 2) break
      n++
      prevEdge = next
      cur = g.edgeDots[2 * next] === cur ? g.edgeDots[2 * next + 1] : g.edgeDots[2 * next]
      if (deg[cur] !== 2) break
    }
    if (deg[cur] === 1 && cur !== d) {
      end[d] = cur
      end[cur] = d
      len[d] = len[cur] = n
    }
  }
  return { g, clue: Int8Array.from(p.clues, (c) => (c == null ? -1 : c)), m, deg, end, len, lines }
}
