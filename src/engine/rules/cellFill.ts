import { LINE, type Rule } from './types'
import { conflict, count4, openEdges } from './util'

export const cellFill: Rule = {
  id: 'cell-fill',
  name: 'Every side needed',
  explain: 'This number needs every side that is still open, so they are all lines.',
  level: 0,
  scope: 'cell',
  find(ctx, c) {
    const clue = ctx.clue[c]
    if (clue < 0) return null
    const n = count4(ctx.m, ctx.g.cellEdges, c * 4)
    const lines = n & 7, unknown = n >> 3
    if (lines + unknown < clue) return conflict(this.id, [c])
    if (unknown === 0 || lines + unknown > clue) return null
    return { ruleId: this.id, edges: openEdges(ctx.m, ctx.g.cellEdges, c * 4, LINE), cells: [c] }
  },
}
