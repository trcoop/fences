import { loadLastPuzzle, PREFIX, read, write } from './storage'

export interface Settings {
  /** Dashed ring or trace on states the player's own marks rule out. */
  impossible: boolean
  /** Dim a clue once it has exactly its number of lines. */
  dimDone: boolean
  /** Each separate line piece in its own colour. */
  pieceColors: boolean
  /** Cross the rest of a finished clue or dot, as part of the same move. */
  autoCross: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  impossible: true,
  dimDone: true,
  pieceColors: false,
  autoCross: false,
}

const SETTINGS_KEY = `${PREFIX}settings`
const TUTORIAL_KEY = `${PREFIX}tutorial-seen`
const X_TIP_KEY = `${PREFIX}x-tip-seen`
const IDLE_HINT_KEY = `${PREFIX}idle-hint-shown`
const AUTO_HINTS_OFF_KEY = `${PREFIX}auto-hints-off`

export function loadSettings(): Settings {
  const out = { ...DEFAULT_SETTINGS }
  try {
    const d = JSON.parse(read(SETTINGS_KEY) ?? 'null') as Record<string, unknown> | null
    if (d && typeof d === 'object')
      for (const k of Object.keys(out) as (keyof Settings)[]) if (typeof d[k] === 'boolean') out[k] = d[k]
  } catch {
    // Bad data: defaults.
  }
  return out
}

let current: Settings | null = null
const listeners = new Set<() => void>()

/** Settings for useSyncExternalStore: same object until changed. */
export const getSettings = () => (current ??= loadSettings())

export function subscribeSettings(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  current = { ...getSettings(), [key]: value }
  write(SETTINGS_KEY, JSON.stringify(current))
  listeners.forEach((l) => l())
}

/** Seen, or not a first visit (someone who has already played doesn't need it pushed on them). */
export const tutorialSeen = () => read(TUTORIAL_KEY) === '1' || loadLastPuzzle() !== null
export const markTutorialSeen = () => void write(TUTORIAL_KEY, '1')

/** The tip about x's in a real puzzle, shown at most once ever. */
export const xTipSeen = () => read(X_TIP_KEY) === '1'
export const markXTipSeen = () => void write(X_TIP_KEY, '1')

/** The hint that opens by itself at the first long pause on the first Beginner board, at most once ever. */
export const idleHintShown = () => read(IDLE_HINT_KEY) === '1'
export const markIdleHintShown = () => void write(IDLE_HINT_KEY, '1')

/** "Don't show me again": no automatic hints (the x tip, the pause hint and its asks), for good. */
export const autoHintsOff = () => read(AUTO_HINTS_OFF_KEY) === '1'
export const turnAutoHintsOff = () => void write(AUTO_HINTS_OFF_KEY, '1')

/** For tests. */
export const resetSettingsCache = () => void (current = null)
