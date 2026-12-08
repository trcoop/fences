/// <reference lib="webworker" />
import { generate, GenerateError, type GenerateOptions } from '../engine/generate'

export type GenerateRequest = { job: number; options: Omit<GenerateOptions, 'onProgress'> }
export type GenerateReply =
  | { job: number; type: 'progress'; fraction: number; attempt: number }
  | { job: number; type: 'done'; puzzle: import('../engine/puzzle').Puzzle }
  | { job: number; type: 'error'; message: string }

const post = (m: GenerateReply) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m)

self.onmessage = (e: MessageEvent<GenerateRequest>) => {
  const { job, options } = e.data
  let last = 0
  try {
    const puzzle = generate({
      ...options,
      onProgress: ({ fraction, attempt }) => {
        const now = performance.now()
        if (now - last < 100 && fraction < 1) return
        last = now
        post({ job, type: 'progress', fraction, attempt })
      },
    })
    post({ job, type: 'done', puzzle })
  } catch (err) {
    post({ job, type: 'error', message: err instanceof GenerateError ? err.message : 'Something went wrong while making the puzzle.' })
  }
}
