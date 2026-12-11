import { describe, expect, it } from 'vitest'
import { solutionOf } from '../aids'
import { edgeCount } from '../board'
import type { Mark, Puzzle } from '../puzzle'
import { PUZZLES } from '../puzzles'
import { ex, parseMarks } from './examples'
import { findXNudge, followNudge, MAX_XS, nudgeAt } from './xNudge'

const edges = (w: number, h: number, s: string) => parseMarks(w, h, s.replace(/(\d)( |$)/g, '$1=l$2')).map((p) => p.edge)

describe('findXNudge', () => {
  it('one x is enough: the 0’s last open side, then the line it forces', () => {
    const b = ex(['.0', '..'], 'h 0,1=l h 1,0=x v 2,0=x v 1,0=x', null)
    const n = findXNudge(b.puzzle, b.marks, null)
    expect(n.kind).toBe('chain')
    if (n.kind !== 'chain') return
    expect(n.steps.map((s) => s.edge)).toEqual(edges(2, 2, 'h 1,1'))
    expect(n.steps[0].cells).toEqual([1])
    expect(n.steps[0].why).toBe("A 0 has no lines around it.")
    expect(n.finalLine.edge).toEqual(edges(2, 2, 'v 1,1')[0])
  })

  it('no single x forces a line: a chain of two', () => {
    const b = ex(['..', '0.'], 'v 1,0=l v 0,1=x h 0,2=x', null)
    const n = findXNudge(b.puzzle, b.marks, null)
    expect(n.kind).toBe('chain')
    if (n.kind !== 'chain') return
    expect(n.steps.map((s) => s.edge).sort()).toEqual(edges(2, 2, 'h 0,1 v 1,1').sort())
    expect(n.finalLine.edge).toEqual(edges(2, 2, 'h 1,1')[0])
  })

  it('a broken board: point at the problem, build nothing on it', () => {
    // The 1 has two lines.
    const b = ex(['1.', '..'], 'h 0,0=l v 0,0=l', null)
    expect(findXNudge(b.puzzle, b.marks, null)).toEqual({ kind: 'mistake', cells: [0], dots: [] })
  })

  it('a wrong line that breaks no rule yet: found against the solution, shown near it only', () => {
    const p = PUZZLES.find((q) => q.difficulty === 'beginner' && q.width === 5)!
    const sol = solutionOf(p)!
    const marks = new Array<Mark>(sol.length).fill(0)
    const wrong = sol.findIndex((m) => m === 2)
    marks[wrong] = 1
    const n = findXNudge(p, marks, sol)
    expect(n.kind).toBe('mistake')
    if (n.kind !== 'mistake') return
    expect(n.cells.length + n.dots.length).toBe(1)
  })

  it('nothing to deduce: the plain tip', () => {
    const p: Puzzle = { id: 't', width: 2, height: 2, clues: [null, null, null, null] }
    expect(findXNudge(p, new Array<Mark>(edgeCount(2, 2)).fill(0), null)).toEqual({ kind: 'generic' })
  })

  it('real Beginner and Easy boards with lines and no x: every chain agrees with the solution', () => {
    let chains = 0
    const kinds: string[] = []
    for (const p of PUZZLES.filter((q) => q.difficulty === 'beginner' || q.difficulty === 'easy')) {
      const sol = solutionOf(p)!
      const marks = new Array<Mark>(sol.length).fill(0)
      sol.forEach((m, e) => m === 1 && marks.filter((x) => x === 1).length < 8 && (marks[e] = 1))
      const n = findXNudge(p, marks, sol, p.difficulty === 'beginner' ? 0 : 1)
      kinds.push(n.kind)
      if (n.kind !== 'chain') continue
      chains++
      expect(n.steps.length).toBeLessThanOrEqual(MAX_XS)
      for (const s of n.steps) expect(sol[s.edge]).toBe(2)
      expect(sol[n.finalLine.edge]).toBe(1)
      expect(marks[n.finalLine.edge]).toBe(0)
    }
    expect(kinds.length).toBeGreaterThan(5)
    expect(chains, kinds.join()).toBe(kinds.length)
  })
})

describe('following a nudge', () => {
  const b = ex(['..', '0.'], 'v 1,0=l v 0,1=x h 0,2=x', null)
  const n = findXNudge(b.puzzle, b.marks, null)
  if (n.kind !== 'chain') throw new Error('chain expected')
  const [a, c] = n.steps.map((s) => s.edge)
  const with_ = (...ps: [number, Mark][]) => {
    const m = b.marks.slice()
    for (const [e, v] of ps) m[e] = v
    return m
  }

  it('steps through the x’s, then the line, then done', () => {
    expect(nudgeAt(n, b.marks)).toMatchObject({ phase: 'x', index: 0 })
    expect(nudgeAt(n, with_([a, 2]))).toMatchObject({ phase: 'x', index: 1 })
    expect(nudgeAt(n, with_([a, 2], [c, 2]))).toMatchObject({ phase: 'line' })
    expect(nudgeAt(n, with_([a, 2], [c, 2], [n.finalLine.edge, 1]))).toEqual({ phase: 'done' })
  })

  it('the first of two taps (a line) keeps the chain as it is', () => {
    expect(followNudge(b.puzzle, with_([a, 1]), n, null)).toBe(n)
    expect(followNudge(b.puzzle, with_([a, 2], [c, 1]), n, null)).toBe(n)
  })

  it('a tap that breaks the board turns it into a pointer at the problem', () => {
    const top = edges(2, 2, 'h 0,0 h 1,0')
    const broken = with_([a, 2], [top[0], 1], [top[1], 1], [edges(2, 2, 'h 1,1')[0], 1])
    expect(followNudge(b.puzzle, broken, n, null).kind).toBe('mistake')
  })
})
