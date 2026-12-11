import { describe, expect, it } from 'vitest'
import { edgeCount, edgeIndex } from '../../engine/board'
import type { Mark } from '../../engine/puzzle'
import type { Shade } from '../../engine/shading'
import { canContinue, nextMove, wrongEdges, wrongNote } from './coach'
import { shadeNote, shadesDone, wrongCells } from './shadeCoach'
import { LESSONS } from './lessons'
import type { Seen, Step, StepBoard } from './types'

const NONE: Seen = { line: false, cross: false, cleared: false }
const step = (title: string) => LESSONS[0].find((s) => s.title === title)!
const board = (title: string) => step(title).board!
const set = (b: StepBoard, edits: [number, Mark][]) => {
  const m = b.start.slice()
  for (const [e, v] of edits) m[e] = v
  return m
}

describe('next move', () => {
  it('first lesson: the gap is the target', () => {
    const b = board('Make one loop')
    const c = nextMove(b, b.start, NONE, null)!
    expect(c.edges).toEqual([0])
    expect(c.say).toMatch(/line/)
    expect(nextMove(b, set(b, [[0, 1]]), NONE, null)).toBeNull()
  })

  it('rule boards: the marks still missing', () => {
    const b = board('The number is full')
    const want = b.expect!.map((p) => p.edge)
    expect(nextMove(b, b.start, NONE, null)!.edges.sort()).toEqual(want.slice().sort())
    const half = set(b, [[want[0], 2]])
    expect(nextMove(b, half, NONE, null)!.edges).toEqual([want[1]])
    expect(nextMove(b, half, NONE, null)!.say).toMatch(/twice/)
  })

  it('a line on the way to an x: once more', () => {
    const b = board('The number is full')
    const e = b.expect![0].edge
    const c = nextMove(b, set(b, [[e, 1]]), NONE, e)!
    expect(c.edges).toContain(e)
    expect(wrongEdges(b, set(b, [[e, 1]]))).toEqual([])
  })

  it('x’s first, then the line they force', () => {
    const b = board('Why x’s matter')
    const xs = b.expect!.filter((p) => p.mark === 2).map((p) => p.edge)
    const line = b.expect!.find((p) => p.mark === 1)!.edge
    expect(nextMove(b, b.start, NONE, null)!.edges.sort()).toEqual(xs.slice().sort())
    const crossed = set(b, xs.map((e) => [e, 2]))
    expect(nextMove(b, crossed, NONE, null)!.edges).toEqual([line])
  })

  it('a chain: one move at a time, its caption first, and later moves wait calmly', () => {
    const b = board('Put it together')
    const [first, second] = b.chain!
    const c = nextMove(b, b.start, NONE, null)!
    expect(c.edges.sort()).toEqual(first.moves.filter((p) => p.mark === (first.moves.some((q) => q.mark === 2) ? 2 : 1)).map((p) => p.edge).sort())
    expect(c.say.startsWith(first.say)).toBe(true)
    expect(c.show).toEqual(first.show)
    // A move from later in the chain, made too early.
    const early = second.moves[0]
    const m = set(b, [[early.edge, early.mark]])
    expect(wrongEdges(b, m)).toEqual([early.edge])
    expect(wrongNote(b, m)).toMatch(/^Not quite: that one comes later/)
    // Once the first move is made, the second is next, and is fine.
    const made = set(b, first.moves.map((p) => [p.edge, p.mark]))
    expect(nextMove(b, made, NONE, null)!.say.startsWith(second.say)).toBe(true)
    expect(wrongEdges(b, set(b, [...first.moves, early].map((p) => [p.edge, p.mark])))).toEqual([])
  })

  it('free-form: the middle side first, then whichever was tapped, saying what comes next', () => {
    const b = board('Line, x, empty')
    const mid = edgeIndex(2, 1, 'v', 1, 0)
    expect(nextMove(b, b.start, NONE, null)!.edges).toEqual([mid])
    const e = edgeIndex(2, 1, 'h', 0, 0)
    const line = set(b, [[e, 1]])
    expect(nextMove(b, line, { ...NONE, line: true }, e)).toMatchObject({ edges: [e], say: expect.stringMatching(/x/) })
    const x = set(b, [[e, 2]])
    expect(nextMove(b, x, { ...NONE, line: true, cross: true }, e)!.say).toMatch(/clear/)
    expect(nextMove(b, b.start, { line: true, cross: true, cleared: true }, e)).toBeNull()
  })

  it('look-only boards have no move', () => {
    const look = LESSONS[2].find((s) => s.board?.look)!.board!
    expect(nextMove(look, look.start, NONE, null)).toBeNull()
  })

  it('a wrong tap: point at it, and say how to undo it calmly', () => {
    const b = board('Make one loop')
    const other = b.start.findIndex((m, e) => m === 0 && e !== 0)
    const m = set(b, [[other, 1]])
    expect(wrongEdges(b, m)).toEqual([other])
    expect(nextMove(b, m, NONE, other)!.edges).toEqual([other])
    expect(wrongNote(b, m)).toMatch(/^Not quite/)
    expect(wrongNote(b, b.start)).toBeNull()
    // An x where a line belongs.
    expect(wrongNote(b, set(b, [[0, 2]]))).toMatch(/line/)
    // A side that was a line from the start: put it back.
    expect(wrongNote(b, set(b, [[1, 2]]))).toMatch(/twice more to put it back/)
    expect(wrongNote(b, set(b, [[1, 0]]))).toMatch(/once more/)
    // Free-form steps are never wrong.
    const free = board('Line, x, empty')
    expect(wrongNote(free, new Array<Mark>(edgeCount(2, 1)).fill(1))).toBeNull()
  })
})

