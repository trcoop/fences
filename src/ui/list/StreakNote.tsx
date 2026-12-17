import { useEffect, useState } from 'react'
import { dateKey } from '../../engine/daily'
import { useToday } from '../useToday'
import { loadStats } from '../../stats'
import { dismissStreakNote, takeStreakNote } from '../../streakNote'
import { CloseIcon } from '../components/icons'

/** Once a day, at the top of the list: a short word about the daily streak. */
export function StreakNote() {
  const today = useToday()
  const [text, setText] = useState(() => takeStreakNote(dateKey(new Date()), loadStats().days))
  // A new day while the app stayed open: the note for that day.
  useEffect(() => setText(takeStreakNote(today, loadStats().days)), [today])
  if (!text) return null
  const close = () => {
    dismissStreakNote()
    setText(null)
  }
  return (
    <div className="streak-note" role="status">
      <p>{text}</p>
      <button className="streak-close" onClick={close} aria-label="Dismiss">
        <CloseIcon />
      </button>
    </div>
  )
}
