import { cellEdges, dotIndex, edgeCount, edgeEnds } from './board'
import type { Mark, Puzzle } from './puzzle'

export function cycleMark(m: Mark): Mark {
  return ((m + 1) % 3) as Mark
}

/** True when every clue is met and the lines form exactly one closed loop. */
export function isSolved(p: Puzzle, marks: Mark[]): boolean {
  const { width: w, height: h } = p
  if (marks.length !== edgeCount(w, h)) return false

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const clue = p.clues[y * w + x]
      if (clue == null) continue
      let n = 0
      for (const e of cellEdges(w, h, x, y)) if (marks[e] === 1) n++
      if (n !== clue) return false
    }
  }

  // Every dot has degree 0 or 2, and all line edges are connected.
  const dots = (w + 1) * (h + 1)
  const deg = new Uint8Array(dots)
  const adj: number[][] = Array.from({ length: dots }, () => [])
  let lines = 0
  let start = -1
  for (let e = 0; e < marks.length; e++) {
    if (marks[e] !== 1) continue
    lines++
    const [[ax, ay], [bx, by]] = edgeEnds(w, h, e)
    const a = dotIndex(w, ax, ay)
    const b = dotIndex(w, bx, by)
    deg[a]++
    deg[b]++
    adj[a].push(b)
    adj[b].push(a)
    start = a
  }
  if (lines === 0) return false
  for (let d = 0; d < dots; d++) if (deg[d] !== 0 && deg[d] !== 2) return false

  // Walk the loop from start; it must use every line edge.
  let prev = -1
  let cur = start
  let steps = 0
  do {
    const next = adj[cur][0] !== prev ? adj[cur][0] : adj[cur][1]
    prev = cur
    cur = next
    steps++
  } while (cur !== start && steps <= lines)
  return steps === lines
}
