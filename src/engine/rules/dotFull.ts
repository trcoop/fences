import { CROSS, type Rule } from './types'
import { conflict, count4, openEdges } from './util'

export const dotFull: Rule = {
  id: 'dot-full',
  name: 'Dot has two lines',
  explain: 'The loop passes through a dot once: with two lines there already, its other edges are crosses.',
  level: 0,
  scope: 'dot',
  find(ctx, d) {
    const n = count4(ctx.m, ctx.g.dotEdges, d * 4)
    const lines = n & 7
    if (lines > 2) return conflict(this.id, [])
    if (lines < 2 || n < 8) return null
    return { ruleId: this.id, edges: openEdges(ctx.m, ctx.g.dotEdges, d * 4, CROSS), cells: [] }
  },
}
