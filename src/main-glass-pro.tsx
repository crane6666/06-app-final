import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppWithTheme } from './App.tsx'
// Liquid Glass Pro - Ultra polished design
import './AppGlassPro.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppWithTheme />
  </StrictMode>,
)
