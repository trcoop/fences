import { recordBest } from './bestTimes'
import type { GameState } from './engine/history'
import type { Puzzle } from './engine/puzzle'
import { hasPlayerMarks } from './engine/zeros'
import { read, timerKey, write } from './storage'

export interface Timer {
  ms: number
  /** A first mark has been made. */
  started: boolean
  /** Solved: the time is final until Restart. */
  done: boolean
  /** A hint or Check was used. */
  aided: boolean
  /** A hint was used (saves from before this field may lack it). */
  hinted?: boolean
  /** The time covers the whole solve, so it may become a best time. */
  tracked: boolean
  /** History length at the start of the run; undoing below it brings back untimed work. */
  floor: number
}

export const freshTimer = (floor = 0): Timer => ({ ms: 0, started: false, done: false, aided: false, tracked: true, floor })

export function loadTimer(p: Puzzle, game: GameState): Timer {
  try {
    const t = JSON.parse(read(timerKey(p.id)) ?? 'null') as Timer | null
    if (t && Number.isFinite(t.ms)) return t
  } catch {
    // Damaged: treat like a save without a time.
  }
  const played = hasPlayerMarks(p, game.marks) || game.checkpoints.length > 0 || game.future.length > 0
  return played ? { ...freshTimer(), tracked: false } : freshTimer(game.past.length)
}

export const saveTimer = (id: string, t: Timer) => void write(timerKey(id), JSON.stringify(t))

/** Elapsed time accrues only while the run is started, unsolved and visible. */
export function createClock(initial: Timer, now: () => number = Date.now) {
  let t = initial
  let visible = false
  let since = now()
  const get = (): Timer => (visible && t.started && !t.done ? { ...t, ms: t.ms + Math.max(0, now() - since) } : t)
  const set = (patch: Partial<Timer>) => {
    t = { ...get(), ...patch }
    since = now()
  }
  return {
    get,
    set,
    setVisible(v: boolean) {
      set({})
      visible = v
    },
  }
}

export type Clock = ReturnType<typeof createClock>

/** Brings the clock up to date with the board. True if this solve set a best time. */
export function observe(clock: Clock, p: Puzzle, game: GameState, solved: boolean): boolean {
  if (game.past.length < clock.get().floor) clock.set({ tracked: false })
  if (clock.get().done) return false
  if (!clock.get().started && hasPlayerMarks(p, game.marks)) clock.set({ started: true })
  if (!solved) return false
  clock.set({ done: true })
  const { ms, tracked, aided } = clock.get()
  return tracked && ms > 0 && recordBest(p, ms, aided)
}

export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000)
  const two = (n: number) => String(n).padStart(2, '0')
  const m = Math.floor(s / 60)
  return m < 60 ? `${m}:${two(s % 60)}` : `${Math.floor(m / 60)}:${two(m % 60)}:${two(s % 60)}`
}

/** A long total in words: "42 min", "3 h 5 min". */
export function formatDuration(ms: number): string {
  const m = Math.floor(ms / 60_000)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`
}
