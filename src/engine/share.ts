import { DIFFICULTIES, type Difficulty } from './difficulty'
import { MAX_SIZE, MIN_SIZE } from './generate'
import type { Puzzle } from './puzzle'

/**
 * Share codes: `<w>x<h><level><body><check>`, e.g. `7x7mKAYB…q3`.
 * Level is one letter (b e m h x). The body packs two cells per capital
 * letter A–Y (each cell is a clue 0–3 or none, so 5 × 5 = 25 letters).
 * Two lowercase/digit characters at the end catch typos and cut-off links.
 */
const LEVEL_CHAR: Record<Difficulty, string> = { beginner: 'b', easy: 'e', medium: 'm', hard: 'h', expert: 'x' }
const CODE = /^(\d{1,2})x(\d{1,2})([bemhx])([A-Y]+)([0-9a-z]{2})$/

const cellValue = (c: number | null) => (c === null ? 4 : c)

function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

const check = (s: string) => (hash(s) % 1296).toString(36).padStart(2, '0')

export function encodePuzzle(p: Puzzle): string {
  let body = ''
  for (let i = 0; i < p.clues.length; i += 2) {
    const a = cellValue(p.clues[i])
    const b = i + 1 < p.clues.length ? cellValue(p.clues[i + 1]) : 4
    body += String.fromCharCode(65 + a * 5 + b)
  }
  const head = `${p.width}x${p.height}${LEVEL_CHAR[p.difficulty ?? 'medium']}${body}`
  return head + check(head)
}

/** The puzzle in a code, or null if the code is damaged or out of range. Its id is `sharedId`. */
export function decodePuzzle(code: string): Puzzle | null {
  const m = CODE.exec(code)
  if (!m) return null
  const [, ws, hs, lc, body, sum] = m
  const width = Number(ws)
  const height = Number(hs)
  if (width < MIN_SIZE || width > MAX_SIZE || height < MIN_SIZE || height > MAX_SIZE) return null
  const n = width * height
  if (body.length !== Math.ceil(n / 2) || check(code.slice(0, -2)) !== sum) return null
  const clues: (number | null)[] = []
  for (const ch of body) {
    const v = ch.charCodeAt(0) - 65
    clues.push(Math.floor(v / 5), v % 5)
  }
  // An odd board pads its last letter with an empty cell.
  if (clues.length > n && clues.pop() !== 4) return null
  const difficulty = DIFFICULTIES.find((d) => LEVEL_CHAR[d] === lc)!
  const p: Puzzle = { id: '', width, height, clues: clues.map((c) => (c === 4 ? null : c)), difficulty }
  return { ...p, id: sharedId(p) }
}

/** A stable id from the puzzle's content, so opening one link twice gives one puzzle. */
export function sharedId(p: Puzzle): string {
  const code = encodePuzzle(p)
  return `s-${p.width}x${p.height}-${hash(code).toString(36)}${hash(code + '#').toString(36)}`
}

/** The code inside pasted text: a whole link, or the code itself (trimmed). */
export function codeFromText(text: string): string {
  const m = /#\/s\/([0-9a-zA-Z]+)/.exec(text)
  return m ? m[1] : text.trim()
}

/** The same board and clues (ids and levels aside). */
export const sameBoard = (a: Puzzle, b: Puzzle) =>
  a.width === b.width && a.height === b.height && a.clues.every((c, i) => c === b.clues[i])
