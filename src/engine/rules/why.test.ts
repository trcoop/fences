import { walked } from './whyFrames'
import { describe, expect, it } from 'vitest'
import { cellEdges, dotEdges } from '../board'
import { contextFor } from '../context'
import { parseMarks } from '../hints/examples'
import type { Placement } from '../hints/types'
import { findProblems } from '../problems'
import { countSolutions } from '../solve'
import type { Mark, Puzzle } from '../puzzle'
import { LOOKAHEAD_RULE, RULES } from './index'
import { whyDemo, type WhyCase } from './why'

const key = (p: Placement) => `${p.edge}:${p.mark}`
const apply = (marks: Mark[], ps: Placement[]) => {
  const out = marks.slice()
  for (const p of ps) out[p.edge] = p.mark
  return out
}

/** Everything a rule deduces anywhere on this position. */
function deduced(id: string, p: Puzzle, marks: Mark[]) {
  const rule = RULES.find((r) => r.id === id)!
  const ctx = contextFor(p, marks)
  const n = rule.scope === 'cell' ? ctx.g.cells : rule.scope === 'dot' ? ctx.g.dots : 1
  const out = new Set<string>()
  for (let at = 0; at < n; at++) for (const e of rule.find(ctx, at)?.edges ?? []) out.add(key(e))
  return out
}

const around = (marks: Mark[], edges: number[]) => ({
  lines: edges.filter((e) => marks[e] === 1).length,
  open: edges.filter((e) => marks[e] === 0).length,
})

/** Every way to fill the 3s' sides that meets them, never branches and closes no small loop. */
function arrangements({ puzzle, marks }: WhyCase['board']) {
  const { width: w, height: h, clues } = puzzle
  const cells = clues.flatMap((c, i) => (c === 3 ? [i] : []))
  const sides = (c: number) => cellEdges(w, h, c % w, Math.floor(c / w))
  const edges = [...new Set(cells.flatMap(sides))]
  const found: string[] = []
  for (let bits = 0; bits < 1 << edges.length; bits++) {
    const m = apply(marks, edges.map((edge, i) => ({ edge, mark: (bits & (1 << i) ? 1 : 2) as Mark })))
    let ok = cells.every((c) => around(m, sides(c)).lines === 3) && !findProblems(puzzle, m).loop.length
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) ok &&= around(m, dotEdges(w, h, x, y)).lines <= 2
    if (ok) found.push(edges.filter((e) => m[e] === 1).sort((a, b) => a - b).join())
  }
  return found.sort()
}

describe('chaining demo', () => {
  it('every "exactly one" it claims is forced by dots and numbers', () => {
    const [{ board, steps }] = whyDemo('chaining')!
    const { width: w, height: h } = board.puzzle
    for (const s of steps) {
      if (s.kind !== 'look' || !s.one) continue
      const [a, b] = walked(w, h, s.one)
      if (board.marks[a] && board.marks[b]) {
        expect([board.marks[a], board.marks[b]].sort()).toEqual([1, 2])
        continue
      }
      // Neither "both" nor "neither" can be part of any solution.
      for (const mark of [1, 2] as Mark[]) {
        const marks = apply(board.marks, [{ edge: a, mark }, { edge: b, mark }])
        expect(countSolutions(board.puzzle, 1, marks), s.one).toBe(0)
      }
    }
  })
})

