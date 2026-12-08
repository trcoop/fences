import type { Mark } from '../puzzle'
import { CROSS, LINE, UNKNOWN, type Rule } from './types'
import { conclude, corner, markOf, opposite } from './util'

export const lineIntoTwo: Rule = {
  id: 'line-into-2',
  name: 'Line through a 2',
  explain:
    'Needs both: a line reaching a corner of a 2, and a cross on the other way out of that corner (not along the 2). A line alone is not enough, because it could turn away. With both, the line must go on along exactly one side of the 2. That means the 2 uses exactly one side at the opposite corner too, and the loop leaves that corner by exactly one outside edge.',
  level: 2,
  scope: 'cell',
  find(ctx, c) {
    if (ctx.clue[c] !== 2) return null
    for (let k = 0; k < 4; k++) {
      const { o1, o2 } = corner(ctx, c, k)
      const m1 = markOf(ctx, o1)
      const m2 = markOf(ctx, o2)
      if (!((m1 === LINE && m2 === CROSS) || (m1 === CROSS && m2 === LINE))) continue
      const far = corner(ctx, c, 3 - k)
      const out: [number, Mark][] = []
      // Exactly one of the two pairs below is a line.
      for (const [p, q] of [[far.a, far.b], [far.o1, far.o2]]) {
        const mp = markOf(ctx, p)
        const mq = markOf(ctx, q)
        if (mp !== UNKNOWN) out.push([q, opposite(mp)])
        else if (mq !== UNKNOWN) out.push([p, opposite(mq)])
      }
      const d = conclude(ctx, this.id, [c], out)
      if (d) return d
    }
    return null
  },
}