describe('shading steps', () => {
  const medium = (title: string) => LESSONS[2].find((s) => s.title === title)!.board!
  const shadeStep = medium('Shade as you go')
  const blank = (): Shade[] => new Array<Shade>(9).fill(0)
  const shaded = (cells: [number, Shade][]) => {
    const s = blank()
    for (const [c, v] of cells) s[c] = v
    return s
  }
  const want = shadeStep.shade!.want!

  it('the shade button first, then each cell in the text’s order, then done', () => {
    const off = nextMove(shadeStep, shadeStep.start, NONE, null, { shades: blank(), on: false })!
    expect(off.toggle).toBe(true)
    expect(off.say).toMatch(/shade button/)
    let s = blank()
    for (const w of want) {
      const c = nextMove(shadeStep, shadeStep.start, NONE, null, { shades: s, on: true })!
      expect(c.cells).toEqual([w.cell])
      expect(c.say).toMatch(w.shade === 1 ? /once for green/ : /twice for purple/)
      expect(shadesDone(shadeStep, s)).toBe(false)
      s = shaded([...want.slice(0, want.indexOf(w) + 1).map((x): [number, Shade] => [x.cell, x.shade])])
    }
    expect(shadesDone(shadeStep, s)).toBe(true)
    expect(shadeStep.done(shadeStep.start, NONE)).toBe(true)
    expect(nextMove(shadeStep, shadeStep.start, NONE, null, { shades: s, on: true })).toBeNull()
  })

  it('green on the way to purple is fine; other shading is wrong, with a calm note', () => {
    const purple = want.find((w) => w.shade === 2)!.cell
    const half = shaded([[purple, 1]])
    expect(wrongCells(shadeStep, half)).toEqual([])
    const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((c) => !want.some((w) => w.cell === c))!
    const bad = shaded([[free, 1]])
    expect(wrongCells(shadeStep, bad)).toEqual([free])
    expect(shadeNote(shadeStep, bad)).toMatch(/^Not quite: .*twice more to clear it/)
    expect(nextMove(shadeStep, shadeStep.start, NONE, null, { shades: bad, on: true })!.cells).toEqual([free])
    // Shading off: the button glows to get back to it.
    expect(nextMove(shadeStep, shadeStep.start, NONE, null, { shades: bad, on: false })!.toggle).toBe(true)
    const green = want.find((w) => w.shade === 1)!.cell
    expect(shadeNote(shadeStep, shaded([[green, 2]]))).toMatch(/should be green. Tap it twice more/)
  })

  it('a line to draw while shading is on: back to lines first, then the line', () => {
    const b = medium('What shading shows')
    const on = { shades: b.shade!.start!, on: true }
    const first = nextMove(b, b.start, NONE, null, on)!
    expect(first.toggle).toBe(true)
    expect(first.say).toMatch(/back to lines/)
    const line = nextMove(b, b.start, NONE, null, { ...on, on: false })!
    expect(line.edges).toEqual([b.expect![0].edge])
    expect(line.toggle).toBeFalsy()
  })

  it('steps without shading never ask for it', () => {
    const b = board('Make one loop')
    expect(shadesDone(b, [])).toBe(true)
    expect(nextMove(b, b.start, NONE, null)!.toggle).toBeFalsy()
  })
})

describe('gating Next', () => {
  const look: Step = { title: '', text: '', board: { ...board('Make one loop'), look: true } }
  it('a step with a move waits for it; others never wait', () => {
    expect(canContinue(step('Make one loop'), false)).toBe(false)
    expect(canContinue(step('Make one loop'), true)).toBe(true)
    expect(canContinue(step('Helpers'), false)).toBe(true)
    expect(canContinue(look, false)).toBe(true)
  })
})
