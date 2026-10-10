import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import { AppWithTheme } from './App.tsx'
import { AuthProvider } from './contexts/AuthContext.tsx'
import { DataProvider } from './contexts/DataContext.tsx'

const queryClient = new QueryClient()

// 旧 hash 链接兼容：已分享的 #/<path> 链接进入时 301 式替换为 history 路径
if (window.location.hash.startsWith('#/')) {
  const legacyPath = window.location.hash.slice(1).split('?')[0]
  window.history.replaceState(null, '', legacyPath || '/')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <DataProvider>
          <AppWithTheme />
        </DataProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
