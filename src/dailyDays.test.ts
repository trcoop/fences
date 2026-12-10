import { describe, expect, it } from 'vitest'
import { dayMark, levelStatus, nextDaily } from './dailyDays'
import type { Puzzle } from './engine/puzzle'

const solved = new Set(['d-2026-12-03-easy', 'd-2026-12-04-beginner', 'd-2026-12-04-easy', 'd-2026-12-04-medium', 'd-2026-12-04-hard', 'd-2026-12-04-expert', 'g-1'])

describe('daily days', () => {
  it('marks a day with all, some or none of its dailies solved', () => {
    expect(dayMark('2026-12-04', solved)).toBe('all')
    expect(dayMark('2026-12-03', solved)).toBe('some')
    expect(dayMark('2026-12-05', solved)).toBe('none')
  })

  it('gives a level’s status from its saved puzzle, or from stats once its save is gone', () => {
    const p: Puzzle = { id: 'd-2026-12-05-hard', width: 5, height: 5, clues: [], difficulty: 'hard' }
    const statusOf = () => 'progress' as const
    expect(levelStatus('2026-12-05', 'hard', [p], solved, statusOf)).toBe('progress')
    expect(levelStatus('2026-12-03', 'easy', [], solved, statusOf)).toBe('solved')
    expect(levelStatus('2026-12-03', 'hard', [], solved, statusOf)).toBe('new')
  })
})

describe('next daily', () => {
  const solvedSet = (ids: string[]) => (date: string, d: string) => ids.includes(`${date}-${d}`)

  it('goes to the next level of the same day, skipping solved ones', () => {
    const isSolved = solvedSet(['2026-12-03-beginner', '2026-12-03-easy'])
    expect(nextDaily('2026-12-03', 'beginner', '2026-12-09', isSolved)).toEqual({ date: '2026-12-03', difficulty: 'medium' })
  })

  it('after the last level, starts the next day at its first unsolved level', () => {
    const isSolved = solvedSet(['2026-12-04-beginner'])
    expect(nextDaily('2026-12-03', 'expert', '2026-12-09', isSolved)).toEqual({ date: '2026-12-04', difficulty: 'easy' })
  })

  it('skips days that are all solved and earlier unsolved levels of the same day', () => {
    const all = ['beginner', 'easy', 'medium', 'hard', 'expert']
    const isSolved = solvedSet([...all.map((d) => `2026-12-04-${d}`), '2026-12-03-hard', '2026-12-03-expert'])
    expect(nextDaily('2026-12-03', 'medium', '2026-12-09', isSolved)).toEqual({ date: '2026-12-05', difficulty: 'beginner' })
  })

  it('stops at today: null when everything up to today is solved', () => {
    const all = ['beginner', 'easy', 'medium', 'hard', 'expert']
    const isSolved = solvedSet(all.flatMap((d) => [`2026-12-08-${d}`, `2026-12-09-${d}`]))
    expect(nextDaily('2026-12-08', 'beginner', '2026-12-09', isSolved)).toBeNull()
    expect(nextDaily('2026-12-09', 'hard', '2026-12-09', solvedSet(['2026-12-09-expert']))).toBeNull()
  })
})
