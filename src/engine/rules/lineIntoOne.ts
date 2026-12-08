import { CROSS, LINE, type Rule } from './types'
import { conclude, corner, markOf } from './util'

export const lineIntoOne: Rule = {
  id: 'line-into-1',
  name: 'Line into a 1',
  explain:
    'A line reaches a corner of a 1 and can only go on along the 1’s sides. That uses up the 1, so its two far sides are crosses.',
  level: 1,
  scope: 'cell',
  find(ctx, c) {
    if (ctx.clue[c] !== 1) return null
    for (let k = 0; k < 4; k++) {
      const { o1, o2 } = corner(ctx, c, k)
      const m1 = markOf(ctx, o1)
      const m2 = markOf(ctx, o2)
      if (!((m1 === LINE && m2 === CROSS) || (m1 === CROSS && m2 === LINE))) continue
      const far = corner(ctx, c, 3 - k)
      const d = conclude(ctx, this.id, [c], [[far.a, CROSS], [far.b, CROSS]])
      if (d) return d
    }
    return null
  },
}