describe('"Why?" demos are honest', () => {
  for (const { id } of [...RULES, LOOKAHEAD_RULE])
    it(id, () => {
      const cases = whyDemo(id)!
      expect(cases?.length, 'every rule has a demo').toBeGreaterThan(0)
      for (const { board, steps } of cases) {
        const { puzzle, marks: base, at } = board
        const { width: w, height: h } = puzzle
        const rule = RULES.find((r) => r.id === id)
        // The right move, as the demo's own rule sees the starting board.
        const right = rule ? deduced(id, puzzle, base) : null
        if (rule && at >= 0) expect(rule.find(contextFor(puzzle, base), at)).toBeTruthy()
        let now = base
        const shown: Placement[][] = []
        for (const s of steps) {
          const ps = 'marks' in s ? parseMarks(w, h, s.marks) : []
          if (s.kind === 'suppose') {
            for (const p of ps) {
              expect(base[p.edge]).toBe(0)
              if (right) expect(right, 'the supposition is the wrong choice').toContain(key({ edge: p.edge, mark: p.mark === 1 ? 2 : 1 }))
            }
            now = apply(base, s.kind === 'suppose' ? [...ps, ...parseMarks(w, h, s.trying ?? '')] : ps)
          } else if (s.kind === 'force') {
            const follows = deduced(s.rule, puzzle, now)
            for (const p of ps) expect(follows, `${s.rule} forces ${s.marks}`).toContain(key(p))
            now = apply(now, ps)
          } else if (s.kind === 'break') {
            expect((s.cells?.length ?? 0) + (s.dots?.length ?? 0) + (s.ends?.length ?? 0) + (s.loop ? 1 : 0) + (s.odd ? 1 : 0)).toBeGreaterThan(0)
            if (s.ends) {
              // The section is closed: no undecided edge leads out of it. Its loose ends are
              // exactly the ones listed, and there is an odd number of them.
              const inside = new Set((s.section ?? []).map(([x, y]) => y * (w + 1) + x))
              const ctx = contextFor(puzzle, now)
              for (const d of inside)
                for (let k = d * 4; k < d * 4 + 4; k++) {
                  const e = ctx.g.dotEdges[k]
                  if (e < 0 || now[e] !== 0) continue
                  const far = ctx.g.edgeDots[2 * e] === d ? ctx.g.edgeDots[2 * e + 1] : ctx.g.edgeDots[2 * e]
                  expect(inside.has(far), 'the section is closed').toBe(true)
                }
              const loose = [...inside].filter((d) => ctx.deg[d] === 1).sort((a, b) => a - b)
              expect(loose).toEqual(s.ends.map(([x, y]) => y * (w + 1) + x).sort((a, b) => a - b))
              expect(loose.length % 2).toBe(1)
            }
            if (s.odd) {
              const edges = walked(w, h, s.odd)
              // One column of horizontal edges, top to bottom: outside to outside.
              expect(edges.every((e) => now[e] === 1)).toBe(true)
              expect(edges.length).toBe(h + 1)
              expect(edges.length % 2).toBe(1)
            }
            if (s.loop) expect(findProblems(puzzle, now).loop.length).toBeGreaterThan(0)
            for (const [x, y] of s.dots ?? []) {
              const { lines, open } = around(now, dotEdges(w, h, x, y))
              expect(lines > 2 || (lines === 1 && open === 0), `dot ${x},${y} is broken`).toBe(true)
            }
            for (const [x, y] of s.cells ?? []) {
              const clue = puzzle.clues[y * w + x]!
              const { lines, open } = around(now, cellEdges(w, h, x, y))
              // With a closed loop nothing more can be drawn.
              const reachable = lines + (s.loop ? 0 : open)
              expect(lines > clue || reachable < clue, `clue ${x},${y} is broken`).toBe(true)
            }
          } else if (s.kind === 'arrange') shown.push(ps)
          else if (s.kind === 'shared') {
            const lines = shown.map((a) => a.filter((p) => p.mark === 1).map((p) => p.edge).sort((a, b) => a - b))
            expect(lines.map(String).sort()).toEqual(arrangements(board))
            for (const p of ps) {
              if (p.mark === 1) expect(lines.every((l) => l.includes(p.edge))).toBe(true)
              else for (const a of shown) expect(deduced('dot-full', puzzle, apply(base, a))).toContain(key(p))
            }
            const common = lines[0].filter((e) => lines.every((l) => l.includes(e)))
            expect(ps.filter((p) => p.mark === 1).map((p) => p.edge).sort((a, b) => a - b)).toEqual(common)
          } else if (s.kind === 'so' && right) for (const p of ps) expect(right).toContain(key(p))
          else if (s.kind === 'so') for (const p of ps) expect(steps[0].kind === 'suppose' && parseMarks(w, h, steps[0].marks)).toEqual([{ edge: p.edge, mark: p.mark === 1 ? 2 : 1 }])
        }
      }
    })
})
