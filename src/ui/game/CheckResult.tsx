import type { ReactNode } from 'react'
import { AlertIcon, CheckCircleIcon, HelpIcon } from '../components/icons'

interface Props {
  /** Null if the puzzle has no single answer to check against. */
  correct: boolean | null
  /** The one thing to do next, if any. */
  action?: ReactNode
}

const TEXT = { true: 'All correct', false: 'Something’s wrong', null: 'Can’t be checked' }
const ICON = { true: <CheckCircleIcon />, false: <AlertIcon />, null: <HelpIcon /> }
const TONE = { true: 'is-good', false: 'is-bad', null: '' }

/**
 * What Check found, never which marks, in the context line. It stays until the
 * board changes; there is nothing to close.
 */
export function CheckResult({ correct, action }: Props) {
  const k = `${correct}` as const
  return (
    <>
      <strong className={`check-result ${TONE[k]}`} role="status">
        {ICON[k]}
        {TEXT[k]}
      </strong>
      {action}
    </>
  )
}
