import { BEGINNER } from './beginner'
import { EASY } from './easy'
import { EXPERT } from './expert'
import { HARD } from './hard'
import { MEDIUM } from './medium'
import type { Step } from './types'

/** One lesson per level, in DIFFICULTIES order. */
export const LESSONS: Step[][] = [BEGINNER, EASY, MEDIUM, HARD, EXPERT]
