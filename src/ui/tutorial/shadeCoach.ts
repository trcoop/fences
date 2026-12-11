import { noShades, SHADE_OUTSIDE, type Shade } from '../../engine/shading'
import type { StepBoard } from './types'

/** The step board's shading as the player has it, and whether taps shade. */
export interface ShadingNow {
  shades: Shade[]
  on: boolean
}

/** What to do next with shading: tap the toggle, or a cell. */
export interface ShadeCue {
  /** The shading button should be tapped. */
  toggle?: boolean
  cells?: number[]
  say: string
}

const startShades = (b: StepBoard) => b.shade?.start ?? noShades(b.puzzle.width * b.puzzle.height)

/** The shading a step asks for: its start plus each wanted cell. */
export function shadeGoal(b: StepBoard): Shade[] {
  const goal = startShades(b).slice()
  for (const w of b.shade?.want ?? []) goal[w.cell] = w.shade
  return goal
}

/** True when the shading is exactly as asked (always for steps without shading). */
export function shadesDone(b: StepBoard, shades: Shade[]): boolean {
  if (!b.shade) return true
  const goal = shadeGoal(b)
  return goal.every((s, c) => shades[c] === s)
}

/** Cells shaded other than asked. Inside on the way to an asked-for outside is fine. */
export function wrongCells(b: StepBoard, shades: Shade[]): number[] {
  if (!b.shade) return []
  const start = startShades(b)
  const want = new Map((b.shade.want ?? []).map((w) => [w.cell, w.shade]))
  const out: number[] = []
  shades.forEach((s, c) => {
    if (s === start[c]) return
    const w = want.get(c)
    if (w === s || (w === SHADE_OUTSIDE && s === 1)) return
    out.push(c)
  })
  return out
}

/** Taps to cycle a cell from one shade to another (inside -> outside -> clear). */
const tapsBetween = (from: Shade, to: Shade) => (to - from + 3) % 3
const times = (n: number) => (n === 1 ? 'once' : 'twice')
const COLOR = ['clear', 'green', 'purple']

/** A calm word after a wrong shade: what to tap to put it right. */
export function shadeNote(b: StepBoard, shades: Shade[]): string | null {
  const c = wrongCells(b, shades)[0]
  if (c === undefined) return null
  const back = startShades(b)[c]
  const w = b.shade?.want?.find((x) => x.cell === c)
  if (w) return `Not quite: that square should be ${COLOR[w.shade]}. Tap it ${times(tapsBetween(shades[c], w.shade))} more.`
  return `Not quite: that square isn’t asked for. Tap it ${times(tapsBetween(shades[c], back))} more to ${back ? 'put it back' : 'clear it'}.`
}

export const TO_LINES = 'Tap the glowing shade button to go back to lines.'

/**
 * The shading still to do, in the order the step lists it (as its text does):
 * first anything shaded wrongly, then each wanted cell. Null once the shading is right.
 */
export function shadeCue(b: StepBoard, now: ShadingNow): ShadeCue | null {
  if (!b.shade) return null
  const { shades, on } = now
  const wrong = wrongCells(b, shades)[0]
  const w = b.shade.want?.find((x) => shades[x.cell] !== x.shade)
  if (wrong === undefined && !w) return null
  if (!on) return { toggle: true, say: 'Tap the glowing shade button to start shading.' }
  if (wrong !== undefined) {
    const to = b.shade.want?.find((x) => x.cell === wrong)?.shade ?? startShades(b)[wrong]
    return { cells: [wrong], say: `Tap the glowing square ${times(tapsBetween(shades[wrong], to))} to fix it.` }
  }
  const taps = tapsBetween(shades[w!.cell], w!.shade)
  if (shades[w!.cell] !== 0) return { cells: [w!.cell], say: `Tap it ${times(taps)} more for ${COLOR[w!.shade]}.` }
  return { cells: [w!.cell], say: `Tap the glowing square ${times(taps)} for ${COLOR[w!.shade]}.` }
}
