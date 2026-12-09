/// <reference lib="webworker" />
import { makeDaily, type DailySpec } from '../engine/daily'
import { generate, GenerateError, type GenerateOptions, type GenerateProgress } from '../engine/generate'

/** A puzzle from options, or a day's daily puzzle for one level. */
export type GenerateRequest =
  | { job: number; options: Omit<GenerateOptions, 'onProgress'> }
  | { job: number; daily: { date: string; spec: DailySpec } }
export type GenerateReply =
  | { job: number; type: 'progress'; fraction: number; attempt: number }
  | { job: number; type: 'done'; puzzle: import('../engine/puzzle').Puzzle }
  | { job: number; type: 'error'; message: string }

const post = (m: GenerateReply) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m)

self.onmessage = (e: MessageEvent<GenerateRequest>) => {
  const req = e.data
  const { job } = req
  let last = 0
  const onProgress = ({ fraction, attempt }: GenerateProgress) => {
    const now = performance.now()
    if (now - last < 100 && fraction < 1) return
    last = now
    post({ job, type: 'progress', fraction, attempt })
  }
  try {
    const puzzle = 'daily' in req ? makeDaily(req.daily.date, req.daily.spec, onProgress) : generate({ ...req.options, onProgress })
    post({ job, type: 'done', puzzle })
  } catch (err) {
    post({ job, type: 'error', message: err instanceof GenerateError ? err.message : 'Something went wrong while making the puzzle.' })
  }
}
