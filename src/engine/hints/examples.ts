import { edgeIndex } from '../board'
import type { Mark, Puzzle } from '../puzzle'

/** A tiny board showing one rule: the marks before, and where the rule applies. */
export interface RuleExample {
  puzzle: Puzzle
  marks: Mark[]
  /** Cell or dot index the rule looks at (-1 for whole-board rules). */
  at: number
}

/**
 * `rows`: clues ('.' none). `marks`: space-separated `h x,y` / `v x,y` edges with
 * `=l` (line) or `=x` (cross). `at`: [x, y] of the cell or dot.
 */
function ex(rows: string[], marks: string, at: [number, number] | null, scope: 'cell' | 'dot' = 'cell'): RuleExample {
  const w = rows[0].length, h = rows.length
  const out = new Array<Mark>(w * (h + 1) + (w + 1) * h).fill(0)
  const edge = (tok: string) => {
    const [dir, xy] = tok.split(' ')
    const [x, y] = xy.split(',').map(Number)
    return edgeIndex(w, h, dir as 'h' | 'v', x, y)
  }
  for (const tok of marks.match(/[hv] \d+,\d+=[lx]/g) ?? []) {
    const [e, m] = tok.split('=')
    out[edge(e)] = m === 'l' ? 1 : 2
  }
  const clues = rows.join('').split('').map((c) => (c === '.' ? null : Number(c)))
  const idx = at ? (scope === 'cell' ? at[1] * w + at[0] : at[1] * (w + 1) + at[0]) : -1
  return { puzzle: { id: 'example', width: w, height: h, clues }, marks: out, at: idx }
}

export const RULE_EXAMPLES: Record<string, RuleExample> = {
  'cell-done': ex(['...', '.2.', '...'], 'h 1,1=l v 1,1=l', [1, 1]),
  'cell-fill': ex(['...', '.3.', '...'], 'v 1,1=x', [1, 1]),
  'dot-full': ex(['..', '..'], 'h 0,1=l v 1,0=l', [1, 1], 'dot'),
  'dot-dead-end': ex(['..', '..'], 'h 0,1=x v 1,0=x h 1,1=x', [1, 1], 'dot'),
  'dot-continue': ex(['..', '..'], 'h 0,1=l v 1,0=x h 1,1=x', [1, 1], 'dot'),
  'closed-corner': ex(['3..', '...', '...'], '', [0, 0]),
  'line-into-3': ex(['...', '.3.', '...'], 'h 0,1=l', [1, 1]),
  'line-into-1': ex(['...', '.1.', '...'], 'h 0,1=l v 1,0=x', [1, 1]),
  'adjacent-3s': ex(['....', '.33.', '....'], '', [1, 1]),
  'diagonal-3s': ex(['....', '.3..', '..3.', '....'], '', [1, 1]),
  'no-early-loop': ex(['...', '...', '..1'], 'v 1,1=l h 1,1=l v 2,1=l', [1, 2], 'dot'),
  'line-into-2': ex(['...', '.2.', '...'], 'h 0,1=l v 1,0=x h 1,2=x', [1, 1]),
  'inside-outside': ex(['..', '..'], 'h 0,0=l h 1,0=l v 0,1=x', null),
  // No rule applies here (beyond crossing the 0): try one way and see it fail.
  'fifty-fifty': ex(['..2..', '1.2..', '23..1', '.22.3', '.01..'], '', null),
}
