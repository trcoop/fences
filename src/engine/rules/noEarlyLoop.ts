import { CROSS, LINE, type Rule } from './types'
import { conclude, dotEdgesOf } from './util'

export const noEarlyLoop: Rule = {
  id: 'no-early-loop',
  name: 'No small loops',
  explain:
    'There is only one loop. Joining the two ends of this line piece would close a loop that leaves other lines or numbers out, so that edge is a cross.',
  level: 2,
  scope: 'dot',
  find(ctx, d) {
    if (ctx.deg[d] !== 1) return null
    const other = ctx.end[d]
    const g = ctx.g
    for (const e of dotEdgesOf(ctx, d)) {
      if (e < 0 || ctx.m[e] !== 0) continue
      const far = g.edgeDots[2 * e] === d ? g.edgeDots[2 * e + 1] : g.edgeDots[2 * e]
      if (far !== other) continue
      if (ctx.len[d] < ctx.lines || !closesWell(ctx, e)) return conclude(ctx, this.id, [], [[e, CROSS]])
      return null
    }
    return null
  },
}

/** Closing with `e` would hold every line; does it then meet every number? */
function closesWell(ctx: Parameters<Rule['find']>[0], e: number): boolean {
  const { g, clue, m } = ctx
  for (let c = 0; c < g.cells; c++) {
    if (clue[c] < 0) continue
    let n = 0
    for (let i = c * 4; i < c * 4 + 4; i++) {
      const ce = g.cellEdges[i]
      if (m[ce] === LINE || ce === e) n++
    }
    if (n !== clue[c]) return false
  }
  return true
}
