import { beforeEach, describe, expect, it } from 'vitest'
import { resetSettingsCache } from './settings'
import { ASK_GAP_MS, IDLE_TIP_MS, MAX_ASKS, firstBeginnerBoard, idleAction, idleDelay } from './idleHint'

beforeEach(() => {
  const data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
  resetSettingsCache()
})

describe('pause hint', () => {
  it('pauses count only on the first Beginner board', () => {
    expect(firstBeginnerBoard('beginner', 0)).toBe(true)
    expect(firstBeginnerBoard('beginner', 1)).toBe(false)
    expect(firstBeginnerBoard('easy', 0)).toBe(false)
    expect(firstBeginnerBoard(undefined, 0)).toBe(false)
    expect(idleAction({ auto: true, shown: false, firstBoard: false, asks: 0 })).toBe(null)
  })

  it('the first long pause opens the hint, later ones ask', () => {
    const s = { auto: true, shown: false, firstBoard: true, asks: 0 }
    expect(idleAction(s)).toBe('show')
    expect(idleAction({ ...s, shown: true })).toBe('ask')
  })

  it('asks at most a few times a puzzle, and not too often', () => {
    const s = { auto: true, shown: true, firstBoard: true, asks: MAX_ASKS - 1 }
    expect(idleAction(s)).toBe('ask')
    expect(idleAction({ ...s, asks: MAX_ASKS })).toBe(null)
    expect(IDLE_TIP_MS).toBe(40_000)
    expect(idleDelay(0)).toBe(IDLE_TIP_MS)
    expect(idleDelay(1)).toBe(ASK_GAP_MS)
    expect(ASK_GAP_MS).toBeGreaterThanOrEqual(60_000)
    expect(ASK_GAP_MS).toBeLessThanOrEqual(90_000)
  })

  it("never with automatic hints off (Don't show me again)", () => {
    expect(idleAction({ auto: false, shown: false, firstBoard: true, asks: 0 })).toBe(null)
    expect(idleAction({ auto: false, shown: true, firstBoard: true, asks: 0 })).toBe(null)
  })
})
