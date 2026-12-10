import { describe, expect, it } from 'vitest'
import { addDays, canShowMonth, isPlayableDay, LAUNCH_DATE, monthGrid, monthOf, shiftMonth } from './calendar'
import { dailySeed, dateKey } from './daily'

describe('calendar', () => {
  it('starts at a fixed launch date', () => {
    expect(LAUNCH_DATE).toBe('2026-12-01')
  })

  it('adds days across month and year ends and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(addDays('2026-12-09', 0)).toBe('2026-12-09')
    expect(addDays('2026-11-30', 40)).toBe('2027-01-09')
  })

  it('names and moves between months', () => {
    expect(monthOf('2026-12-09')).toEqual({ year: 2026, month: 12 })
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 })
    expect(shiftMonth({ year: 2027, month: 3 }, -14)).toEqual({ year: 2026, month: 1 })
  })

  it('lays a month out in weeks, Monday first by default', () => {
    // 1 Dec 2026 is a Tuesday.
    const weeks = monthGrid({ year: 2026, month: 12 })
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(weeks.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null])
    expect(weeks.flat().filter(Boolean)).toHaveLength(31)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
  })

  it('can start weeks on Sunday', () => {
    const weeks = monthGrid({ year: 2026, month: 12 }, 0)
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'])
    // February 2026 starts on a Sunday: four full weeks.
    expect(monthGrid({ year: 2026, month: 2 }, 0)).toHaveLength(4)
    expect(monthGrid({ year: 2028, month: 2 }).flat().filter(Boolean)).toHaveLength(29)
  })

  it('plays days from launch up to today, never the future', () => {
    const today = '2027-01-05'
    expect(isPlayableDay('2026-11-30', today)).toBe(false)
    expect(isPlayableDay(LAUNCH_DATE, today)).toBe(true)
    expect(isPlayableDay('2026-12-31', today)).toBe(true)
    expect(isPlayableDay(today, today)).toBe(true)
    expect(isPlayableDay('2027-01-06', today)).toBe(false)
  })

  it('shows months from the launch month to this month', () => {
    const today = '2027-01-05'
    expect(canShowMonth({ year: 2026, month: 11 }, today)).toBe(false)
    expect(canShowMonth({ year: 2026, month: 12 }, today)).toBe(true)
    expect(canShowMonth({ year: 2027, month: 1 }, today)).toBe(true)
    expect(canShowMonth({ year: 2027, month: 2 }, today)).toBe(false)
  })

  it('keeps daily seeds stable across month boundaries', () => {
    // The same day, however it is reached, has the same seed.
    expect(dailySeed(addDays('2026-12-31', 1), 'hard')).toBe(dailySeed('2027-01-01', 'hard'))
    expect(dailySeed(dateKey(new Date(2026, 11, 32)), 'hard')).toBe(dailySeed('2027-01-01', 'hard'))
    expect(dailySeed(monthGrid({ year: 2027, month: 1 })[0].find(Boolean)!, 'easy')).toBe(dailySeed('2027-01-01', 'easy'))
    // Neighbouring days across the boundary differ.
    expect(dailySeed('2026-12-31', 'hard')).not.toBe(dailySeed('2027-01-01', 'hard'))
    // A fixed value: the seed scheme must never change, or everyone's old dailies would.
    expect(dailySeed('2026-12-09', 'medium')).toBe(2221185332)
  })
})
