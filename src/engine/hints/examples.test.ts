import { describe, expect, it } from 'vitest'
import { contextFor } from '../context'
import { LOOKAHEAD_RULE, RULES } from '../rules/index'
import { RULE_EXAMPLES } from './examples'
import { hintFor } from './hint'

describe('rule examples', () => {
  for (const rule of RULES)
    it(`${rule.id} shows its rule at work`, () => {
      const ex = RULE_EXAMPLES[rule.id]
      expect(ex).toBeDefined()
      const d = rule.find(contextFor(ex.puzzle, ex.marks), ex.at)
      expect(d && !d.conflict && d.edges.length > 0).toBe(true)
    })

  // "Even ends" and "inside/outside" are one fact seen two ways: the edges leaving a set of
  // dots form a closed ring of cells, so whenever all but one are decided, inside/outside
  // walks round the ring and decides the last one too (see evenEnds.ts). The first's example
  // can't avoid the second. No other rule may apply to either example.
  for (const [id, also] of [['even-ends', ['inside-outside']], ['inside-outside', []]] as const)
    it(`nothing simpler solves the ${id} example`, () => {
      const ex = RULE_EXAMPLES[id]
      const ctx = contextFor(ex.puzzle, ex.marks)
      for (const rule of RULES) {
        if (rule.id === id || (also as readonly string[]).includes(rule.id)) continue
        const n = rule.scope === 'cell' ? ctx.g.cells : rule.scope === 'dot' ? ctx.g.dots : 1
        for (let at = 0; at < n; at++) expect(rule.find(ctx, rule.scope === 'board' ? -1 : at), `${rule.id} at ${at}`).toBeNull()
      }
    })

  it('the even-ends example is about counting, not one stuck line', () => {
    const ex = RULE_EXAMPLES['even-ends']
    const ctx = contextFor(ex.puzzle, ex.marks)
    const d = RULES.find((r) => r.id === 'even-ends')!.find(ctx, -1)!
    const s = d.section!
    // Several ends to count, a line already through a wall, and the way out away from any end.
    expect(s.ends.length).toBeGreaterThanOrEqual(3)
    expect(s.walls.some((e) => ex.marks[e] === 1)).toBe(true)
    const e = d.edges[0].edge
    for (const dot of [ctx.g.edgeDots[2 * e], ctx.g.edgeDots[2 * e + 1]]) expect(s.ends).not.toContain(dot)
    // Inside/outside makes only this same move.
    const io = RULES.find((r) => r.id === 'inside-outside')!.find(ctx, -1)!
    expect(io.edges).toEqual(d.edges)
  })

  it('the 50/50 example needs a 50/50 straight away', () => {
    const ex = RULE_EXAMPLES[LOOKAHEAD_RULE.id]
    const h = hintFor(ex.puzzle, ex.marks, null)
    expect(h?.kind).toBe('fifty')
  })
})
