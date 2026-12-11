import { describe, expect, it } from 'vitest'
import { contextFor } from '../../engine/context'
import { parseMarks } from '../../engine/hints/examples'
import { hintFor } from '../../engine/hints/hint'
import type { Placement } from '../../engine/hints/types'
import type { Mark } from '../../engine/puzzle'
import { RULES } from '../../engine/rules/index'
import { countSolutions } from '../../engine/solve'
import { LESSONS } from './lessons'

const key = (ps: Placement[]) => ps.map((p) => `${p.edge}:${p.mark}`).sort()
const boards = LESSONS.flatMap((steps, level) => steps.flatMap((s) => (s.board ? [{ ...s.board, title: s.title, level }] : [])))
const find = (id: string) => RULES.find((r) => r.id === id)!

describe('lesson boards', () => {
  for (const b of boards.filter((b) => b.rule))
    it(`${b.title}: the move asked for is what the rule deduces`, () => {
      const d = find(b.rule!.id).find(contextFor(b.puzzle, b.start), b.rule!.at)!
      expect(d.conflict).toBeFalsy()
      // Inside/outside decides several edges at once; the lesson asks for one.
      if (b.rule!.id === 'inside-outside') expect(key(d.edges)).toEqual(expect.arrayContaining(key(b.expect!)))
      else expect(key(b.expect!)).toEqual(key(d.edges))
    })

  it('each lesson has a board for every rule of its level', () => {
    for (const r of RULES) expect(boards.some((b) => b.level === r.level && b.rule?.id === r.id), r.id).toBe(true)
  })

  it('why x’s help: the crosses force the line', () => {
    const b = boards.find((b) => b.title === 'Put it together')!
    const { width: w, height: h } = b.puzzle
    const crosses = b.expect!.filter((p) => p.mark === 2)
    const at = parseMarks(w, h, 'v 1,1=l')
    const dot = 1 * (w + 1) + 1
    expect(find('dot-continue').find(contextFor(b.puzzle, b.start), dot)).toBeNull()
    expect(key(find('cell-done').find(contextFor(b.puzzle, b.start), 1)!.edges)).toEqual(key(crosses))
    const marks: Mark[] = b.start.slice()
    for (const p of crosses) marks[p.edge] = p.mark
    expect(key(find('dot-continue').find(contextFor(b.puzzle, marks), dot)!.edges)).toEqual(key(at))
  })

  it('why x’s matter: no way on is forced until the 0’s sides are crossed', () => {
    const b = boards.find((b) => b.title === 'Why x’s matter')!
    const { width: w, height: h } = b.puzzle
    const crosses = b.expect!.filter((p) => p.mark === 2)
    const dot = 1 * (w + 1) + 1
    expect(find('dot-continue').find(contextFor(b.puzzle, b.start), dot)).toBeNull()
    expect(key(find('cell-done').find(contextFor(b.puzzle, b.start), 2)!.edges)).toEqual(key(crosses))
    const marks: Mark[] = b.start.slice()
    for (const p of crosses) marks[p.edge] = p.mark
    expect(key(find('dot-continue').find(contextFor(b.puzzle, marks), dot)!.edges)).toEqual(key(parseMarks(w, h, 'h 1,1=l')))
  })

  it('50/50: a short chain on a real puzzle, and the move is the other way', () => {
    const b = boards.find((b) => b.title === '50/50')!
    expect(countSolutions(b.puzzle, 2)).toBe(1)
    const h = hintFor(b.puzzle, b.start, null)!
    expect(h.kind).toBe('fifty')
    if (h.kind !== 'fifty') return
    expect(h.steps.length).toBeLessThanOrEqual(4)
    expect(h.assume.mark).toBe(2)
    expect(key(b.expect!)).toEqual(key(h.moves))
  })
})
