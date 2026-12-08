import { CROSS, LINE, UNKNOWN, type Ctx } from '../rules/index'
import type { Placement } from './types'

/**
 * Unmarked edges the loop can no longer use, which players often leave blank:
 * hints treat them as crosses. The loop is one cycle of not-crossed edges, so
 * it can't use a bridge (an edge on no cycle), and once it has lines in one part
 * of what is left, it can't visit another. A part without lines is left alone
 * while some number could still want a line from it.
 */
export function sealedEdges(ctx: Ctx): Placement[] {
  const { g, m, clue } = ctx
  const across = (e: number, d: number) => (g.edgeDots[2 * e] === d ? g.edgeDots[2 * e + 1] : g.edgeDots[2 * e])
  const usable = (d: number) => {
    const out: number[] = []
    for (let i = d * 4; i < d * 4 + 4; i++) {
      const e = g.dotEdges[i]
      if (e >= 0 && m[e] !== CROSS) out.push(e)
    }
    return out
  }

  // Bridges, by depth-first search.
  const seen = new Int32Array(g.dots)
  const low = new Int32Array(g.dots)
  const bridge = new Uint8Array(g.edges)
  let clock = 0
  const visit = (d: number, from: number) => {
    seen[d] = low[d] = ++clock
    for (const e of usable(d)) {
      if (e === from) continue
      const n = across(e, d)
      if (!seen[n]) {
        visit(n, e)
        low[d] = Math.min(low[d], low[n])
        if (low[n] > seen[d]) bridge[e] = 1
      } else low[d] = Math.min(low[d], seen[n])
    }
  }
  for (let d = 0; d < g.dots; d++) if (!seen[d]) visit(d, -1)

  const sealed = new Uint8Array(g.edges)
  for (let e = 0; e < g.edges; e++) if (bridge[e] && m[e] === UNKNOWN) sealed[e] = 1

  // The parts left without the bridges.
  const needs = (c: number) => {
    if (c < 0 || clue[c] < 0) return false
    let lines = 0
    for (let i = c * 4; i < c * 4 + 4; i++) if (m[g.cellEdges[i]] === LINE) lines++
    return lines < clue[c]
  }
  const done = new Uint8Array(g.dots)
  for (let start = 0; ctx.lines > 0 && start < g.dots; start++) {
    if (done[start]) continue
    done[start] = 1
    const stack = [start]
    const part: number[] = []
    let wanted = false
    while (stack.length) {
      const d = stack.pop()!
      for (const e of usable(d)) {
        if (bridge[e]) continue
        part.push(e)
        if (m[e] === LINE || needs(g.edgeCells[2 * e]) || needs(g.edgeCells[2 * e + 1])) wanted = true
        const n = across(e, d)
        if (!done[n]) (done[n] = 1), stack.push(n)
      }
    }
    if (!wanted) for (const e of part) sealed[e] = 1
  }

  const out: Placement[] = []
  sealed.forEach((s, edge) => s && out.push({ edge, mark: CROSS }))
  return out
}
