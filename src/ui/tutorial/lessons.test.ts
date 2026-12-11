import { describe, expect, it } from 'vitest'
import { contextFor } from '../../engine/context'
import { parseMarks } from '../../engine/hints/examples'
import { hintFor } from '../../engine/hints/hint'
import type { Placement } from '../../engine/hints/types'
import type { Mark } from '../../engine/puzzle'
import { RULES } from '../../engine/rules/index'
import { countSolutions, solve } from '../../engine/solve'
import { getGrid } from '../../engine/grid'
import { SHADE_INSIDE, SHADE_OUTSIDE, type Shade } from '../../engine/shading'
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

  it('shading: the cells asked for are proven inside or outside by the marks, in a chain from the board edge', () => {
    const shade = boards.find((b) => b.title === 'Shade as you go')!
    const { width: w, height: h } = shade.puzzle
    const sides = provenSides(w, h, shade.start)
    const want = shade.shade!.want!
    expect(want.length).toBeGreaterThanOrEqual(4)
    for (const x of want) expect(x.shade, `cell ${x.cell}`).toBe(sides[x.cell])
    // Each cell asked for is next to the outside or to one asked for before it (the text's order).
    const g = getGrid(w, h)
    want.forEach((x, i) => {
      const near = [...g.cellEdges.slice(x.cell * 4, x.cell * 4 + 4)].map((e) => g.edgeCells[2 * e] === x.cell ? g.edgeCells[2 * e + 1] : g.edgeCells[2 * e])
      expect(near.some((c) => c < 0 || want.slice(0, i).some((y) => y.cell === c)), `cell ${x.cell}`).toBe(true)
    })
  })

  it('what shading shows: the move is the edge between green and purple, forced only by inside/outside', () => {
    const shade = boards.find((b) => b.title === 'Shade as you go')!
    const b = boards.find((b) => b.title === 'What shading shows')!
    expect(b.puzzle).toBe(shade.puzzle)
    expect(b.start).toEqual(shade.start)
    const { width: w, height: h } = b.puzzle
    const goal = new Array<Shade>(w * h).fill(0)
    for (const x of shade.shade!.want!) goal[x.cell] = x.shade
    expect(b.shade!.start).toEqual(goal)
    expect(b.expect!.length).toBe(1)
    const { edge, mark } = b.expect![0]
    const g = getGrid(w, h)
    const [a, c] = [g.edgeCells[2 * edge], g.edgeCells[2 * edge + 1]]
    // Both cells beside it are shaded, and their colours say the mark.
    expect(goal[a] && goal[c]).toBeTruthy()
    expect(mark).toBe(goal[a] === goal[c] ? 2 : 1)
    const ctx = contextFor(b.puzzle, b.start)
    expect(key(find('inside-outside').find(ctx, -1)!.edges)).toContain(`${edge}:${mark}`)
    // No rule that looks at one cell or dot decides it.
    for (const r of RULES.filter((r) => r.scope !== 'board'))
      for (let at = 0; at < (r.scope === 'cell' ? g.cells : g.dots); at++)
        expect(r.find(ctx, at)?.edges.some((p) => p.edge === edge) ?? false, `${r.id} at ${at}`).toBe(false)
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

/** Each cell's side (1 inside, 2 outside, 0 unknown) as the marks prove it from the board's surroundings. */
function provenSides(w: number, h: number, marks: Mark[]): Shade[] {
  const g = getGrid(w, h)
  const side = new Array<Shade>(g.cells).fill(0)
  const flip = (s: Shade): Shade => (s === SHADE_INSIDE ? SHADE_OUTSIDE : SHADE_INSIDE)
  const of = (c: number): Shade => (c < 0 ? SHADE_OUTSIDE : side[c])
  for (let changed = true; changed; ) {
    changed = false
    for (let e = 0; e < g.edges; e++) {
      if (!marks[e]) continue
      const [a, b] = [g.edgeCells[2 * e], g.edgeCells[2 * e + 1]]
      for (const [from, to] of [[a, b], [b, a]])
        if (to >= 0 && !side[to] && of(from)) {
          side[to] = marks[e] === 1 ? flip(of(from)) : of(from)
          changed = true
        }
    }
  }
  return side
}
