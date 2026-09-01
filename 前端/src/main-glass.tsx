import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppWithTheme } from './App.tsx'
// Override CSS import - Liquid Glass design
import './AppGlass.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppWithTheme forceTheme="glass" />
  </StrictMode>,
)
