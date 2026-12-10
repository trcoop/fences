/**
 * Generation benchmark across sizes and levels.
 * Run: npx tsx scripts/bench.ts [sizes=5,10,20,30,50] [seeds=2]
 */
import { DIFFICULTIES } from '../src/engine/difficulty'
import { generate } from '../src/engine/generate'
import { grade } from '../src/engine/grade'

const sizes = (process.argv[2] ?? '5,10,20,30,50').split(',').map(Number)
const seeds = Number(process.argv[3] ?? 2)
const levels = (process.argv[4] ?? DIFFICULTIES.join(',')).split(',') as typeof DIFFICULTIES

for (const n of sizes)
  for (const difficulty of levels) {
    const times: number[] = []
    const notes: string[] = []
    for (let seed = 1; seed <= seeds; seed++) {
      const t = performance.now()
      const cpu = process.cpuUsage()
      try {
        const p = generate({ width: n, height: n, difficulty, seed })
        // CPU time, so a busy or sleeping machine doesn't skew it.
        const used = process.cpuUsage(cpu)
        times.push((used.user + used.system) / 1000)
        const g = grade(p)!
        const clues = p.clues.filter((c) => c != null).length
        notes.push(`${g.difficulty} ${Math.round((100 * clues) / (n * n))}% clues, ${g.lookaheads.length} 50/50s`)
      } catch (e) {
        notes.push(`FAIL ${(e as Error).message} after ${Math.round(performance.now() - t)}ms`)
      }
    }
    const max = times.length ? Math.max(...times) : NaN
    const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : NaN
    console.log(`${n}x${n} ${difficulty.padEnd(8)} cpu avg ${(avg / 1000).toFixed(2)}s max ${(max / 1000).toFixed(2)}s | ${notes.join('; ')}`)
  }
