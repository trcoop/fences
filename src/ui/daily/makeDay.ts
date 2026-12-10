import type { DailySpec } from '../../engine/daily'
import type { Puzzle } from '../../engine/puzzle'
import type { GenerateReply, GenerateRequest } from '../../workers/generate.worker'

/**
 * Makes one day's puzzle for one level in its own worker (for the calendar),
 * apart from today's queue. Resolves null if it can't; `cancel` stops it.
 */
export function makeDay(date: string, spec: DailySpec): { done: Promise<Puzzle | null>; cancel: () => void } {
  const worker = new Worker(new URL('../../workers/generate.worker.ts', import.meta.url), { type: 'module' })
  let settle: (p: Puzzle | null) => void = () => {}
  const done = new Promise<Puzzle | null>((resolve) => (settle = resolve))
  const finish = (p: Puzzle | null) => {
    worker.terminate()
    settle(p)
  }
  worker.onmessage = (e: MessageEvent<GenerateReply>) => {
    if (e.data.type !== 'progress') finish(e.data.type === 'done' ? e.data.puzzle : null)
  }
  worker.onerror = () => finish(null)
  const req: GenerateRequest = { job: 1, daily: { date, spec } }
  worker.postMessage(req)
  return { done, cancel: () => finish(null) }
}
