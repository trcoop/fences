import { RULES, type Ctx, type Deduction, type Rule } from '../rules/index'
import type { Placement } from './types'

/** Rules that only cross off sides already decided; hints group these instead of showing them one at a time. */
export const TRIVIAL = new Set(['cell-done', 'dot-full', 'dot-dead-end'])

export interface Found {
  rule: Rule
  at: number
  d: Deduction
}

function places(rule: Rule, ctx: Ctx): number {
  return rule.scope === 'cell' ? ctx.g.cells : rule.scope === 'dot' ? ctx.g.dots : 1
}

/** The first deduction by the easiest non-trivial rule, scanning the whole board. */
export function firstFind(ctx: Ctx): Found | null {
  for (const rule of RULES) {
    if (TRIVIAL.has(rule.id)) continue
    const n = places(rule, ctx)
    for (let at = 0; at < n; at++) {
      const d = rule.find(ctx, rule.scope === 'board' ? -1 : at)
      if (d && !d.conflict) return { rule, at: rule.scope === 'board' ? -1 : at, d }
    }
  }
  return null
}

/** Every cross that follows from trivial rules alone, repeated until nothing changes. */
export function trivialCrosses(ctx: Ctx): Placement[] {
  const m = ctx.m.slice()
  const work: Ctx = { ...ctx, m }
  const rules = RULES.filter((r) => TRIVIAL.has(r.id))
  const out: Placement[] = []
  for (let changed = true; changed; ) {
    changed = false
    for (const rule of rules) {
      const n = places(rule, work)
      for (let at = 0; at < n; at++) {
        const d = rule.find(work, at)
        if (!d || d.conflict) continue
        for (const p of d.edges) {
          if (m[p.edge] !== 0) continue
          m[p.edge] = p.mark
          out.push(p)
          changed = true
        }
      }
    }
  }
  return out
}
