import { DIFFICULTIES } from './engine/difficulty'
import { PUZZLES } from './engine/puzzles'
import { puzzleStatus } from './progress'
import { markTutorialSeen, tutorialSeen } from './settings'
import { loadGame, PREFIX, read, write } from './storage'

/**
 * Which level lessons are open. A level (index into DIFFICULTIES) unlocks when
 * every built-in puzzle of the level before is solved, and stays unlocked.
 */
const unlockedKey = (level: number) => `${PREFIX}lesson-unlocked:${level}`
const seenKey = (level: number) => `${PREFIX}lesson-seen:${level}`
const noteKey = (level: number) => `${PREFIX}lesson-note:${level}`

/** False while a level has no built-in puzzles. */
const allSolved = (level: number) => {
  const set = PUZZLES.filter((p) => p.difficulty === DIFFICULTIES[level])
  return set.length > 0 && set.every((p) => {
    const { game, solved } = loadGame(p)
    return puzzleStatus(p, game.marks, solved) === 'solved'
  })
}

export function isUnlocked(level: number): boolean {
  if (level === 0 || read(unlockedKey(level)) === '1') return true
  if (!allSolved(level - 1)) return false
  write(unlockedKey(level), '1')
  return true
}

export const unlockedLevels = () => DIFFICULTIES.map((_, level) => level).filter(isUnlocked)

/** The first tutorial is the Beginner lesson. */
const lessonSeen = (level: number) => (level === 0 ? tutorialSeen() : read(seenKey(level)) === '1')

export const markLessonSeen = (level: number) => (level === 0 ? markTutorialSeen() : void write(seenKey(level), '1'))
export const markNoteSeen = (level: number) => void write(noteKey(level), '1')

/** What opening a puzzle of this level should bring up, if anything. */
export function lessonOnOpen(level: number): 'lesson' | 'note' | null {
  if (isUnlocked(level)) return lessonSeen(level) ? null : 'lesson'
  return read(noteKey(level)) === '1' ? null : 'note'
}
