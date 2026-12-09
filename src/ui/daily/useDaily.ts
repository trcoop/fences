import { useEffect, useSyncExternalStore } from 'react'
import { dailyState, refreshDaily, subscribeDaily } from './dailyMaker'

/**
 * Today's daily puzzles. While `roll` is true (not inside a puzzle) the list
 * follows the calendar, so a new day brings new puzzles without leaving a game
 * from under the player.
 */
export function useDaily(roll: boolean) {
  const daily = useSyncExternalStore(subscribeDaily, dailyState)
  useEffect(() => {
    if (!roll) return
    refreshDaily()
    const onShow = () => document.visibilityState === 'visible' && refreshDaily()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [roll])
  return daily
}
