import { describe, expect, it } from 'vitest'
import type { FiftyHint } from '../../engine/hints/types'
import { hintStages } from './hintStages'

const hint: FiftyHint = {
  kind: 'fifty',
  focus: { x0: 0, y0: 0, x1: 1, y1: 1 },
  prep: [],
  assume: { edge: 0, mark: 1 },
  steps: [
    { ruleId: 'cell-fill', moves: [{ edge: 1, mark: 1 }], cells: [] },
    { ruleId: 'cell-done', moves: [{ edge: 2, mark: 2 }], cells: [] },
  ],
  broken: { cells: [], dots: [], edges: [], reason: 'Broken.' },
  moves: [{ edge: 0, mark: 2 }],
}

describe('50/50 stages', () => {
  it('reveals the chain one step at a time', () => {
    const stages = hintStages({ id: 't', width: 2, height: 2, clues: [null, null, null, null] }, hint)
    expect(stages.slice(1).map((s) => s.marks.assumed?.map((p) => p.edge))).toEqual([[0], [0], [0, 1], [0, 1, 2]])
  })
})
