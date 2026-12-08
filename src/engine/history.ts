import type { Mark } from './puzzle'
import { cycleMark } from './rules'

/**
 * One undoable step: a set of edges with their before and after marks.
 * A step can also change the checkpoint stack: `push` saves the marks as a new
 * checkpoint; `pop` removes the top `snaps.length` checkpoints (kept here, bottom
 * first, so undo can put them back).
 */
export interface Move {
  edges: number[]
  from: Mark[]
  to: Mark[]
  cp?: 'push' | 'pop'
  snaps?: Mark[][]
  /** Edges crossed automatically because of tapping `edges[0]`. */
  autos?: number[]
}

export interface GameState {
  marks: Mark[]
  past: Move[]
  future: Move[]
  /** Saved marks, oldest first. Marks made after checkpoint k are at level k. */
  checkpoints: Mark[][]
}

export function newGame(edges: number): GameState {
  return { marks: new Array<Mark>(edges).fill(0), past: [], future: [], checkpoints: [] }
}

function setMarks(marks: Mark[], edges: number[], values: Mark[]): Mark[] {
  const next = marks.slice()
  edges.forEach((e, i) => (next[e] = values[i]))
  return next
}

/** Applies a move forwards. */
function forward(s: GameState, move: Move): Pick<GameState, 'marks' | 'checkpoints'> {
  const marks = setMarks(s.marks, move.edges, move.to)
  let checkpoints = s.checkpoints
  if (move.cp === 'push') checkpoints = [...checkpoints, marks]
  else if (move.cp === 'pop') checkpoints = checkpoints.slice(0, checkpoints.length - (move.snaps?.length ?? 0))
  return { marks, checkpoints }
}

/** Applies a move backwards. */
function backward(s: GameState, move: Move): Pick<GameState, 'marks' | 'checkpoints'> {
  let checkpoints = s.checkpoints
  if (move.cp === 'push') checkpoints = checkpoints.slice(0, -1)
  else if (move.cp === 'pop') checkpoints = [...checkpoints, ...(move.snaps ?? [])]
  return { marks: setMarks(s.marks, move.edges, move.from), checkpoints }
}

function push(s: GameState, move: Move): GameState {
  return { ...forward(s, move), past: [...s.past, move], future: [] }
}

/**
 * Cycle one edge. `extra` (optional) names edges to cross as part of the same
 * step, given the marks after the cycle; only empty edges are crossed.
 * Tapping the same edge again first takes back the crosses its last tap added,
 * so passing through "line" on the way to "x" leaves nothing behind.
 * Any new move clears redo history.
 */
export function apply(s: GameState, edge: number, extra?: (marks: Mark[]) => number[]): GameState {
  const last = s.past[s.past.length - 1]
  const stale = last?.autos && last.edges[0] === edge ? last.autos : []
  const to = cycleMark(s.marks[edge])
  const after = setMarks(s.marks, [edge, ...stale], [to, ...stale.map((): Mark => 0)])
  const autos = [...new Set(extra?.(after))].filter((e) => e !== edge && after[e] === 0)
  const edges = [...new Set([edge, ...stale, ...autos])]
  const next = setMarks(after, autos, autos.map((): Mark => 2))
  const move: Move = { edges, from: edges.map((e) => s.marks[e]), to: edges.map((e) => next[e]) }
  return push(s, autos.length ? { ...move, autos } : move)
}

/** Set several marks as one undoable step (a hint). Marks that are already right are left out. */
export function place(s: GameState, placements: { edge: number; mark: Mark }[]): GameState {
  const edges: number[] = [], to: Mark[] = []
  for (const { edge, mark } of placements)
    if (s.marks[edge] !== mark && !edges.includes(edge)) (edges.push(edge), to.push(mark))
  if (!edges.length) return s
  return push(s, { edges, from: edges.map((e) => s.marks[e]), to })
}

/**
 * Delayed auto-cross: add `autos` (only edges still empty) to `move`, the tap
 * that caused them, so one undo removes both. Does nothing unless that tap is
 * still the latest move: after an undo, restart or any other move, late crosses
 * would land on a changed board.
 */
export function addAutos(s: GameState, move: Move, autos: number[]): GameState {
  if (s.past[s.past.length - 1] !== move) return s
  const add = [...new Set(autos)].filter((e) => s.marks[e] === 0 && !move.edges.includes(e))
  if (!add.length) return s
  const amended: Move = {
    ...move,
    edges: [...move.edges, ...add],
    from: [...move.from, ...add.map((): Mark => 0)],
    to: [...move.to, ...add.map((): Mark => 2)],
    autos: [...(move.autos ?? []), ...add],
  }
  return { ...s, marks: setMarks(s.marks, add, add.map((): Mark => 2)), past: [...s.past.slice(0, -1), amended] }
}

function changedEdges(marks: Mark[], target: Mark[]): number[] {
  const edges: number[] = []
  marks.forEach((m, e) => m !== target[e] && edges.push(e))
  return edges
}

/** Clear the board (and any checkpoints) as a single undoable step. */
export function restart(s: GameState): GameState {
  const edges: number[] = []
  s.marks.forEach((m, e) => m !== 0 && edges.push(e))
  if (edges.length === 0 && s.checkpoints.length === 0) return s
  const cps: Partial<Move> = s.checkpoints.length ? { cp: 'pop', snaps: s.checkpoints } : {}
  return push(s, { edges, from: edges.map((e) => s.marks[e]), to: edges.map(() => 0), ...cps })
}

/** Save the current marks as a new checkpoint (stacked on any others). */
export function checkpoint(s: GameState): GameState {
  return push(s, { edges: [], from: [], to: [], cp: 'push' })
}

/** Go back to the latest checkpoint, discarding the marks made since, and remove it. */
export function returnToCheckpoint(s: GameState): GameState {
  const top = s.checkpoints[s.checkpoints.length - 1]
  if (!top) return s
  const edges = changedEdges(s.marks, top)
  return push(s, { edges, from: edges.map((e) => s.marks[e]), to: edges.map((e) => top[e]), cp: 'pop', snaps: [top] })
}

/** Keep the marks made since the latest checkpoint, and remove it. */
export function keepCheckpoint(s: GameState): GameState {
  const top = s.checkpoints[s.checkpoints.length - 1]
  if (!top) return s
  return push(s, { edges: [], from: [], to: [], cp: 'pop', snaps: [top] })
}

/**
 * Checkpoint level per edge: 0 for marks from before any checkpoint, k for a
 * mark that changed after checkpoint k (the latest such k).
 */
export function markLevels(s: Pick<GameState, 'marks' | 'checkpoints'>): number[] {
  const cps = s.checkpoints
  return s.marks.map((m, e) => {
    for (let k = cps.length; k > 0; k--) if (cps[k - 1][e] !== m) return k
    return 0
  })
}

export const canUndo = (s: GameState) => s.past.length > 0
export const canRedo = (s: GameState) => s.future.length > 0

export function undo(s: GameState): GameState {
  const move = s.past[s.past.length - 1]
  if (!move) return s
  return { ...backward(s, move), past: s.past.slice(0, -1), future: [move, ...s.future] }
}

export function redo(s: GameState): GameState {
  const move = s.future[0]
  if (!move) return s
  return { ...forward(s, move), past: [...s.past, move], future: s.future.slice(1) }
}
