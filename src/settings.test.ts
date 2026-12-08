import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, getSettings, loadSettings, markTutorialSeen, resetSettingsCache, setSetting, tutorialSeen } from './settings'
import { saveLastPuzzle } from './storage'

beforeEach(() => {
  const data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
  resetSettingsCache()
})

describe('settings', () => {
  it('defaults: impossible, dim and map on; auto-cross and piece colours off', () => {
    expect(loadSettings()).toEqual({ impossible: true, dimDone: true, overview: true, pieceColors: false, autoCross: false })
    expect(DEFAULT_SETTINGS).toEqual(loadSettings())
  })

  it('saves a change and notifies', () => {
    const before = getSettings()
    setSetting('autoCross', true)
    expect(getSettings()).not.toBe(before)
    resetSettingsCache()
    expect(getSettings().autoCross).toBe(true)
    expect(getSettings().dimDone).toBe(true)
  })

  it('ignores bad saved values', () => {
    localStorage.setItem('fences:v1:settings', '{"dimDone":"no","overview":false')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    localStorage.setItem('fences:v1:settings', '{"dimDone":"no","overview":false}')
    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, overview: false })
  })

  it('remembers that the tutorial was seen', () => {
    expect(tutorialSeen()).toBe(false)
    markTutorialSeen()
    expect(tutorialSeen()).toBe(true)
  })

  it('does not count as a first visit for someone who has already played', () => {
    saveLastPuzzle('p1')
    expect(tutorialSeen()).toBe(true)
  })
})
