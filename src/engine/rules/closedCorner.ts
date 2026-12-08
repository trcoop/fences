import { CROSS, LINE, type Rule } from './types'
import { conclude, corner, markOf } from './util'

/** Both outside edges at a corner are crosses: the cell's two edges there are both lines or both crosses. */
export const closedCorner: Rule = {
  id: 'closed-corner',
  name: 'Closed corner',
  explain:
    'At this corner the loop cannot leave the cell, so it turns through both sides or neither. A 1 cannot use two sides, so both are crosses; a 3 cannot skip two, so both are lines.',
  level: 1,
  scope: 'cell',
  find(ctx, c) {
    const clue = ctx.clue[c]
    if (clue !== 1 && clue !== 3) return null
    for (let k = 0; k < 4; k++) {
      const { a, b, o1, o2 } = corner(ctx, c, k)
      if (markOf(ctx, o1) !== CROSS || markOf(ctx, o2) !== CROSS) continue
      const mark = clue === 1 ? CROSS : LINE
      const d = conclude(ctx, this.id, [c], [[a, mark], [b, mark]])
      if (d) return d
    }
    return null
  },
}
