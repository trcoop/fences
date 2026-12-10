import { beforeEach, describe, expect, it } from 'vitest'
import { dateKey } from './engine/calendar'
import { loadStats, recordSolve, recordVisit, seedStats, streaks } from './stats'

let data: Map<string, string>

beforeEach(() => {
  data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

const solve = (id: string, extra: Partial<Parameters<typeof recordSolve>[0]> = {}) =>
  recordSolve({ id, difficulty: 'easy', ms: 1000, timed: true, hinted: false, ...extra })

describe('stats', () => {
  it('starts at zero', () => {
    const s = loadStats()
    expect(s.solved.easy).toBe(0)
    expect(s.clean.expert).toBe(0)
    expect(s.ms).toBe(0)
    expect(s.days).toEqual([])
  })

  it('counts each puzzle once, by level, with and without hints', () => {
    solve('a')
    solve('a')
    solve('b', { hinted: true, difficulty: 'hard', ms: 500 })
    const s = loadStats()
    expect(s.solved.easy).toBe(1)
    expect(s.solved.hard).toBe(1)
    expect(s.clean.easy).toBe(1)
    expect(s.clean.hard).toBe(0)
    expect(s.ms).toBe(1500)
  })

  it('adds time only for fully timed solves', () => {
    solve('a', { timed: false, ms: 9000 })
    expect(loadStats().ms).toBe(0)
  })

  it('records the day of a daily solved on its own day', () => {
    solve('d-2026-12-09-easy', { on: '2026-12-09' })
    solve('d-2026-12-09-hard', { difficulty: 'hard', on: '2026-12-09' })
    solve('d-2026-12-07-easy', { on: '2026-12-07' })
    expect(loadStats().days).toEqual(['2026-12-07', '2026-12-09'])
  })

  it('counts an old day’s daily, but never backfills its streak day', () => {
    solve('d-2026-12-03-easy', { on: '2026-12-09' })
    const s = loadStats()
    expect(s.solved.easy).toBe(1)
    expect(s.ids).toContain('d-2026-12-03-easy')
    expect(s.days).toEqual([])
  })

  it('dates a solve today when no date is given', () => {
    const today = dateKey(new Date())
    solve(`d-${today}-easy`)
    expect(loadStats().days).toEqual([today])
  })

  it('tolerates damaged data', () => {
    data.set('fences:v1:stats', '{"ids":"x","solved":{"easy":"3","hard":2},"ms":-4,"days":[1,"2026-12-01"]}')
    const s = loadStats()
    expect(s.solved.easy).toBe(0)
    expect(s.solved.hard).toBe(2)
    expect(s.ms).toBe(0)
    expect(s.days).toEqual(['2026-12-01'])
    data.set('fences:v1:stats', '{not json')
    expect(loadStats().solved.hard).toBe(0)
    solve('a')
    expect(loadStats().solved.easy).toBe(1)
  })

  it('seeds once from puzzles solved before stats existed', () => {
    seedStats(() => [
      { id: 'a', difficulty: 'easy', ms: 2000, timed: true, hinted: false },
      { id: 'd-2026-12-08-medium', difficulty: 'medium', ms: 0, timed: false, hinted: true },
    ])
    let s = loadStats()
    expect(s.solved.easy).toBe(1)
    expect(s.clean.medium).toBe(0)
    expect(s.days).toEqual(['2026-12-08'])
    seedStats(() => [{ id: 'z', difficulty: 'easy', ms: 0, timed: false, hinted: false }])
    s = loadStats()
    expect(s.solved.easy).toBe(1)
  })
})

describe('daily streaks', () => {
  it('counts days in a row ending today, or yesterday if today is still open', () => {
    expect(streaks([], '2026-12-09')).toEqual({ current: 0, best: 0 })
    expect(streaks(['2026-12-08', '2026-12-09'], '2026-12-09')).toEqual({ current: 2, best: 2 })
    expect(streaks(['2026-12-07', '2026-12-08'], '2026-12-09')).toEqual({ current: 2, best: 2 })
    expect(streaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-07'], '2026-12-09')).toEqual({ current: 0, best: 3 })
  })

  it('runs across month and year ends', () => {
    expect(streaks(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')).toEqual({ current: 3, best: 3 })
    expect(streaks(['2027-02-28', '2027-03-01'], '2027-03-01').current).toBe(2)
  })
})

describe('opening the app', () => {
  it('counts the day once, and builds a streak', () => {
    recordVisit('2026-12-08')
    recordVisit('2026-12-09')
    recordVisit('2026-12-09')
    expect(loadStats().days).toEqual(['2026-12-08', '2026-12-09'])
    expect(streaks(loadStats().days, '2026-12-09').current).toBe(2)
  })
})
