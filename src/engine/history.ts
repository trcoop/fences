import type { Mark } from './puzzle'
import { cycleMark } from './rules'

/** One undoable step: a set of edges with their before and after marks. */
export interface Move {
  edges: number[]
  from: Mark[]
  to: Mark[]
}

export interface GameState {
  marks: Mark[]
  past: Move[]
  future: Move[]
}

export function newGame(edges: number): GameState {
  return { marks: new Array<Mark>(edges).fill(0), past: [], future: [] }
}

function setMarks(marks: Mark[], edges: number[], values: Mark[]): Mark[] {
  const next = marks.slice()
  edges.forEach((e, i) => (next[e] = values[i]))
  return next
}

function push(s: GameState, move: Move): GameState {
  return { marks: setMarks(s.marks, move.edges, move.to), past: [...s.past, move], future: [] }
}

/** Cycle one edge. Any new move clears redo history. */
export function apply(s: GameState, edge: number): GameState {
  const from = s.marks[edge]
  return push(s, { edges: [edge], from: [from], to: [cycleMark(from)] })
}

/** Clear the board as a single undoable step. */
export function restart(s: GameState): GameState {
  const edges: number[] = []
  s.marks.forEach((m, e) => m !== 0 && edges.push(e))
  if (edges.length === 0) return s
  return push(s, { edges, from: edges.map((e) => s.marks[e]), to: edges.map(() => 0) })
}

export const canUndo = (s: GameState) => s.past.length > 0
export const canRedo = (s: GameState) => s.future.length > 0

export function undo(s: GameState): GameState {
  const move = s.past[s.past.length - 1]
  if (!move) return s
  return { marks: setMarks(s.marks, move.edges, move.from), past: s.past.slice(0, -1), future: [move, ...s.future] }
}

export function redo(s: GameState): GameState {
  const move = s.future[0]
  if (!move) return s
  return { marks: setMarks(s.marks, move.edges, move.to), past: [...s.past, move], future: s.future.slice(1) }
}
