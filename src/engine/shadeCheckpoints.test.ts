import { describe, expect, it } from 'vitest'
import {
  alignShadeCheckpoints,
  keepShadeCheckpoint,
  parseShadeCheckpoints,
  pushShadeCheckpoint,
  revertShadeCheckpoint,
  serializeShadeCheckpoints,
  type ShadeSnapshot,
} from './shadeCheckpoints'
import { emptyShadeHistory, recordShades } from './shadeHistory'
import type { Shade } from './shading'

const none = emptyShadeHistory()
const snap = (shades: Shade[], history = none): ShadeSnapshot => ({ shades, history })
const empty = snap([0, 0, 0, 0])

describe('shade checkpoints', () => {
  it('reverts to the shading saved when the checkpoint was set, history too', () => {
    const h1 = recordShades(none, [0, 0, 0, 0], [1, 0, 0, 0])
    const at = snap([1, 0, 0, 0], h1)
    const stack = pushShadeCheckpoint([], at)
    expect(revertShadeCheckpoint(stack)).toEqual({ stack: [], restored: at })
  })

  it('reverts to no shading when there was none at the checkpoint', () => {
    const stack = pushShadeCheckpoint([], empty)
    expect(revertShadeCheckpoint(stack)?.restored).toEqual(empty)
  })

  it('has nothing to revert to without a checkpoint', () => {
    expect(revertShadeCheckpoint([])).toBeNull()
  })

  it('keeps each nested level apart: keep the inner, then revert the outer', () => {
    const outer = snap([1, 0, 0, 0])
    const inner = snap([1, 2, 0, 0])
    let stack = pushShadeCheckpoint(pushShadeCheckpoint([], outer), inner)
    stack = keepShadeCheckpoint(stack)
    expect(stack).toEqual([outer])
    expect(revertShadeCheckpoint(stack)).toEqual({ stack: [], restored: outer })
  })

  it('reverting the inner level restores the inner snapshot only', () => {
    const outer = snap([1, 0, 0, 0])
    const inner = snap([1, 2, 0, 0])
    const r = revertShadeCheckpoint([outer, inner])
    expect(r).toEqual({ stack: [outer], restored: inner })
  })

  it('aligns to the open line checkpoints', () => {
    const a = snap([1, 0, 0, 0])
    const now = snap([2, 2, 0, 0])
    const stack = [a]
    expect(alignShadeCheckpoints(stack, 1, now)).toBe(stack)
    expect(alignShadeCheckpoints([a, now], 0, now)).toEqual([])
    expect(alignShadeCheckpoints(stack, 3, now)).toEqual([a, now, now])
  })

  it('round-trips through storage', () => {
    const stack = [empty, snap([1, 2, 0, 1], recordShades(none, [0, 0, 0, 0], [1, 2, 0, 1]))]
    const raw = serializeShadeCheckpoints(stack)
    expect(parseShadeCheckpoints(raw.split('|'), 4)).toEqual(stack)
  })

  it('drops every snapshot when one is damaged', () => {
    expect(parseShadeCheckpoints(['0000:/', '01x0:/'], 4)).toEqual([])
    expect(parseShadeCheckpoints(['000:/'], 4)).toEqual([])
  })
})
