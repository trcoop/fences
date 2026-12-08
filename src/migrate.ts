import { PREFIX, read, write } from './storage'

/**
 * Four levels became five: Medium is now Easy, Hard is now Medium, Hard is new
 * and Expert moved from index 3 to 4. Rewrites what is saved, once. Puzzle ids
 * (which may contain the old names) and marks are never touched.
 */
const VERSION_KEY = `${PREFIX}levels`
const RENAMED: Record<string, string> = { medium: 'easy', hard: 'medium' }

/** The built-in puzzles of the old Beginner, Medium and Hard levels. */
const OLD_BUILT_INS = [
  ['b-beginner-5x5', 'b-beginner-7x7', 'b-beginner-10x10', 'b-beginner-15x15'],
  ['b-medium-7x7', 'b-medium-10x10', 'b-medium-15x15', 'b-medium-20x20'],
  ['b-hard-10x10', 'b-hard-15x15', 'b-hard-20x20', 'b-hard-30x30-3bv6o'],
]

function edit(key: string, change: (data: unknown) => void) {
  try {
    const data: unknown = JSON.parse(read(key) ?? 'null')
    if (!data || typeof data !== 'object') return
    change(data)
    write(key, JSON.stringify(data))
  } catch {
    // Bad data is ignored by its reader anyway.
  }
}

function rename(item: unknown) {
  const o = item as { difficulty?: string } | null
  if (o?.difficulty && Object.hasOwn(RENAMED, o.difficulty)) o.difficulty = RENAMED[o.difficulty]
}

const isSolved = (id: string) => {
  try {
    return (JSON.parse(read(`${PREFIX}puzzle:${id}`) ?? 'null') as { solved?: boolean } | null)?.solved === true
  } catch {
    return false
  }
}

function moveLessons() {
  const key = (kind: string, level: number) => `${PREFIX}lesson-${kind}:${level}`
  OLD_BUILT_INS.forEach((ids, level) => {
    if (ids.every(isSolved)) write(key('unlocked', level + 1), '1')
  })
  // Old Expert: it stays unlocked at its new place, and the new Hard below it is open too.
  if (read(key('unlocked', 3)) === '1') write(key('unlocked', 4), '1')
  for (const kind of ['seen', 'note']) {
    if (read(key(kind, 3)) !== '1') continue
    write(key(kind, 4), '1')
    try {
      localStorage.removeItem(key(kind, 3))
    } catch {
      // Then the new Hard lesson just doesn't open by itself.
    }
  }
}

export function migrateLevels(): void {
  // Marked first: renaming twice would be worse than not at all.
  if (read(VERSION_KEY) !== null || !write(VERSION_KEY, '2')) return
  for (const key of [`${PREFIX}generated`, `${PREFIX}best`])
    edit(key, (list) => {
      if (Array.isArray(list)) list.forEach(rename)
    })
  edit(`${PREFIX}new-options`, rename)
  moveLessons()
}
