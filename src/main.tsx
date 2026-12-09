import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { restoreLegacyPuzzles } from './legacy'
import { keepUpdated } from './updates'
import { applyTheme, loadTheme } from './theme'
import './ui/styles.css'

restoreLegacyPuzzles()

applyTheme(loadTheme())
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

keepUpdated()
