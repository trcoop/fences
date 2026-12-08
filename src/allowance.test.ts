import { beforeEach, describe, expect, it } from 'vitest'
import { afterUndo, checksLeft, hintsLeft, loadUses, NO_USES, restartUses, saveUses, takeCheck, takeHint, type Uses } from './allowance'
import type { Difficulty } from './engine/difficulty'
import type { Puzzle } from './engine/puzzle'

const puzzle = (n: number, difficulty: Difficulty = 'medium'): Puzzle => ({ id: 'a', width: n, height: n, clues: [], difficulty })
const p = puzzle(7)
const spend = (u: Uses, ...sigs: string[]) => sigs.reduce((x, s) => takeHint(p, x, s)!, u)

beforeEach(() => {
  const data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('allowance', () => {
  it('gives hints by board area, never above 10', () => {
    for (const [n, hints] of [[5, 3], [7, 3], [8, 4], [10, 4], [15, 5], [25, 7], [30, 10], [50, 10]])
      expect(hintsLeft(puzzle(n), NO_USES), `${n}`).toBe(hints)
  })

  it('is unlimited on Beginner', () => {
    const b = puzzle(5, 'beginner')
    expect(hintsLeft(b, NO_USES)).toBe(Infinity)
    expect(checksLeft(b, takeCheck(b, NO_USES, false, 's'))).toBe(Infinity)
  })

  it('stops when hints run out, but re-opening the last one is free', () => {
    const u = spend(NO_USES, 'a', 'b', 'c')
    expect(hintsLeft(p, u)).toBe(0)
    expect(takeHint(p, u, 'd')).toBeNull()
    expect(takeHint(p, u, 'c')).toBe(u)
  })

  it('charges only wrong checks, once per position', () => {
    expect(checksLeft(p, takeCheck(p, NO_USES, true, 'a'))).toBe(3)
    const once = takeCheck(p, NO_USES, false, 'a')
    expect(checksLeft(p, takeCheck(p, once, false, 'a'))).toBe(2)
    expect(checksLeft(p, takeCheck(p, once, false, 'b'))).toBe(1)
  })

  it('survives a reload', () => {
    saveUses('a', spend(NO_USES, 'a'))
    expect(hintsLeft(p, loadUses('a'))).toBe(2)
  })

  it('is restored by Restart, and spent again if the Restart is undone', () => {
    const u = restartUses(spend(NO_USES, 'a', 'b'), 5)
    expect(hintsLeft(p, u)).toBe(3)
    expect(afterUndo(u, 5, false)).toBe(u)
    expect(hintsLeft(p, afterUndo(u, 4, true))).toBe(1)
  })

  it('adds bought extras, which Restart keeps', () => {
    const u = { ...NO_USES, extra: { hints: 2, checks: 1 } }
    expect(hintsLeft(p, restartUses(u, 1))).toBe(5)
    expect(checksLeft(p, u)).toBe(4)
  })
})
