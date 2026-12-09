import { beforeEach, describe, expect, it } from 'vitest'
import type { Puzzle } from './engine/puzzle'
import { addDaily, loadDaily } from './dailyStore'
import { storageKey } from './storage'

let data: Map<string, string>
const today = '2026-12-09'
const puzzle = (date: string, d: 'easy' | 'hard'): Puzzle => ({
  id: `d-${date}-${d}`,
  width: 5,
  height: 5,
  clues: new Array(25).fill(null),
  difficulty: d,
})

beforeEach(() => {
  data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('daily store', () => {
  it('starts empty', () => {
    expect(loadDaily(today)).toEqual([])
  })

  it('keeps today’s puzzles in level order, once each', () => {
    addDaily(today, puzzle(today, 'hard'))
    addDaily(today, puzzle(today, 'easy'))
    addDaily(today, puzzle(today, 'easy'))
    expect(loadDaily(today).map((p) => p.id)).toEqual([`d-${today}-easy`, `d-${today}-hard`])
  })

  it('drops yesterday’s puzzles and their progress when the date rolls over', () => {
    const y = '2026-12-08'
    addDaily(y, puzzle(y, 'easy'))
    data.set(storageKey(`d-${y}-easy`), '{}')
    data.set(storageKey('b-beginner-5x5'), '{}')
    expect(loadDaily(y)).toHaveLength(1)
    expect(loadDaily(today)).toEqual([])
    expect(data.has(storageKey(`d-${y}-easy`))).toBe(false)
    expect(data.has(storageKey('b-beginner-5x5'))).toBe(true)
    // A puzzle finished late for the old day doesn't come back.
    addDaily(y, puzzle(y, 'hard'))
    expect(loadDaily(today)).toEqual([])
  })

  it('tolerates damaged data', () => {
    data.set('fences:v1:daily', '{"date":"2026-12-09","puzzles":[{"id":1}, null]')
    expect(loadDaily(today)).toEqual([])
    data.set('fences:v1:daily', '{"date":"2026-12-09","puzzles":[{"id":"x"}, null]}')
    expect(loadDaily(today)).toEqual([])
  })
})
