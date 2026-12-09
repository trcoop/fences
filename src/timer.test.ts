import { beforeEach, describe, expect, it } from 'vitest'
import { loadBests, recordBest } from './bestTimes'
import { edgeCount } from './engine/board'
import { apply, newGame, restart, undo } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { removeGame } from './storage'
import { createClock, formatDuration, formatTime, freshTimer, loadTimer, observe, saveTimer } from './timer'

const p: Puzzle = { id: 'p1', width: 2, height: 2, clues: [null, 1, null, 2], difficulty: 'beginner' }
const empty = newGame(edgeCount(2, 2))
const marked = apply(empty, 3)
let at = 0
const now = () => at

beforeEach(() => {
  at = 0
  const data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('clock', () => {
  it('counts from the first mark, only while visible, and stops when solved', () => {
    const c = createClock(freshTimer(), now)
    c.setVisible(true)
    at = 5000
    observe(c, p, empty, false)
    expect(c.get().ms).toBe(0)
    observe(c, p, marked, false)
    at = 7000
    c.setVisible(false)
    at = 20000
    c.setVisible(true)
    at = 21000
    expect(observe(c, p, marked, true)).toBe(true)
    at = 99000
    expect(c.get().ms).toBe(3000)
    expect(loadBests()).toEqual([{ width: 2, height: 2, difficulty: 'beginner', clean: 3000 }])
    // Undo and redo on a solved board records nothing more.
    expect(observe(c, p, marked, true)).toBe(false)
  })

  it('stops recording when undo goes back past a restart', () => {
    const again = restart(marked)
    const c = createClock(freshTimer(again.past.length), now)
    c.setVisible(true)
    observe(c, p, undo(again), false)
    at = 10
    expect(observe(c, p, undo(again), true)).toBe(false)
    expect(loadBests()).toEqual([])
  })
})

describe('saved timer', () => {
  it('round-trips and is removed with the game', () => {
    const t = { ms: 1234, started: true, done: false, aided: true, tracked: true, floor: 2 }
    saveTimer(p.id, t)
    expect(loadTimer(p, marked)).toEqual(t)
    removeGame(p.id)
    expect(loadTimer(p, empty)).toEqual(freshTimer())
  })

  it('does not track games partly played before timing existed', () => {
    expect(loadTimer(p, marked).tracked).toBe(false)
    expect(loadTimer(p, undo(marked)).tracked).toBe(false) // redo would restore it
    expect(loadTimer(p, restart(marked))).toEqual(freshTimer(2))
  })
})

describe('best times', () => {
  it('keeps the fastest, with and without help apart', () => {
    expect(recordBest(p, 500, false)).toBe(true)
    expect(recordBest(p, 900, false)).toBe(false)
    expect(recordBest(p, 100, true)).toBe(true)
    expect(loadBests()[0]).toMatchObject({ clean: 500, aided: 100 })
  })

  it('formats times', () => {
    expect([formatTime(0), formatTime(65999), formatTime(3_725_000)]).toEqual(['0:00', '1:05', '1:02:05'])
  })
})

describe('formatDuration', () => {
  it('reads as minutes, then hours and minutes', () => {
    expect(formatDuration(0)).toBe('0 min')
    expect(formatDuration(59_000)).toBe('0 min')
    expect(formatDuration(42 * 60_000)).toBe('42 min')
    expect(formatDuration(3 * 3600_000 + 5 * 60_000)).toBe('3 h 5 min')
  })
})
