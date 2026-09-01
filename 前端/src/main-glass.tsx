import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import { AppWithTheme } from './App.tsx'
// Override CSS import - dark theme design
import './AppGlass.css'
import { AuthProvider } from './contexts/AuthContext.tsx'
import { DataProvider } from './contexts/DataContext.tsx'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <DataProvider>
          <AppWithTheme forceTheme="glass" />
        </DataProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
