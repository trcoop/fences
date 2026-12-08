import { getGrid } from './grid'

/**
 * A random single loop, as the border of a region of cells. The region grows
 * one cell at a time and stays connected, hole-free and without diagonal
 * pinches, so its border is always exactly one loop. Growth prefers cells with
 * few inside neighbours (by a random amount per puzzle), which gives arms and
 * bays instead of a blob.
 */
const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]

export function randomRegion(w: number, h: number, r: () => number): Uint8Array {
  const inside = new Uint8Array(w * h)
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h
  const at = (x: number, y: number) => on(x, y) && inside[y * w + x] === 1
  const target = Math.max(2, Math.floor(w * h * (0.42 + r() * 0.18)))
  const bias = 0.08 + r() * 0.5

  const insideNeighbours = (x: number, y: number) => +at(x + 1, y) + +at(x - 1, y) + +at(x, y + 1) + +at(x, y - 1)

  const canAdd = (x: number, y: number) => {
    // No 2x2 checkerboard (two cells touching only at a corner).
    for (const [cx, cy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
      const a = at(cx, cy) || (cx === x && cy === y)
      const b = at(cx + 1, cy) || (cx + 1 === x && cy === y)
      const c = at(cx, cy + 1) || (cx === x && cy + 1 === y)
      const d = at(cx + 1, cy + 1) || (cx + 1 === x && cy + 1 === y)
      if (a === d && b === c && a !== b) return false
    }
    // The outside cells around it must stay joined: at most one separate run
    // of outside cells touching its sides (runs reaching off the board are joined outside).
    const out = RING.map(([dx, dy]) => !at(x + dx, y + dy))
    const s = out.indexOf(false)
    if (s < 0) return true
    let runs = 0
    let offRun = false
    let inRun = false
    let side = false
    let off = false
    for (let i = 1; i <= 8; i++) {
      const k = (s + i) % 8
      if (out[k]) {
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
    if (!inside[i] && insideNeighbours(x, y) > 0 && canAdd(x, y)) {
      add(x, y)
      count++
    }
  }
  return inside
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
