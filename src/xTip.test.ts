import { beforeEach, describe, expect, it } from 'vitest'
import type { Mark } from './engine/puzzle'
import { markXTipSeen, resetSettingsCache, xTipSeen } from './settings'
import { ASK_GAP_MS, IDLE_TIP_MS, MAX_ASKS, X_TIP_LINES, firstBeginnerBoard, idleAction, idleDelay, wantsXTip } from './xTip'

beforeEach(() => {
  const data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
  resetSettingsCache()
})

const marks = (lines: number, xs: number): Mark[] => [...new Array(lines).fill(1), ...new Array(xs).fill(2), ...new Array(20).fill(0)]

describe('x tip', () => {
  it('shows after about 8 lines with no x at all', () => {
    expect(X_TIP_LINES).toBe(8)
    expect(wantsXTip(marks(7, 0), false)).toBe(false)
    expect(wantsXTip(marks(8, 0), false)).toBe(true)
    expect(wantsXTip(marks(12, 0), false)).toBe(true)
  })

  it('still shows with a stray x or two, while x\'s stay under one per four lines', () => {
    expect(wantsXTip(marks(8, 1), false)).toBe(true)
    expect(wantsXTip(marks(9, 2), false)).toBe(true)
    expect(wantsXTip(marks(8, 2), false)).toBe(false)
    expect(wantsXTip(marks(12, 3), false)).toBe(false)
    expect(wantsXTip(marks(7, 1), false)).toBe(false)
  })

  it('never for someone who marks x\'s often', () => {
    expect(wantsXTip(marks(12, 6), false)).toBe(false)
  })

  it('at most once ever', () => {
    expect(wantsXTip(marks(12, 0), true)).toBe(false)
    expect(xTipSeen()).toBe(false)
    markXTipSeen()
    expect(xTipSeen()).toBe(true)
  })

  it('never with automatic hints off', () => {
    expect(wantsXTip(marks(12, 0), false, false)).toBe(false)
  })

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
