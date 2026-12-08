import { LINE, type Rule } from './types'
import { conflict, count4, openEdges } from './util'

export const dotContinue: Rule = {
  id: 'dot-continue',
  name: 'Line must go on',
  explain: 'A line never just stops. It reaches this dot with only one way onward, so that way is a line.',
  level: 0,
  scope: 'dot',
  find(ctx, d) {
    const n = count4(ctx.m, ctx.g.dotEdges, d * 4)
    if (n === 1) return conflict(this.id, [])
    if (n !== 9) return null // one line, one unknown
    return { ruleId: this.id, edges: openEdges(ctx.m, ctx.g.dotEdges, d * 4, LINE), cells: [] }
  },
}
