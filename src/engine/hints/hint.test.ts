import { describe, expect, it } from 'vitest'
import { solutionOf } from '../aids'
import { cellEdges, edgeCount, edgeIndex } from '../board'
import { newGame, place, undo } from '../history'
import type { Mark, Puzzle } from '../puzzle'
import { PUZZLES } from '../puzzles'
import { isSolved } from '../rules'
import { hintFor, hintMoves } from './hint'
import type { Hint } from './types'

/** The built-in puzzle at a level and square size. */
const builtIn = (d: string, n: number) => PUZZLES.find((q) => q.difficulty === d && q.width === n)!

const empty = (p: Puzzle): Mark[] => new Array<Mark>(edgeCount(p.width, p.height)).fill(0)

/** Follows hints from `marks` until solved; returns the hints used. */
function follow(p: Puzzle, sol: Mark[], marks: Mark[] = empty(p)) {
  const used: Hint[] = []
  for (let i = 0; i < 5000 && !isSolved(p, marks); i++) {
    const h = hintFor(p, marks, sol)
    if (!h) break
    used.push(h)
    for (const m of hintMoves(h)) marks[m.edge] = m.mark
  }
  return { used, marks }
}

describe('hintFor', () => {
  const p = PUZZLES.find((q) => q.id === 'b-beginner-5x5')!
  const sol = solutionOf(p)!

  it('on a wrong board, still offers only moves that agree with the solution', () => {
    for (const [d, n] of [['beginner', 7], ['expert', 10]] as const) {
      const q = builtIn(d, n)
      const s = solutionOf(q)!
      for (let bad = 0; bad < s.length; bad += 7) {
        const marks = empty(q)
        marks[bad] = s[bad] === 1 ? 2 : 1
        for (let i = 0; i < 12; i++) {
          const h = hintFor(q, marks, s)
          if (!h) break
          expect(hintMoves(h).length).toBeGreaterThan(0)
          for (const m of hintMoves(h)) {
            expect(m.mark).toBe(s[m.edge])
            expect(m.edge).not.toBe(bad)
            marks[m.edge] = m.mark
          }
        }
      }
    }
  }, 60_000)

  it('gives nothing, rather than naming the mistake, when no safe step exists', () => {
    const marks = sol.map((m) => (m === 1 ? 2 : 1)) as Mark[]
    expect(hintFor(p, marks, sol)).toBeNull()
  })

  it('without a known solution, gives nothing on a board that is visibly broken', () => {
    const marks = empty(p)
    const clue = p.clues.findIndex((c) => c != null && c < 4)
    for (const e of cellEdges(p.width, p.height, clue % p.width, Math.floor(clue / p.width))) marks[e] = 1
    expect(hintFor(p, marks, null)).toBeNull()
  })

  it('returns null when solved', () => {
    expect(hintFor(p, sol.slice(), sol)).toBeNull()
  })

  it('only ever places marks that agree with the solution', () => {
    const { used, marks } = follow(p, sol)
    expect(isSolved(p, marks)).toBe(true)
    for (const h of used) {
      for (const m of hintMoves(h)) expect(m.mark).toBe(sol[m.edge])
    }
  })

  it('groups plain crosses with the step that needs them instead of a hint per cross', () => {
    // Fresh board: the 0s give crosses, but the first hint should be a step that makes progress with lines.
    const h = hintFor(p, empty(p), sol)!
    expect(h.kind).toBe('rule')
    if (h.kind !== 'rule') return
    expect(['cell-done', 'dot-full', 'dot-dead-end']).not.toContain(h.ruleId)
    expect(h.moves.length).toBeGreaterThan(0)
    expect(h.focus.x1).toBeGreaterThanOrEqual(h.focus.x0)
  })

  it('highlights the cells and marks behind a rule step', () => {
    const h = hintFor(p, empty(p), sol)!
    if (h.kind !== 'rule') throw new Error('expected a rule hint')
    expect(h.show.cells.length + h.show.dots.length).toBeGreaterThan(0)
  })

  it('shows a 50/50 as an assumption, a chain, and a contradiction', () => {
    const hard = builtIn('expert', 10)
    const s = solutionOf(hard)!
    const { used } = follow(hard, s)
    const fifty = used.find((h) => h.kind === 'fifty')
    expect(fifty).toBeDefined()
    if (fifty?.kind !== 'fifty') return
    expect(fifty.assume.mark).not.toBe(s[fifty.assume.edge])
    expect(fifty.moves[0]).toEqual({ edge: fifty.assume.edge, mark: s[fifty.assume.edge] })
    expect(fifty.broken.reason).toBeTruthy()
  })
})

describe('following hints solves every built-in level', () => {
  // The smallest built-in puzzle of each difficulty.
  const picks = ['beginner', 'easy', 'medium', 'hard', 'expert'].map((d) => PUZZLES.find((q) => q.difficulty === d)!)
  for (const p of picks)
    it(p.id, () => {
      const sol = solutionOf(p)!
      const { used, marks } = follow(p, sol)
      expect(isSolved(p, marks)).toBe(true)
      for (const h of used) for (const m of hintMoves(h)) expect(m.mark, `${h.kind}`).toBe(sol[m.edge])
    }, 60_000)

  it('also from a half-done board with only lines placed', () => {
    const p = picks[1]
    const sol = solutionOf(p)!
    const marks = sol.map((m, e) => (m === 1 && e % 2 === 0 ? 1 : 0)) as Mark[]
    expect(isSolved(p, follow(p, sol, marks).marks)).toBe(true)
  })
})

describe('following a line', () => {
  it('follows a forced line through several dots in one hint', () => {
    const p = builtIn('beginner', 10)
    const sol = solutionOf(p)!
    const { used } = follow(p, sol)
    expect(used.some((h) => h.kind === 'rule' && h.ruleId === 'dot-continue' && h.moves.length > 1)).toBe(true)
  })
})

describe('place', () => {
  it('sets several marks as one undoable move', () => {
    const s0 = newGame(edgeCount(2, 1))
    const e = edgeIndex(2, 1, 'h', 0, 0)
    const s1 = place(s0, [{ edge: e, mark: 1 }, { edge: e + 1, mark: 2 }])
    expect(s1.marks[e]).toBe(1)
    expect(s1.marks[e + 1]).toBe(2)
    expect(s1.past).toHaveLength(1)
    expect(undo(s1).marks).toEqual(s0.marks)
    expect(place(s1, [{ edge: e, mark: 1 }])).toBe(s1)
  })
})
