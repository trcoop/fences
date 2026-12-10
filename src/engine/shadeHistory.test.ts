import { describe, expect, it } from 'vitest'
import {
  diffShades,
  emptyShadeHistory,
  parseShadeHistory,
  recordShades,
  redoShades,
  serializeShadeHistory,
  SHADE_HISTORY_MAX,
  undoShades,
  type ShadeHistory,
} from './shadeHistory'
import type { Shade } from './shading'

const sh = (...v: Shade[]) => v

describe('shading undo and redo', () => {
  it('records only the cells that changed', () => {
    expect(diffShades(sh(0, 1, 2), sh(1, 1, 0))).toEqual([
      { cell: 0, from: 0, to: 1 },
      { cell: 2, from: 2, to: 0 },
    ])
  })

  it('a change with no effect is no step', () => {
    const h = emptyShadeHistory()
    expect(recordShades(h, sh(1, 0), sh(1, 0))).toBe(h)
  })

  it('undoes and redoes a tap', () => {
    const h = recordShades(emptyShadeHistory(), sh(0, 0), sh(1, 0))
    const back = undoShades(sh(1, 0), h)!
    expect(back.shades).toEqual([0, 0])
    expect(back.history.past).toEqual([])
    const again = redoShades(back.shades, back.history)!
    expect(again.shades).toEqual([1, 0])
    expect(again.history).toEqual(h)
  })

  it('a whole patch is one step', () => {
    const h = recordShades(emptyShadeHistory(), sh(0, 2, 0, 1), sh(1, 1, 1, 1))
    expect(h.past).toHaveLength(1)
    expect(undoShades(sh(1, 1, 1, 1), h)!.shades).toEqual([0, 2, 0, 1])
  })

  it('a Clear is one step', () => {
    const h = recordShades(emptyShadeHistory(), sh(1, 2, 1), sh(0, 0, 0))
    expect(undoShades(sh(0, 0, 0), h)!.shades).toEqual([1, 2, 1])
  })

  it('a new step clears redo', () => {
    let h = recordShades(emptyShadeHistory(), sh(0, 0), sh(1, 0))
    h = recordShades(h, sh(1, 0), sh(1, 1))
    const u = undoShades(sh(1, 1), h)!
    expect(u.history.future).toHaveLength(1)
    const n = recordShades(u.history, u.shades, sh(2, 0))
    expect(n.future).toEqual([])
    expect(n.past).toHaveLength(2)
  })

  it('has nothing to undo or redo when empty', () => {
    expect(undoShades(sh(0), emptyShadeHistory())).toBeNull()
    expect(redoShades(sh(0), emptyShadeHistory())).toBeNull()
  })

  it('keeps only the newest steps', () => {
    let h = emptyShadeHistory()
    let s = sh(0)
    for (let i = 0; i < SHADE_HISTORY_MAX + 10; i++) {
      const next = sh(((s[0] + 1) % 3) as Shade)
      h = recordShades(h, s, next)
      s = next
    }
    expect(h.past).toHaveLength(SHADE_HISTORY_MAX)
  })

  it('round-trips through its stored form', () => {
    let h: ShadeHistory = recordShades(emptyShadeHistory(), sh(0, 0, 0, 0), sh(1, 1, 0, 2))
    h = recordShades(h, sh(1, 1, 0, 2), sh(0, 0, 0, 0))
    h = undoShades(sh(0, 0, 0, 0), h)!.history
    const raw = serializeShadeHistory(h)
    expect(parseShadeHistory(raw, 4)).toEqual(h)
    expect(parseShadeHistory(serializeShadeHistory(emptyShadeHistory()), 4)).toEqual(emptyShadeHistory())
  })

  it('stores large boards compactly', () => {
    const before = new Array<Shade>(900).fill(1)
    const h = recordShades(emptyShadeHistory(), before, new Array<Shade>(900).fill(0))
    expect(parseShadeHistory(serializeShadeHistory(h), 900)).toEqual(h)
    expect(serializeShadeHistory(h).length).toBeLessThan(900 * 4)
  })

  it('treats missing or damaged data as no history', () => {
    const empty = emptyShadeHistory()
    for (const bad of [null, undefined, 'x', '43/', '0x/', '05.05/', 'z3/', '00/', '13', '1/2/3', '9/']) {
      expect(parseShadeHistory(bad, 4)).toEqual(empty)
    }
  })
})
