import { describe, expect, it } from 'vitest'
import { contextFor } from '../../engine/context'
import { parseMarks } from '../../engine/hints/examples'
import { hintFor } from '../../engine/hints/hint'
import type { Placement } from '../../engine/hints/types'
import type { Mark } from '../../engine/puzzle'
import { RULES } from '../../engine/rules/index'
import { countSolutions, solve } from '../../engine/solve'
import { LESSONS } from './lessons'

const NONE = { line: false, cross: false, cleared: false }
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

  it('put it together: a chain where each move is the one beginner rule that applies, given the moves before', () => {
    const b = boards.find((b) => b.title === 'Put it together')!
    const chain = b.chain!
    expect(chain.length).toBeGreaterThanOrEqual(5)
    expect(chain.length).toBeLessThanOrEqual(7)
    expect(b.puzzle.width * b.puzzle.height).toBeLessThanOrEqual(25)
    const solution = solve(b.puzzle)!
    expect(countSolutions(b.puzzle, 2)).toBe(1)
    const beginner = RULES.filter((r) => r.level === 0)
    const marks: Mark[] = b.start.slice()
    marks.forEach((m, e) => m && expect(m).toBe(solution[e]))
    for (const [i, link] of chain.entries()) {
      expect(b.done(marks, NONE), `done before move ${i + 1}`).toBe(false)
      const ctx = contextFor(b.puzzle, marks)
      const d = find(link.rule.id).find(ctx, link.rule.at)!
      expect(d && !d.conflict, `move ${i + 1}: ${link.rule.id}`).toBe(true)
      expect(key(d.edges.filter((p) => marks[p.edge] !== p.mark))).toEqual(key(link.moves))
      // Nothing outside this move is forced yet, so the moves can only come in this order.
      for (const r of beginner)
        for (let at = 0; at < (r.scope === 'cell' ? ctx.g.cells : ctx.g.dots); at++) {
          const o = r.find(ctx, at)
          const fresh = o ? o.edges.filter((p) => marks[p.edge] !== p.mark) : []
          if (fresh.length) expect(key(link.moves), `${r.id} at ${at}, before move ${i + 1}`).toEqual(expect.arrayContaining(key(fresh)))
        }
      for (const p of link.moves) {
        expect(p.mark).toBe(solution[p.edge])
        marks[p.edge] = p.mark
      }
    }
    expect(b.done(marks, NONE)).toBe(true)
    expect(chain.at(-1)!.moves.every((p) => p.mark === 1)).toBe(true)
    expect(new Set(chain.map((l) => l.rule.id)).size).toBeGreaterThanOrEqual(3)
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
