import { beforeEach, describe, expect, it } from 'vitest'
import type { Mark } from './engine/puzzle'
import { markXTipSeen, resetSettingsCache, xTipSeen } from './settings'
import { X_TIP_LINES, wantsXTip } from './xTip'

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

  it('never for someone who has marked an x', () => {
    expect(wantsXTip(marks(12, 1), false)).toBe(false)
  })

  it('at most once ever', () => {
    expect(wantsXTip(marks(12, 0), true)).toBe(false)
    expect(xTipSeen()).toBe(false)
    markXTipSeen()
    expect(xTipSeen()).toBe(true)
  })
})
