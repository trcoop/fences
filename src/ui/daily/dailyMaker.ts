import { DAILY_SPECS, dateKey, type DailySpec } from '../../engine/daily'
import type { Difficulty } from '../../engine/difficulty'
import type { Puzzle } from '../../engine/puzzle'
import { addDaily, loadDaily } from '../../dailyStore'
import type { GenerateReply, GenerateRequest } from '../../workers/generate.worker'

export interface DailyState {
  date: string
  puzzles: Puzzle[]
  /** Levels still being made (in order); a failed level is left out. */
  making: Difficulty[]
}

/**
 * Today's daily puzzles: loads what's saved and makes the rest in the
 * background, one at a time in the generate worker.
 */
let state: DailyState = { date: '', puzzles: [], making: [] }
const listeners = new Set<() => void>()
let worker: Worker | null = null
let job = 0

const set = (next: DailyState) => {
  state = next
  for (const l of listeners) l()
}

export function dailyState() {
  // First read: today's saved puzzles, so a reload straight into one finds it.
  if (!state.date) {
    const date = dateKey(new Date())
    state = { date, puzzles: loadDaily(date), making: [] }
  }
  return state
}
export const isMakingDaily = () => worker !== null

export function subscribeDaily(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

function stop() {
  job++
  worker?.terminate()
  worker = null
}

function makeNext(date: string, queue: DailySpec[]) {
  const spec = queue[0]
  if (!spec) return stop()
  const id = ++job
  worker ??= new Worker(new URL('../../workers/generate.worker.ts', import.meta.url), { type: 'module' })
  const rest = queue.slice(1)
  const finish = (p: Puzzle | null) => {
    if (job !== id) return
    if (p) addDaily(date, p)
    set({ date, puzzles: loadDaily(date), making: rest.map((s) => s.difficulty) })
    makeNext(date, rest)
  }
  worker.onmessage = (e: MessageEvent<GenerateReply>) => {
    const m = e.data
    if (m.job !== id || m.type === 'progress') return
    finish(m.type === 'done' ? m.puzzle : null)
  }
  worker.onerror = () => {
    worker?.terminate()
    worker = null
    finish(null)
  }
  const req: GenerateRequest = { job: id, daily: { date, spec } }
  worker.postMessage(req)
}

/** Brings the list up to today (rolling over at midnight) and starts making what's missing. */
export function refreshDaily(now = new Date()) {
  const date = dateKey(now)
  if (date === state.date && (state.making.length > 0 || state.puzzles.length === DAILY_SPECS.length)) return
  stop()
  const puzzles = loadDaily(date)
  const missing = DAILY_SPECS.filter((s) => !puzzles.some((p) => p.difficulty === s.difficulty))
  set({ date, puzzles, making: missing.map((s) => s.difficulty) })
  makeNext(date, missing)
}
