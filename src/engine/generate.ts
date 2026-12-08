import { allowance, levelOf, minChains, type Allowance, type Difficulty } from './difficulty'
import { difficultyOf } from './grade'
import { contextFor } from './context'
import { clueGapLimit, largestSquare, loopGap, loopGapLimit } from './emptiness'
import { getGrid } from './grid'
import { randomRegion, regionClues, regionMarks } from './loop'
import type { Mark, Puzzle } from './puzzle'
import { rng, shuffle } from './random'
import { Solver, solveWith } from './solver'

export const MIN_SIZE = 5
export const MAX_SIZE = 50

export interface GenerateProgress {
  /** 0..1 within the current attempt. */
  fraction: number
  attempt: number
}

export interface GenerateOptions {
  width: number
  height: number
  difficulty: Difficulty
  seed: number
  onProgress?: (p: GenerateProgress) => void
  /** Fresh loops to try before giving up. */
  maxAttempts?: number
}

export class GenerateError extends Error {}

/**
 * Makes a puzzle with exactly one solution that needs the requested level of
 * logic, not less: draw a random loop, give every clue, then remove clues while
 * the human-style solver can still finish using only that level's rules and
 * 50/50 limits. No large area is left untouched by the loop or without clues
 * (see emptiness.ts). Seeded and deterministic.
 */
export function generate(o: GenerateOptions): Puzzle {
  const { width: w, height: h, difficulty } = o
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < MIN_SIZE || h < MIN_SIZE || w > MAX_SIZE || h > MAX_SIZE)
    throw new GenerateError(`Sizes go from ${MIN_SIZE} to ${MAX_SIZE}.`)
  const r = rng(o.seed)
  const cells = w * h
  const allow = allowance(difficulty, cells)
  const attempts = o.maxAttempts ?? 12
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const inside = randomRegion(w, h, r)
    const sol = regionMarks(w, h, inside)
    if (loopGap(w, h, sol) > loopGapLimit(w, h)) continue
    const clues: (number | null)[] = regionClues(w, h, inside)
    const p: Puzzle = { id: `g-${w}x${h}-${difficulty}-${o.seed >>> 0}`, width: w, height: h, clues, difficulty }
    if (!solveWith(p, allow).solved) continue
    reduce(p, allow, sol, r, (fraction) => o.onProgress?.({ fraction, attempt }))
    // Tests started part-way; confirm from scratch.
    if (!solveWith(p, allow).solved) continue
    const full = solveWith(p, allowance('expert', cells))
    if (levelOf(difficultyOf(full, cells)) !== levelOf(difficulty)) continue
    if (difficulty !== 'hard' || full.chains >= minChains(cells)) return p
  }
  throw new GenerateError(`Couldn't make a ${difficulty} puzzle at ${w} × ${h}. Try a bigger board.`)
}

/**
 * Removes clues, in random order, while the puzzle stays solvable within `allow`
 * and no square without clues grows past the limit.
 * Each removal is first checked quickly on a window around the clue with the
 * rest of the board known; a clue that fails there stays. Removals are then
 * confirmed on the whole board in batches; a failing batch is split in half
 * until the clues that can't go are found and put back.
 */
function reduce(p: Puzzle, allow: Allowance, sol: Uint8Array, r: () => number, progress: (f: number) => void) {
  const { width: w, height: h, clues } = p
  const total = w * h
  const g = getGrid(w, h)
  const radius = allow.lookLength ? 12 : 6
  const batchSize = Math.max(12, Math.round(total / 100))
  let unverified: number[] = []
  const saved = clues.slice()
  const gapLimit = clueGapLimit(w, h)

  // Whether removing clue c would leave a square without clues over the limit (any such square lies in this window).
  const opensGap = (c: number) => {
    const x0 = Math.max(0, (c % w) - gapLimit), y0 = Math.max(0, Math.floor(c / w) - gapLimit)
    const ww = Math.min(w, (c % w) + gapLimit + 1) - x0, wh = Math.min(h, Math.floor(c / w) + gapLimit + 1) - y0
    return largestSquare(ww, wh, (i) => clues[(y0 + Math.floor(i / ww)) * w + x0 + (i % ww)] == null) > gapLimit
  }

  const windowSolves = (c: number) => {
    const cx = c % w, cy = Math.floor(c / w)
    const m = sol.slice()
    const dots = new Set<number>()
    for (let y = Math.max(0, cy - radius); y <= Math.min(h - 1, cy + radius); y++)
      for (let x = Math.max(0, cx - radius); x <= Math.min(w - 1, cx + radius); x++) {
        for (let i = 0; i < 4; i++) m[g.cellEdges[(y * w + x) * 4 + i]] = 0
        for (let i = 0; i < 4; i++) dots.add(g.edgeDots[2 * g.cellEdges[(y * w + x) * 4 + i]])
      }
    return new Solver(p, allow).startFrom(contextFor(p, m as unknown as Mark[]), dots).run().solved
  }

  // Confirms removals on the whole board; on failure, splits the group in half and retries each.
  // Returns whether every removal stayed. `fails` means this exact position is already known not to solve.
  const confirm = (group: number[], fails = false): boolean => {
    if (!fails && solveWith(p, allow).solved) return true
    for (const c of group) clues[c] = saved[c]
    if (group.length === 1) return false
    const mid = group.length >> 1
    const first = group.slice(0, mid), second = group.slice(mid)
    for (const c of first) clues[c] = null
    // If the whole first half stays out, removing the second recreates the position that just failed.
    const allFirst = confirm(first)
    for (const c of second) clues[c] = null
    confirm(second, allFirst)
    return false
  }
  const verify = () => {
    if (unverified.length) confirm(unverified)
    unverified = []
  }

  const order = shuffle([...Array(total).keys()], r)
  order.forEach((c, i) => {
    clues[c] = null
    if (!opensGap(c) && windowSolves(c)) {
      unverified.push(c)
      if (unverified.length >= batchSize) verify()
    } else clues[c] = saved[c]
    progress((i + 1) / total)
  })
  verify()
}
