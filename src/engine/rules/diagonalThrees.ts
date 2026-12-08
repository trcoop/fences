import { LINE, type Rule } from './types'
import { cellEdgesOf, conclude } from './util'

export const diagonalThrees: Rule = {
  id: 'diagonal-3s',
  name: 'Two 3s corner to corner',
  explain: 'When two 3s touch at a corner, the loop must wrap the far corner of each: their two outer sides are lines.',
  level: 1,
  scope: 'cell',
  find(ctx, c) {
    if (ctx.clue[c] !== 3) return null
    const { w, h } = ctx.g
    const x = c % w, y = Math.floor(c / w)
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
      const n = ny * w + nx
      if (ctx.clue[n] !== 3) continue
      const [t, b, l, r] = cellEdgesOf(ctx, c)
      const [nt, nb, nl, nr] = cellEdgesOf(ctx, n)
      // Each 3's sides facing away from the other.
      const d = conclude(ctx, this.id, [c, n], [
        [dy > 0 ? t : b, LINE],
        [dx > 0 ? l : r, LINE],
        [dy > 0 ? nb : nt, LINE],
        [dx > 0 ? nr : nl, LINE],
      ])
      if (d) return d
    }
    return null
  },
}
