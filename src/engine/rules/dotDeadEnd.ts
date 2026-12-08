import { CROSS, type Rule } from './types'
import { count4, openEdges } from './util'

export const dotDeadEnd: Rule = {
  id: 'dot-dead-end',
  name: 'Dead end',
  explain: 'A line into this dot would have no way out, so the last open edge is a cross.',
  level: 0,
  scope: 'dot',
  find(ctx, d) {
    if (count4(ctx.m, ctx.g.dotEdges, d * 4) !== 8) return null // no lines, one unknown
    return { ruleId: this.id, edges: openEdges(ctx.m, ctx.g.dotEdges, d * 4, CROSS), cells: [] }
  },
}
