import { beforeEach, describe, expect, it } from 'vitest'
import { saveLoopLength, savedLoopLength } from './loopLengths'

const data = new Map<string, string>()
beforeEach(() => {
  data.clear()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('loop lengths', () => {
  it('remembers a length per puzzle', () => {
    expect(savedLoopLength('a')).toBe(null)
    saveLoopLength('a', 40)
    saveLoopLength('b', 12)
    expect(savedLoopLength('a')).toBe(40)
    expect(savedLoopLength('b')).toBe(12)
  })
  it('survives broken storage', () => {
    data.set('fences.loopLengths', '{nope')
    expect(savedLoopLength('a')).toBe(null)
    expect(() => saveLoopLength('a', 3)).not.toThrow()
    expect(savedLoopLength('a')).toBe(3)
  })
})
