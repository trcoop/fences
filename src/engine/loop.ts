import { findSquare, loopGapLimit } from './emptiness'
import { getGrid } from './grid'

/**
 * A random single loop, as the border of a region of cells. The region grows
 * one cell at a time and stays connected, hole-free and without diagonal
 * pinches, so its border is always exactly one loop. Growth prefers cells with
 * few inside neighbours (by a random amount per puzzle), which gives arms and
 * bays instead of a blob. Large areas the loop never touches are then broken up.
 */
const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]

export function randomRegion(w: number, h: number, r: () => number): Uint8Array {
  const inside = new Uint8Array(w * h)
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h
  const at = (x: number, y: number) => on(x, y) && inside[y * w + x] === 1
  const target = Math.max(2, Math.floor(w * h * (0.42 + r() * 0.18)))
  const bias = 0.08 + r() * 0.5

  const insideNeighbours = (x: number, y: number) => +at(x + 1, y) + +at(x - 1, y) + +at(x, y + 1) + +at(x, y - 1)

  /** Whether moving the cell to the other side keeps the border one loop. */
  const canFlip = (x: number, y: number) => {
    const was = at(x, y)
    // No 2x2 checkerboard (two cells touching only at a corner).
    const val = (cx: number, cy: number) => (cx === x && cy === y ? !was : at(cx, cy))
    for (const [cx, cy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
      const a = val(cx, cy), b = val(cx + 1, cy), c = val(cx, cy + 1), d = val(cx + 1, cy + 1)
      if (a === d && b === c && a !== b) return false
    }
    // It must touch the side it joins, and the cells it leaves around it must
    // stay joined: at most one separate run of them touching its sides (outside
    // runs reaching off the board are joined outside).
    const same = RING.map(([dx, dy]) => at(x + dx, y + dy) === was)
    if (![1, 3, 5, 7].some((k) => !same[k])) return false
    const s = same.indexOf(false)
    let runs = 0
    let offRun = false
    let inRun = false
    let side = false
    let off = false
    for (let i = 1; i <= 8; i++) {
      const k = (s + i) % 8
      if (same[k]) {
        if (!inRun) [inRun, side, off] = [true, false, false]
        if (k % 2 === 1) side = true
        if (!on(x + RING[k][0], y + RING[k][1])) off = true
      } else if (inRun) {
        inRun = false
        if (side) {
          if (off) offRun = true
          else runs++
        }
      }
    }
    return runs + (offRun ? 1 : 0) <= 1
  }

  const frontier: number[] = []
  const inFrontier = new Uint8Array(w * h)
  const push = (x: number, y: number) => {
    const i = y * w + x
    if (on(x, y) && !inside[i] && !inFrontier[i]) {
      inFrontier[i] = 1
      frontier.push(i)
    }
  }
  const add = (x: number, y: number) => {
    inside[y * w + x] = 1
    // Cells around it may have become addable (or not): recheck them.
    for (const [dx, dy] of RING) if (insideNeighbours(x + dx, y + dy) > 0) push(x + dx, y + dy)
  }

  add(Math.floor(r() * w), Math.floor(r() * h))
  let count = 1
  while (count < target && frontier.length) {
    let total = 0
    const weights = frontier.map((i) => {
      const wt = Math.pow(bias, Math.max(0, insideNeighbours(i % w, Math.floor(i / w)) - 1))
      total += wt
      return wt
    })
    let pick = r() * total
    let k = 0
    while (k < frontier.length - 1 && (pick -= weights[k]) > 0) k++
    const i = frontier[k]
    frontier[k] = frontier[frontier.length - 1]
    frontier.pop()
    inFrontier[i] = 0
    const x = i % w, y = Math.floor(i / w)
    if (!inside[i] && insideNeighbours(x, y) > 0 && canFlip(x, y)) {
      add(x, y)
      count++
    }
  }
  fillGaps(w, h, inside, at, canFlip)
  return inside
}

/**
 * Breaks up areas the loop never touches: while the largest such square is over
 * the limit, moves the nearest movable cell on the loop toward its centre to
 * the other side, cutting a bay (or arm) into it. Best effort; callers check.
 */
function fillGaps(w: number, h: number, inside: Uint8Array, at: (x: number, y: number) => boolean, canFlip: (x: number, y: number) => boolean) {
  const limit = loopGapLimit(w, h)
  const untouched = (c: number) => {
    const x = c % w, y = Math.floor(c / w), me = at(x, y)
    return at(x + 1, y) === me && at(x - 1, y) === me && at(x, y + 1) === me && at(x, y - 1) === me
  }
  const seen = new Int32Array(w * h)
  for (let step = 1; step <= w * h; step++) {
    const sq = findSquare(w, h, untouched)
    if (sq.side <= limit) return
    const half = sq.side >> 1
    const start = (sq.y + half) * w + sq.x + half
    const me = inside[start]
    // Breadth-first from the centre through cells on the same side.
    const queue = [start]
    seen[start] = step
    let flipped = false
    for (let q = 0; q < queue.length && !flipped; q++) {
      const c = queue[q], x = c % w, y = Math.floor(c / w)
      if (canFlip(x, y)) {
        inside[c] = 1 - me
        flipped = true
        break
      }
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const n = ny * w + nx
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && seen[n] !== step && inside[n] === me) {
          seen[n] = step
          queue.push(n)
        }
      }
    }
    if (!flipped) return
  }
}

/** Every clue for a region: how many of each cell's sides lie on the border. */
export function regionClues(w: number, h: number, inside: Uint8Array): number[] {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && inside[y * w + x] === 1
  const clues: number[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const me = at(x, y)
      clues.push(+(at(x, y - 1) !== me) + +(at(x, y + 1) !== me) + +(at(x - 1, y) !== me) + +(at(x + 1, y) !== me))
    }
  return clues
}

/** The loop as marks: 1 (line) on the region's border, 2 (cross) elsewhere. */
export function regionMarks(w: number, h: number, inside: Uint8Array): Uint8Array {
  const g = getGrid(w, h)
  const m = new Uint8Array(g.edges)
  for (let e = 0; e < g.edges; e++) {
    const a = g.edgeCells[2 * e], b = g.edgeCells[2 * e + 1]
    m[e] = (a >= 0 && inside[a] === 1) !== (b >= 0 && inside[b] === 1) ? 1 : 2
  }
  return m
}
