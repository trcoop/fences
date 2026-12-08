import type { Mark } from '../puzzle'
import { CROSS, LINE, type Rule } from './types'
import { conclude } from './util'
import { edgeIndex } from '../board'

export const adjacentThrees: Rule = {
  id: 'adjacent-3s',
  name: 'Two 3s side by side',
  explain:
    'Two 3s next to each other always have lines on the side they share and on their two far sides. The shared line cannot carry straight on past them.',
  level: 1,
  scope: 'cell',
  find(ctx, c) {
    if (ctx.clue[c] !== 3) return null
    const { w, h } = ctx.g
    const x = c % w, y = Math.floor(c / w)
    const E = (dir: 'h' | 'v', ex: number, ey: number) =>
      ex < 0 || ey < 0 || (dir === 'h' ? ex >= w || ey > h : ex > w || ey >= h) ? -1 : edgeIndex(w, h, dir, ex, ey)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || ctx.clue[ny * w + nx] !== 3) continue
      const ax = Math.min(x, nx), ay = Math.min(y, ny)
      const marks: [number, Mark][] =
        dx !== 0
          ? [[E('v', ax, ay), LINE], [E('v', ax + 1, ay), LINE], [E('v', ax + 2, ay), LINE], [E('v', ax + 1, ay - 1), CROSS], [E('v', ax + 1, ay + 1), CROSS]]
          : [[E('h', ax, ay), LINE], [E('h', ax, ay + 1), LINE], [E('h', ax, ay + 2), LINE], [E('h', ax - 1, ay + 1), CROSS], [E('h', ax + 1, ay + 1), CROSS]]
      const d = conclude(ctx, this.id, [c, ny * w + nx], marks)
      if (d) return d
    }
    return null
  },
}
