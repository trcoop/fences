import { CROSS, type Rule } from './types'
import { conflict, count4, openEdges } from './util'

export const cellDone: Rule = {
  id: 'cell-done',
  name: 'Number complete',
  explain: 'This number already has that many lines around it, so its other sides are crosses.',
  level: 0,
  scope: 'cell',
  find(ctx, c) {
    const clue = ctx.clue[c]
    if (clue < 0) return null
    const n = count4(ctx.m, ctx.g.cellEdges, c * 4)
    const lines = n & 7
    if (lines > clue) return conflict(this.id, [c])
    if (lines < clue || n < 8) return null
    return { ruleId: this.id, edges: openEdges(ctx.m, ctx.g.cellEdges, c * 4, CROSS), cells: [c] }
  },
}
