import { beforeEach, expect, it } from 'vitest'
import { loadTheme, setTheme } from './theme'

beforeEach(() => {
  const data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
  const attrs = new Map<string, string>()
  ;(globalThis as { document?: unknown }).document = {
    documentElement: { setAttribute: (k: string, v: string) => attrs.set(k, v), removeAttribute: (k: string) => attrs.delete(k) },
    querySelectorAll: () => [],
  }
})

it('defaults to matching the device', () => {
  expect(loadTheme()).toBe('auto')
})

it('remembers a forced choice and returns to auto', () => {
  setTheme('dark')
  expect(loadTheme()).toBe('dark')
  setTheme('light')
  expect(loadTheme()).toBe('light')
  setTheme('auto')
  expect(loadTheme()).toBe('auto')
})
