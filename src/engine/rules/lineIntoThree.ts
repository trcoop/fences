import { CROSS, LINE, type Rule } from './types'
import { conclude, corner, markOf } from './util'

export const lineIntoThree: Rule = {
  id: 'line-into-3',
  name: 'Line into a 3',
  explain:
    'A line reaches a corner of a 3. The loop takes exactly one of the 3’s sides at that corner, so the two far sides are lines and the other way out of that corner is a cross.',
  level: 1,
  scope: 'cell',
  find(ctx, c) {
    if (ctx.clue[c] !== 3) return null
    for (let k = 0; k < 4; k++) {
      const { o1, o2 } = corner(ctx, c, k)
      const m1 = markOf(ctx, o1)
      const m2 = markOf(ctx, o2)
      if ((m1 === LINE) === (m2 === LINE)) continue
      const far = corner(ctx, c, 3 - k)
      const d = conclude(ctx, this.id, [c], [[far.a, LINE], [far.b, LINE], [m1 === LINE ? o2 : o1, CROSS]])
      if (d) return d
    }
    return null
  },
}
