import type { Shade } from './shading'

/**
 * Undo and redo for shading, apart from the line history: shading is only an
 * aid. A step is one tap, one drag stroke (the whole patch) or one Clear,
 * kept as the cells it changed with their shade before and after.
 */
export interface ShadeChange {
  cell: number
  from: Shade
  to: Shade
}
export type ShadeStep = ShadeChange[]

export interface ShadeHistory {
  past: ShadeStep[]
  future: ShadeStep[]
}

/** The most steps kept; the oldest go first. */
export const SHADE_HISTORY_MAX = 200

export const emptyShadeHistory = (): ShadeHistory => ({ past: [], future: [] })

/** The cells that differ between two shadings of the same board. */
export function diffShades(before: Shade[], after: Shade[]): ShadeStep {
  const step: ShadeStep = []
  for (let c = 0; c < after.length; c++) if (before[c] !== after[c]) step.push({ cell: c, from: before[c] ?? 0, to: after[c] })
  return step
}

/** Records going from `before` to `after` as one step; a new step drops what Redo could bring back. */
export function recordShades(h: ShadeHistory, before: Shade[], after: Shade[]): ShadeHistory {
  const step = diffShades(before, after)
  if (step.length === 0) return h
  return { past: [...h.past, step].slice(-SHADE_HISTORY_MAX), future: [] }
}

function apply(shades: Shade[], step: ShadeStep, side: 'from' | 'to'): Shade[] {
  const next = shades.slice()
  for (const ch of step) if (ch.cell < next.length) next[ch.cell] = ch[side]
  return next
}

export interface ShadeMove {
  shades: Shade[]
  history: ShadeHistory
}

/** Takes the last step back, or null when there is none. */
export function undoShades(shades: Shade[], h: ShadeHistory): ShadeMove | null {
  const step = h.past[h.past.length - 1]
  if (!step) return null
  return { shades: apply(shades, step, 'from'), history: { past: h.past.slice(0, -1), future: [step, ...h.future] } }
}

/** Does the last undone step again, or null when there is none. */
export function redoShades(shades: Shade[], h: ShadeHistory): ShadeMove | null {
  const step = h.future[0]
  if (!step) return null
  return { shades: apply(shades, step, 'to'), history: { past: [...h.past, step], future: h.future.slice(1) } }
}

export const hasShadeHistory = (h: ShadeHistory) => h.past.length > 0 || h.future.length > 0

/*
 * Stored compactly: past and future split by "/", steps by ",", changes by
 * "."; a change is the cell in base 36 then one digit, from * 3 + to.
 */
const encodeStep = (step: ShadeStep) => step.map((c) => c.cell.toString(36) + (c.from * 3 + c.to)).join('.')

export function serializeShadeHistory(h: ShadeHistory): string {
  return `${h.past.map(encodeStep).join(',')}/${h.future.map(encodeStep).join(',')}`
}

function parseStep(raw: string, cells: number): ShadeStep | null {
  const step: ShadeStep = []
  const seen = new Set<number>()
  for (const token of raw.split('.')) {
    const m = /^([0-9a-z]{1,6})([0-8])$/.exec(token)
    if (!m) return null
    const cell = parseInt(m[1], 36)
    const code = Number(m[2])
    const from = Math.floor(code / 3) as Shade
    const to = (code % 3) as Shade
    if (cell >= cells || from === to || seen.has(cell)) return null
    seen.add(cell)
    step.push({ cell, from, to })
  }
  return step
}

function parseSteps(raw: string, cells: number): ShadeStep[] | null {
  if (raw === '') return []
  const steps: ShadeStep[] = []
  for (const part of raw.split(',')) {
    const step = parseStep(part, cells)
    if (!step) return null
    steps.push(step)
  }
  return steps
}

/** Reads a stored history for a board of `cells`; anything damaged gives an empty one. */
export function parseShadeHistory(raw: string | null | undefined, cells: number): ShadeHistory {
  if (typeof raw !== 'string') return emptyShadeHistory()
  const halves = raw.split('/')
  if (halves.length !== 2) return emptyShadeHistory()
  const past = parseSteps(halves[0], cells)
  const future = parseSteps(halves[1], cells)
  if (!past || !future) return emptyShadeHistory()
  return { past: past.slice(-SHADE_HISTORY_MAX), future: future.slice(0, SHADE_HISTORY_MAX) }
}
