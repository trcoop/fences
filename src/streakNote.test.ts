import { beforeEach, describe, expect, it } from 'vitest'
import { SEEN_KEY, dismissStreakNote, streakMessage, takeStreakNote } from './streakNote'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null }
  setItem(k: string, v: string) { this.data.set(k, String(v)) }
  removeItem(k: string) { this.data.delete(k) }
}

const today = '2026-12-09'
/** Days solved: the n days before today (today itself if `withToday`). */
const run = (n: number, withToday = false) => {
  const out: string[] = []
  for (let i = withToday ? 0 : 1; out.length < n; i++) out.push(new Date(Date.UTC(2026, 11, 9 - i)).toISOString().slice(0, 10))
  return out
}

let store: MemoryStorage
beforeEach(() => {
  store = new MemoryStorage()
  ;(globalThis as { localStorage?: unknown }).localStorage = store
})

describe('streak message', () => {
  it('welcomes a first-timer', () => {
    expect(streakMessage([], today)).toMatch(/welcome/i)
  })

  it('starts over gently after a break, without guilt', () => {
    const m = streakMessage(['2026-12-01', '2026-12-02'], today)
    expect(m).toMatch(/fresh start|new streak/i)
    expect(m).not.toMatch(/lost|broke|miss/i)
  })

  it('nudges when today would extend the streak', () => {
    expect(streakMessage(run(3), today)).toMatch(/today's daily makes it 4/i)
  })

  it('varies with the streak length', () => {
    const texts = [1, 2, 3, 7, 14, 30, 100].map((n) => streakMessage(run(n), today))
    expect(new Set(texts).size).toBe(texts.length)
    expect(streakMessage(run(7), today)).toMatch(/week/i)
    expect(streakMessage(run(30), today)).toMatch(/month/i)
  })

  it('celebrates once today is already solved', () => {
    const m = streakMessage(run(5, true), today)
    expect(m).toMatch(/5/)
    expect(m).not.toMatch(/makes it/i)
  })

  it('stays short', () => {
    for (const days of [[], ['2026-11-01'], ...[1, 2, 3, 4, 7, 10, 14, 30, 50, 100, 365, 400].map((n) => run(n))])
      expect(streakMessage(days, today).length).toBeLessThanOrEqual(80)
  })
})

describe('once a day', () => {
  it('shows on the first open of the day and remembers it', () => {
    expect(takeStreakNote(today, [])).toMatch(/welcome/i)
    expect(store.getItem(SEEN_KEY)).toBe(today)
  })

  it('keeps showing in the same session until dismissed', () => {
    takeStreakNote(today, [])
    expect(takeStreakNote(today, [])).not.toBeNull()
    dismissStreakNote()
    expect(takeStreakNote(today, [])).toBeNull()
  })

  it('does not show again after a reload the same day', () => {
    store.setItem(SEEN_KEY, today)
    expect(takeStreakNote(today, [], true)).toBeNull()
  })

  it('shows again the next day', () => {
    store.setItem(SEEN_KEY, '2026-12-08')
    expect(takeStreakNote(today, [], true)).not.toBeNull()
  })

  it('a far-future seen date keeps it hidden', () => {
    store.setItem(SEEN_KEY, '9999-12-31')
    expect(takeStreakNote(today, [], true)).toBeNull()
  })
})
