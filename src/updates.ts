import { registerSW } from 'virtual:pwa-register'
import { isMakingDaily } from './ui/daily/dailyMaker'
import { isGenerating } from './ui/generation'

/**
 * Keeps the installed app current: a new version activates and reloads by
 * itself (progress is saved on every move), checked at start and whenever the
 * app comes back into view. The reload waits while a puzzle is being made.
 */
export function keepUpdated() {
  const update = registerSW({
    immediate: true,
    onNeedRefresh() {
      const apply = () => {
        if (isGenerating() || isMakingDaily()) setTimeout(apply, 1000)
        else void update(true)
      }
      apply()
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update().catch(() => {})
      })
    },
  })
}
