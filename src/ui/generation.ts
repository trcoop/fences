import { useCallback, useEffect, useRef, useState } from 'react'
import type { Difficulty } from '../engine/difficulty'
import type { Puzzle } from '../engine/puzzle'
import type { GenerateReply, GenerateRequest } from '../workers/generate.worker'

export type GenState =
  | { kind: 'idle' }
  | { kind: 'running'; fraction: number; attempt: number; width: number; height: number; difficulty: Difficulty }
  | { kind: 'error'; message: string }

/** True while a puzzle is being made, so an app update can wait for it. */
let busy = false
export const isGenerating = () => busy

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

/**
 * Makes puzzles in a Web Worker. Each run has a job id and its own worker;
 * cancelling terminates the worker, and replies from any older job are ignored,
 * so a cancelled run can never deliver a result.
 */
export function useGenerator(onDone: (p: Puzzle) => void) {
  const [state, setState] = useState<GenState>({ kind: 'idle' })
  const worker = useRef<Worker | null>(null)
  const job = useRef(0)
  const done = useRef(onDone)
  done.current = onDone

  const stop = useCallback(() => {
    job.current++
    worker.current?.terminate()
    worker.current = null
    busy = false
  }, [])

  const start = useCallback(
    (width: number, height: number, difficulty: Difficulty) => {
      stop()
      const id = job.current
      const w = new Worker(new URL('../workers/generate.worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      busy = true
      setState({ kind: 'running', fraction: 0, attempt: 1, width, height, difficulty })
      w.onmessage = (e: MessageEvent<GenerateReply>) => {
        const m = e.data
        if (m.job !== id || job.current !== id) return
        if (m.type === 'progress') setState((s) => (s.kind === 'running' ? { ...s, fraction: m.fraction, attempt: m.attempt } : s))
        else {
          stop()
          if (m.type === 'done') {
            setState({ kind: 'idle' })
            done.current(m.puzzle)
          } else setState({ kind: 'error', message: m.message })
        }
      }
      w.onerror = () => {
        if (job.current !== id) return
        stop()
        setState({ kind: 'error', message: 'Something went wrong while making the puzzle.' })
      }
      const req: GenerateRequest = { job: id, options: { width, height, difficulty, seed: randomSeed() } }
      w.postMessage(req)
    },
    [stop],
  )

  const cancel = useCallback(() => {
    stop()
    setState({ kind: 'idle' })
  }, [stop])

  useEffect(() => stop, [stop])
  return { state, start, cancel }
}
