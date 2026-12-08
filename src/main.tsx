import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { restoreLegacyPuzzles } from './legacy'
import { keepUpdated } from './updates'
import './ui/styles.css'

restoreLegacyPuzzles()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

keepUpdated()
