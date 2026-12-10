import { beforeEach, describe, expect, it } from 'vitest'
import { edgeCount } from './engine/board'
import { addDays } from './engine/calendar'
import { newGame } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { addDaily, addPastDaily, loadDaily, loadPastDaily, MAX_SOLVED_PAST, prunePastDaily } from './dailyStore'
import { saveGame, storageKey } from './storage'

let data: Map<string, string>
const today = '2026-12-09'
type Level = 'easy' | 'hard'
const puzzle = (date: string, d: Level): Puzzle => ({
  id: `d-${date}-${d}`,
  width: 5,
  height: 5,
  clues: new Array(25).fill(null),
  difficulty: d,
})
/** Saves progress: one line, or solved. */
function play(p: Puzzle, solved = false) {
  const g = newGame(edgeCount(p.width, p.height))
  g.marks[0] = 1
  saveGame(p, g, solved)
}
const ids = (ps: Puzzle[]) => ps.map((p) => p.id)

beforeEach(() => {
  data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('daily store: today', () => {
  it('starts empty', () => {
    expect(loadDaily(today)).toEqual([])
  })

  it('keeps today’s puzzles in level order, once each', () => {
    addDaily(today, puzzle(today, 'hard'))
    addDaily(today, puzzle(today, 'easy'))
    addDaily(today, puzzle(today, 'easy'))
    expect(ids(loadDaily(today))).toEqual([`d-${today}-easy`, `d-${today}-hard`])
  })

  it('on a new day, keeps yesterday’s started and solved puzzles and drops the untouched ones', () => {
    const y = '2026-12-08'
    const [easy, hard] = [puzzle(y, 'easy'), puzzle(y, 'hard')]
    addDaily(y, easy)
    addDaily(y, hard)
    play(easy)
    data.set(storageKey(hard.id), JSON.stringify({ v: 0 }))
    data.set(storageKey('b-beginner-5x5'), '{}')
    expect(loadDaily(today)).toEqual([])
    expect(ids(loadPastDaily())).toEqual([easy.id])
    expect(data.has(storageKey(easy.id))).toBe(true)
    expect(data.has(storageKey(hard.id))).toBe(false)
    expect(data.has(storageKey('b-beginner-5x5'))).toBe(true)
    // A puzzle finished late for the old day doesn't come back as today's.
    addDaily(y, puzzle(y, 'hard'))
    expect(loadDaily(today)).toEqual([])
  })

  it('tolerates damaged data', () => {
    data.set('fences:v1:daily', '{"date":"2026-12-09","puzzles":[{"id":1}, null]')
    expect(loadDaily(today)).toEqual([])
    data.set('fences:v1:daily', '{"date":"2026-12-09","puzzles":[{"id":"x"}, null]}')
    expect(loadDaily(today)).toEqual([])
    data.set('fences:v1:daily-past', '[{"id":"x"},3')
    expect(loadPastDaily()).toEqual([])
  })
})

describe('daily store: past days', () => {
  it('adds an earlier day’s puzzle once, in date then level order', () => {
    addPastDaily(puzzle('2026-12-05', 'hard'), today)
    addPastDaily(puzzle('2026-12-03', 'hard'), today)
    addPastDaily(puzzle('2026-12-05', 'easy'), today)
    addPastDaily(puzzle('2026-12-05', 'easy'), today)
    expect(ids(loadPastDaily())).toEqual(['d-2026-12-03-hard', 'd-2026-12-05-easy', 'd-2026-12-05-hard'])
  })

  it('leaves today and later days alone', () => {
    addPastDaily(puzzle(today, 'easy'), today)
    addPastDaily(puzzle('2026-12-10', 'easy'), today)
    addPastDaily({ ...puzzle(today, 'easy'), id: 'g-1' }, today)
    expect(loadPastDaily()).toEqual([])
  })

  it('prunes untouched past puzzles (they come back from their seed), except the one open', () => {
    const [a, b, c] = [puzzle('2026-12-02', 'easy'), puzzle('2026-12-03', 'easy'), puzzle('2026-12-04', 'hard')]
    for (const p of [a, b, c]) addPastDaily(p, today)
    play(a)
    prunePastDaily(c.id)
    expect(ids(loadPastDaily())).toEqual([a.id, c.id])
    prunePastDaily()
    expect(ids(loadPastDaily())).toEqual([a.id])
  })

  it('never drops a started past puzzle; keeps only the newest solved ones past the cap', () => {
    const started = puzzle('2026-12-01', 'hard')
    addPastDaily(started, today)
    play(started)
    // Plenty of distinct solved days, more than the cap.
    const many = Array.from({ length: MAX_SOLVED_PAST + 3 }, (_, i) => puzzle(addDays('2025-01-01', i), 'easy'))
    for (const p of many) {
      addPastDaily(p, today)
      play(p, true)
    }
    prunePastDaily()
    const kept = ids(loadPastDaily())
    expect(kept).toContain(started.id)
    expect(kept).toHaveLength(MAX_SOLVED_PAST + 1)
    expect(kept).not.toContain(many[0].id)
    expect(kept).toContain(many.at(-1)!.id)
    expect(data.has(storageKey(many[0].id))).toBe(false)
  })
})
