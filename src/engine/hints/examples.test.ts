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

  it('the 50/50 example needs a 50/50 straight away', () => {
    const ex = RULE_EXAMPLES[LOOKAHEAD_RULE.id]
    const h = hintFor(ex.puzzle, ex.marks, null)
    expect(h?.kind).toBe('fifty')
  })
})
