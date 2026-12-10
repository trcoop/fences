import { describe, expect, it } from 'vitest'
import { dayMark, levelStatus } from './dailyDays'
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
