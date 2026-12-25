import { contextFor } from './context'
import type { Puzzle } from './puzzle'
import { RULES } from './rules/index'

/** How many different moves the Beginner rules offer on the empty board: the places a player can start. */
export function openings(p: Puzzle): number {
  const ctx = contextFor(p, [])
  ctx.m = new Uint8Array(ctx.g.edges)
  const found = new Set<string>()
  for (const rule of RULES.filter((r) => r.level === 0))
    for (let at = 0; at < (rule.scope === 'cell' ? ctx.g.cells : ctx.g.dots); at++) {
      const d = rule.find(ctx, at)
      if (d && !d.conflict) found.add(d.edges.map((e) => e.edge).sort().join())
    }
  return found.size
}
