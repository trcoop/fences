import { useEffect, useState } from 'react'
import { dateKey } from '../engine/daily'

/** Today's local date, kept current: a Home Screen app stays alive overnight, so it re-checks whenever the app comes back to the front. */
export function useToday(): string {
  const [today, setToday] = useState(() => dateKey(new Date()))
  useEffect(() => {
    const check = () => setToday(dateKey(new Date()))
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])
  return today
}
