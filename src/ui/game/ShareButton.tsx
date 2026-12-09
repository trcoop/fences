import type { Puzzle } from '../../engine/puzzle'
import { CheckIcon, ShareIcon } from '../components/icons'
import { IconButton } from '../components/IconButton'
import { useShare } from './useShare'

const LABEL = { idle: 'Share puzzle', copied: 'Link copied', failed: "Couldn't copy the link" }

/** Shares the puzzle; where there's no share sheet, copies its link and shows a tick. */
export function ShareButton({ puzzle }: { puzzle: Puzzle }) {
  const { state, share } = useShare(puzzle)
  return (
    <>
      <IconButton label={LABEL[state]} onClick={() => void share()}>
        {state === 'copied' ? <CheckIcon /> : <ShareIcon />}
      </IconButton>
      <span className="sr-only" role="status">
        {state === 'idle' ? '' : LABEL[state]}
      </span>
    </>
  )
}
