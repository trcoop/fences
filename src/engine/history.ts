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
  /** Edges whose mark after this step is an automatic cross, not the player's own. */
  autos?: number[]
  /** On a Restart: the lock it cleared. */
  lock?: Mark[]
}

export interface GameState {
  marks: Mark[]
  past: Move[]
  future: Move[]
  /** Saved marks, oldest first. Marks made after checkpoint k are at level k. */
  checkpoints: Mark[][]
  /** Locked marks (0 = not locked). They can't change while locked; Restart also clears the lock. */
  locked?: Mark[]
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
function forward(s: GameState, move: Move): Pick<GameState, 'marks' | 'checkpoints' | 'locked'> {
  const marks = setMarks(s.marks, move.edges, move.to)
  let checkpoints = s.checkpoints
  if (move.cp === 'push') checkpoints = [...checkpoints, marks]
  else if (move.cp === 'pop') checkpoints = checkpoints.slice(0, checkpoints.length - (move.snaps?.length ?? 0))
  return { marks, checkpoints, locked: move.lock ? undefined : s.locked }
}

/** Applies a move backwards. */
function backward(s: GameState, move: Move): Pick<GameState, 'marks' | 'checkpoints' | 'locked'> {
  let checkpoints = s.checkpoints
  if (move.cp === 'push') checkpoints = checkpoints.slice(0, -1)
  else if (move.cp === 'pop') checkpoints = [...checkpoints, ...(move.snaps ?? [])]
  return { marks: setMarks(s.marks, move.edges, move.from), checkpoints, locked: move.lock ?? s.locked }
}

function push(s: GameState, move: Move): GameState {
  return { ...forward(s, move), past: [...s.past, move], future: [] }
}

/** Cycle one edge. Any new move clears redo history. */
export function apply(s: GameState, edge: number): GameState {
  if (s.locked?.[edge]) return s
  return push(s, { edges: [edge], from: [s.marks[edge]], to: [cycleMark(s.marks[edge])] })
}

/**
 * Which crosses are automatic and untouched since, after `past`: the latest step
 * that set them did so automatically. `saved` holds the same for each checkpoint.
 */
export function autoState(past: Move[]): { auto: Set<number>; saved: Set<number>[] } {
  const auto = new Set<number>()
  const saved: Set<number>[] = []
  for (const m of past) {
    const own = new Set(m.autos)
    for (const e of m.edges) {
      if (own.has(e)) auto.add(e)
      else auto.delete(e)
    }
    if (m.cp === 'push') saved.push(new Set(auto))
    else if (m.cp === 'pop') saved.splice(saved.length - (m.snaps?.length ?? 0))
  }
  return { auto, saved }
}

/** Set several marks as one undoable step (a hint). Marks that are already right are left out. */
export function place(s: GameState, placements: { edge: number; mark: Mark }[]): GameState {
  const edges: number[] = [], to: Mark[] = []
  for (const { edge, mark } of placements)
    if (s.marks[edge] !== mark && !s.locked?.[edge] && !edges.includes(edge)) (edges.push(edge), to.push(mark))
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
  if (s.locked) cps.lock = s.locked
  return push(s, { edges, from: edges.map((e) => s.marks[e]), to: edges.map(() => 0), ...cps })
}

/** Locks every mark on the board, right or not. The history is kept for after unlocking. */
export function lock(s: GameState): GameState {
  if (lockState(s) === 'at') return s
  return { ...s, locked: s.marks.slice() }
}

export type LockState = 'none' | 'at' | 'past'

/** No lock; the board at the lock; or moved on from it (marks added or changed since). */
export function lockState({ locked, marks }: GameState): LockState {
  if (!locked) return 'none'
  return marks.some((m, e) => m !== locked[e]) ? 'past' : 'at'
}

export function unlock({ locked: _, ...s }: GameState): GameState {
  return s
}

/** Clears everything not locked, as one undoable step. */
export function goToLock(s: GameState): GameState {
  const { locked } = s
  if (!locked) return s
  const edges = changedEdges(s.marks, locked)
  if (!edges.length) return s
  return push(s, { edges, from: edges.map((e) => s.marks[e]), to: edges.map((e) => locked[e]) })
}

/** Save the current marks as a new checkpoint (stacked on any others). */
export function checkpoint(s: GameState): GameState {
  return push(s, { edges: [], from: [], to: [], cp: 'push' })
}

/** Go back to the latest checkpoint, discarding the marks made since, and remove it. */
export function returnToCheckpoint(s: GameState): GameState {
  const top = s.checkpoints[s.checkpoints.length - 1]
  if (!top) return s
  // Also restore which crosses were automatic when the checkpoint was made.
  const { auto, saved } = autoState(s.past)
  const then = saved[saved.length - 1] ?? new Set<number>()
  const changed = [...changedEdges(s.marks, top), ...[...auto, ...then].filter((e) => auto.has(e) !== then.has(e))]
  const edges = [...new Set(changed)].filter((e) => !s.locked?.[e])
  const autos = edges.filter((e) => then.has(e) && top[e] === 2)
  const move: Move = { edges, from: edges.map((e) => s.marks[e]), to: edges.map((e) => top[e]), cp: 'pop', snaps: [top] }
  return push(s, autos.length ? { ...move, autos } : move)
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

/**
 * A step that would change a locked mark waits until it is unlocked, except
 * redoing the Restart that cleared that very lock.
 */
const allowed = (s: GameState, move: Move | undefined): move is Move =>
  !!move && (!move.edges.some((e) => s.locked?.[e]) || !!move.lock?.every((m, e) => m === s.locked?.[e]))

export const canUndo = (s: GameState) => allowed(s, s.past[s.past.length - 1])
export const canRedo = (s: GameState) => allowed(s, s.future[0])

export function undo(s: GameState): GameState {
  const move = s.past[s.past.length - 1]
  if (!allowed(s, move)) return s
  return { ...backward(s, move), past: s.past.slice(0, -1), future: [move, ...s.future] }
}

export function redo(s: GameState): GameState {
  const move = s.future[0]
  if (!allowed(s, move)) return s
  return { ...forward(s, move), past: [...s.past, move], future: s.future.slice(1) }
}
