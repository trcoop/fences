import { beforeEach, describe, expect, it } from 'vitest'
import type { Puzzle } from './engine/puzzle'
import type { ShadeCheckpoints } from './engine/shadeCheckpoints'
import { emptyShadeHistory, recordShades, type ShadeHistory } from './engine/shadeHistory'
import type { Shade } from './engine/shading'
import { loadShading, saveShading } from './shadeStore'
import { removeGame, shadeKey } from './storage'

const p: Puzzle = { id: 'p1', width: 2, height: 2, clues: [null, 1, null, 2] }
const none = emptyShadeHistory()
const sv = (shades: Shade[], history: ShadeHistory = none, checkpoints: ShadeCheckpoints = []) => ({ shades, history, checkpoints })
let data: Map<string, string>

beforeEach(() => {
  data = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
})

describe('shade store', () => {
  it('starts clear', () => {
    expect(loadShading(p)).toEqual(sv([0, 0, 0, 0]))
  })

  it('round-trips per puzzle', () => {
    saveShading(p.id, sv([1, 0, 2, 0]))
    expect(loadShading(p)).toEqual(sv([1, 0, 2, 0]))
    expect(loadShading({ ...p, id: 'p2' })).toEqual(sv([0, 0, 0, 0]))
  })

  it('keeps the undo history with the shading', () => {
    const history = recordShades(none, [0, 0, 0, 0], [1, 1, 0, 0])
    saveShading(p.id, sv([1, 1, 0, 0], history))
    expect(loadShading(p)).toEqual(sv([1, 1, 0, 0], history))
  })

  it('keeps the history after a clear, so Undo can bring the shading back', () => {
    const history = recordShades(none, [1, 2, 0, 0], [0, 0, 0, 0])
    saveShading(p.id, sv([0, 0, 0, 0], history))
    expect(loadShading(p).history).toEqual(history)
  })

  it('reads older saves without history', () => {
    data.set(shadeKey(p.id), '1020')
    expect(loadShading(p)).toEqual(sv([1, 0, 2, 0]))
  })

  it('keeps the shading when only its history is damaged', () => {
    data.set(shadeKey(p.id), '1020|zz9/')
    expect(loadShading(p)).toEqual(sv([1, 0, 2, 0]))
  })

  it('keeps the shading without history when storage is too full for both', () => {
    const setItem = (k: string, v: string) => {
      if (v.includes('|')) throw new Error('full')
      data.set(k, v)
    }
    ;(globalThis as { localStorage: { setItem: unknown } }).localStorage.setItem = setItem
    saveShading(p.id, sv([1, 0, 0, 0], recordShades(none, [0, 0, 0, 0], [1, 0, 0, 0])))
    expect(loadShading(p)).toEqual(sv([1, 0, 0, 0]))
  })

  it('removes the entry when nothing is shaded and there is no history', () => {
    saveShading(p.id, sv([1, 0, 0, 0]))
    saveShading(p.id, sv([0, 0, 0, 0]))
    expect(data.has(shadeKey(p.id))).toBe(false)
  })

  it('ignores damaged or wrong-sized data', () => {
    data.set(shadeKey(p.id), '01x0')
    expect(loadShading(p)).toEqual(sv([0, 0, 0, 0]))
    data.set(shadeKey(p.id), '012')
    expect(loadShading(p)).toEqual(sv([0, 0, 0, 0]))
    data.set(shadeKey(p.id), '012|01/')
    expect(loadShading(p)).toEqual(sv([0, 0, 0, 0]))
  })

  it('keeps the shading of each open checkpoint', () => {
    const history = recordShades(none, [0, 0, 0, 0], [1, 1, 0, 0])
    const cps = [sv([0, 0, 0, 0]), sv([1, 1, 0, 0], history)].map(({ shades, history }) => ({ shades, history }))
    saveShading(p.id, sv([1, 1, 2, 0], none, cps))
    expect(loadShading(p)).toEqual(sv([1, 1, 2, 0], none, cps))
  })

  it('keeps an empty checkpoint snapshot even with nothing shaded', () => {
    const cps = [{ shades: [0, 0, 0, 0] as Shade[], history: none }]
    saveShading(p.id, sv([0, 0, 0, 0], none, cps))
    expect(loadShading(p).checkpoints).toEqual(cps)
  })

  it('drops damaged snapshots but keeps the shading and history', () => {
    data.set(shadeKey(p.id), '1020|/|00x0:/')
    expect(loadShading(p)).toEqual(sv([1, 0, 2, 0]))
  })

  it('is forgotten with the puzzle', () => {
    saveShading(p.id, sv([1, 0, 2, 0], recordShades(none, [0, 0, 0, 0], [1, 0, 2, 0])))
    removeGame(p.id)
    expect(loadShading(p)).toEqual(sv([0, 0, 0, 0]))
  })
})
