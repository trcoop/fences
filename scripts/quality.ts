/**
 * How open generated boards are: share of cells whose full clue is 0, the
 * largest side-joined group of 0s (all clues given), and in the finished
 * puzzle the largest group of blank cells and the most of them in any 3 × 3
 * window (blanks are allowed; the loop still runs through them). Also timings.
 * Built-ins are measured too.
 * Run: npx tsx scripts/quality.ts [sizes=10,20,30] [seeds=3] [levels=easy,hard,expert]
 */
import { allowance, type Difficulty } from '../src/engine/difficulty'
import { largestCluster, mostInWindow } from '../src/engine/emptiness'
import { generate } from '../src/engine/generate'
import { getGrid } from '../src/engine/grid'
import type { Puzzle } from '../src/engine/puzzle'
import { PUZZLES } from '../src/engine/puzzles'
import { solveWith } from '../src/engine/solver'

const sizes = (process.argv[2] ?? '10,20,30').split(',').map(Number)
const seeds = Number(process.argv[3] ?? 3)
const levels = (process.argv[4] ?? 'easy,hard,expert').split(',') as Difficulty[]
const builtins = process.argv[5] !== 'no-builtins'

function stats(p: Puzzle) {
  const { width: w, height: h } = p
  const g = getGrid(w, h)
  const marks = solveWith(p, allowance('expert', w * h)).marks
  const full = (c: number) => {
    let n = 0
    for (let i = 0; i < 4; i++) if (marks[g.cellEdges[c * 4 + i]] === 1) n++
    return n
  }
  const zeros = [...Array(w * h).keys()].filter((c) => full(c) === 0).length
  const bare = (c: number) => p.clues[c] == null
  return {
    zeroPct: (100 * zeros) / (w * h),
    zeroCluster: largestCluster(w, h, (c) => full(c) === 0),
    bareCluster: largestCluster(w, h, bare),
    bareWindow: mostInWindow(w, h, 3, bare),
  }
}

const fmt = (s: ReturnType<typeof stats>) =>
  `zeros ${s.zeroPct.toFixed(1)}% zeroCluster ${s.zeroCluster} blankCluster ${s.bareCluster} blank3x3 ${s.bareWindow}`

for (const n of sizes)
  for (const difficulty of levels) {
    const all: ReturnType<typeof stats>[] = []
    const times: number[] = []
    for (let seed = 1; seed <= seeds; seed++) {
      const t = performance.now()
      try {
        const p = generate({ width: n, height: n, difficulty, seed })
        times.push(performance.now() - t)
        all.push(stats(p))
      } catch (e) {
        console.log(`${n}x${n} ${difficulty} seed ${seed} FAIL ${(e as Error).message}`)
      }
    }
    const avg = (f: (s: ReturnType<typeof stats>) => number) => all.reduce((a, s) => a + f(s), 0) / all.length
    const max = (f: (s: ReturnType<typeof stats>) => number) => Math.max(...all.map(f))
    console.log(
      `${n}x${n} ${difficulty.padEnd(8)} time avg ${(times.reduce((a, b) => a + b, 0) / times.length / 1000).toFixed(2)}s max ${(Math.max(...times) / 1000).toFixed(2)}s | ` +
        `zeros ${avg((s) => s.zeroPct).toFixed(1)}% zeroCluster avg ${avg((s) => s.zeroCluster).toFixed(1)} max ${max((s) => s.zeroCluster)} | ` +
        `blankCluster avg ${avg((s) => s.bareCluster).toFixed(1)} max ${max((s) => s.bareCluster)} | blank3x3 max ${max((s) => s.bareWindow)}`,
    )
  }

if (builtins) for (const p of PUZZLES) console.log(`built-in ${p.id}: ${fmt(stats(p))}`)
