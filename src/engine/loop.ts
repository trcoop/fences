import { ZERO_CLUSTER_LIMIT } from './emptiness'
import { getGrid } from './grid'
import { shuffle } from './random'

/** Cell colours while a loop is drawn: not yet decided, inside, outside. Off the board counts as outside. */
export const GREY = 0
export const IN = 1
export const OUT = 2

const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]]

const colourAt = (w: number, h: number, board: Uint8Array, x: number, y: number) =>
  x >= 0 && y >= 0 && x < w && y < h ? board[y * w + x] : OUT

/** How many of the cell's four sides touch `colour` (off the board is outside). */
export function sidesOf(w: number, h: number, board: Uint8Array, c: number, colour: number): number {
  const x = c % w, y = Math.floor(c / w)
  let n = 0
  for (const [dx, dy] of SIDES) if (colourAt(w, h, board, x + dx, y + dy) === colour) n++
  return n
}

/**
 * Whether cell c can take `colour` and keep both sides' shapes, so the border
 * stays one loop (Loopy's can_colour_face): it must touch that colour along a
 * side, and walking round its eight neighbours, cells of that colour must form
 * one run (exactly two changes). More runs would close a ring of that colour
 * or join it to itself only at a corner.
 */
export function canColour(w: number, h: number, board: Uint8Array, c: number, colour: number): boolean {
  if (sidesOf(w, h, board, c, colour) === 0) return false
  const x = c % w, y = Math.floor(c / w)
  let changes = 0
  let prev = colourAt(w, h, board, x + RING[7][0], y + RING[7][1]) === colour
  for (const [dx, dy] of RING) {
    const now = colourAt(w, h, board, x + dx, y + dy) === colour
    if (now !== prev) changes++
    prev = now
  }
  return changes === 2
}

/**
 * A random single loop, as the border of a region of inside cells, made the
 * way Simon Tatham's Loopy makes its loops: starting from one inside cell and
 * the outside of the board, both sides grow together, one cell at a time, each
 * always staying in one piece (canColour), so the inside never has holes and
 * the border is always one loop. Each step picks a side at random and gives it
 * the undecided cell touching it least, so both sides grow thin and winding.
 * Then any cell touching the other side along just one edge moves over,
 * growing tendrils into any clump until none is left, and a last pass moves a
 * few cells at random so the shape isn't too regular, leaning toward the
 * outside while the inside holds over half the board. The loop ends up passing
 * near almost every cell, so 0 clues are few and small; any group of them over
 * ZERO_CLUSTER_LIMIT is then cut into.
 */
export function randomRegion(w: number, h: number, r: () => number): Uint8Array {
  const n = w * h
  const board = new Uint8Array(n)
  const key = Float64Array.from({ length: n }, () => r())
  board[Math.floor(r() * n)] = IN

  // For each side: whether each undecided cell can join it, and how many of its sides touch it.
  const can = [new Uint8Array(0), new Uint8Array(n), new Uint8Array(n)]
  const touch = [new Uint8Array(0), new Uint8Array(n), new Uint8Array(n)]
  const refresh = (c: number) => {
    for (const colour of [IN, OUT]) {
      can[colour][c] = board[c] === GREY && canColour(w, h, board, c, colour) ? 1 : 0
      touch[colour][c] = sidesOf(w, h, board, c, colour)
    }
  }
  for (let c = 0; c < n; c++) refresh(c)
  const pick = (colour: number) => {
    let best = -1
    for (let c = 0; c < n; c++)
      if (can[colour][c] && (best < 0 || touch[colour][c] < touch[colour][best] || (touch[colour][c] === touch[colour][best] && key[c] < key[best])))
        best = c
    return best
  }
  const around = (c: number, f: (d: number) => void) => {
    const x = c % w, y = Math.floor(c / w)
    for (const [dx, dy] of RING) if (x + dx >= 0 && y + dy >= 0 && x + dx < w && y + dy < h) f((y + dy) * w + x + dx)
  }

  for (let grey = n - 1; grey > 0; grey--) {
    let colour = r() < 0.5 ? IN : OUT
    let c = pick(colour)
    if (c < 0) c = pick((colour = IN + OUT - colour))
    if (c < 0) break // Not expected: both sides can always grow while cells are undecided.
    board[c] = colour
    refresh(c)
    around(c, refresh)
  }
  for (let c = 0; c < n; c++) if (board[c] === GREY) board[c] = OUT

  // Tendrils into clumps, then a few random moves.
  const order = shuffle([...Array(n).keys()], r)
  for (let moved = true; moved; ) {
    moved = false
    for (const c of order) {
      const other = IN + OUT - board[c]
      if (sidesOf(w, h, board, c, other) === 1 && canColour(w, h, board, c, other)) {
        board[c] = other
        moved = true
      }
    }
  }
  // The random moves lean toward the outside while the inside holds more than half.
  let ins = board.reduce((a, v) => a + (v === IN ? 1 : 0), 0)
  for (const c of order) {
    const other = IN + OUT - board[c]
    const chance = ins * 2 <= n ? 0.1 : other === OUT ? 0.3 : 0.03
    if (r() < chance && canColour(w, h, board, c, other)) {
      board[c] = other
      ins += other === IN ? 1 : -1
    }
  }

  breakZeroClusters(w, h, board)
  return Uint8Array.from(board, (v) => (v === IN ? 1 : 0))
}

/**
 * Breaks up groups of cells the loop never touches (clue 0) that are over
 * ZERO_CLUSTER_LIMIT: moves the movable cell nearest the group to the other
 * side, cutting a bay or arm into it, until none is left. Best effort, at most
 * one move per cell; callers check.
 */
function breakZeroClusters(w: number, h: number, board: Uint8Array) {
  const n = w * h
  const zero = (c: number) => sidesOf(w, h, board, c, board[c]) === 4
  const group = new Int32Array(n)
  for (let step = 1; step <= n; step++) {
    // Find a group over the limit.
    group.fill(0)
    let found: number[] | null = null
    for (let s = 0; s < n && !found; s++) {
      if (group[s] || !zero(s)) continue
      const cells = [s]
      group[s] = 1
      for (let q = 0; q < cells.length; q++)
        for (const d of sideCells(w, h, cells[q]))
          if (!group[d] && zero(d)) {
            group[d] = 1
            cells.push(d)
          }
      if (cells.length > ZERO_CLUSTER_LIMIT) found = cells
    }
    if (!found) return
    // Breadth-first from the group's middle cell through cells on its side, to the nearest that can move.
    const me = board[found[0]], other = IN + OUT - me
    const mid = found[Math.floor(found.length / 2)]
    const seen = new Uint8Array(n)
    const queue = [mid]
    seen[mid] = 1
    let moved = false
    for (let q = 0; q < queue.length && !moved; q++) {
      const c = queue[q]
      if (canColour(w, h, board, c, other)) {
        board[c] = other
        moved = true
      } else
        for (const d of sideCells(w, h, c))
          if (!seen[d] && board[d] === me) {
            seen[d] = 1
            queue.push(d)
          }
    }
    if (!moved) return
  }
}

function sideCells(w: number, h: number, c: number): number[] {
  const x = c % w, out: number[] = []
  if (x > 0) out.push(c - 1)
  if (x < w - 1) out.push(c + 1)
  if (c >= w) out.push(c - w)
  if (c + w < w * h) out.push(c + w)
  return out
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
