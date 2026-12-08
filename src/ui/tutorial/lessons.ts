import { BEGINNER } from './beginner'
import { EXPERT } from './expert'
import { HARD } from './hard'
import { MEDIUM } from './medium'
import type { Step } from './types'

/** One lesson per level, in DIFFICULTIES order. */
export const LESSONS: Step[][] = [BEGINNER, MEDIUM, HARD, EXPERT]
