import { describe, expect, it } from 'vitest'
import { countSolutions } from './solve'
import { DAILY_SPECS, dailyDateOf, dailyId, dailySeed, dateKey, makeDaily } from './daily'

describe('daily', () => {
  it('names the device-local calendar date', () => {
    expect(dateKey(new Date(2026, 11, 9, 0, 0, 1))).toBe('2026-12-09')
    expect(dateKey(new Date(2026, 11, 9, 23, 59, 59))).toBe('2026-12-09')
    expect(dateKey(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01')
  })

  it('has one spec per level: 7x7 up to Medium, 10x10 for Hard and Expert', () => {
    expect(DAILY_SPECS.map((s) => `${s.difficulty} ${s.size}`)).toEqual(['beginner 7', 'easy 7', 'medium 7', 'hard 10', 'expert 10'])
  })

  it('seeds by date and level, the same everywhere', () => {
    expect(dailySeed('2026-12-09', 'medium')).toBe(dailySeed('2026-12-09', 'medium'))
    expect(dailySeed('2026-12-09', 'medium')).not.toBe(dailySeed('2026-12-10', 'medium'))
    expect(dailySeed('2026-12-09', 'medium')).not.toBe(dailySeed('2026-12-09', 'hard'))
    expect(dailySeed('2026-12-09', 'medium', 1)).not.toBe(dailySeed('2026-12-09', 'medium'))
  })

  it('reads the date back from a daily id', () => {
    expect(dailyId('2026-12-09', 'hard')).toBe('d-2026-12-09-hard')
    expect(dailyDateOf('d-2026-12-09-hard')).toBe('2026-12-09')
    expect(dailyDateOf('g-7x7-hard-12')).toBeNull()
  })

  it('makes the same puzzle for the same day, a different one the next', () => {
    const spec = DAILY_SPECS[2]
    const a = makeDaily('2026-12-09', spec)
    const b = makeDaily('2026-12-09', spec)
    expect(a).toEqual(b)
    expect(a.id).toBe('d-2026-12-09-medium')
    expect(a.width).toBe(7)
    expect(a.difficulty).toBe('medium')
    expect(countSolutions(a, 2)).toBe(1)
    expect(makeDaily('2026-12-10', spec).clues).not.toEqual(a.clues)
  })

  it('makes a 10x10 Expert daily', () => {
    const p = makeDaily('2026-12-09', DAILY_SPECS[4])
    expect([p.width, p.height, p.difficulty]).toEqual([10, 10, 'expert'])
  })
})
