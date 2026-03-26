'use client'

import { Sidebar } from './sidebar'
import { ThemeProvider } from './theme-provider'
import { useState, useEffect } from 'react'

type Theme = 'dark' | 'light' | 'blue' | 'green'
type Background = 'none' | 'aurora' | 'sunset' | 'ocean' | 'forest' | 'midnight' | 'cream'

interface AppShellProps {
  children: React.ReactNode
  displayName?: string | null
  theme?: string | null
  background?: string | null
}

export function AppShell({ children, displayName, theme, background }: AppShellProps) {
  const validTheme = (theme === 'dark' || theme === 'light' || theme === 'blue' || theme === 'green') 
    ? theme as Theme 
    : 'dark'
  
  const validBackground = (['none', 'aurora', 'sunset', 'ocean', 'forest', 'midnight', 'cream'].includes(background || ''))
    ? background as Background
    : 'none'

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Sync with sidebar collapsed state
  useEffect(() => {
    const stored = localStorage.getItem('sidebar-collapsed')
    if (stored === 'true') setSidebarCollapsed(true)

    const handleStorage = () => {
      const value = localStorage.getItem('sidebar-collapsed')
      setSidebarCollapsed(value === 'true')
    }

    window.addEventListener('storage', handleStorage)
    
    // Also listen for custom event from sidebar
    const handleCollapse = (e: CustomEvent) => setSidebarCollapsed(e.detail)
    window.addEventListener('sidebar-collapse' as any, handleCollapse)

    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('sidebar-collapse' as any, handleCollapse)
    }
  }, [])

  return (
    <ThemeProvider initialTheme={validTheme} initialBackground={validBackground}>
      <div className="min-h-screen">
        <Sidebar displayName={displayName} />
        {/* Main content area */}
        <main className={`transition-all duration-200 ${sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'}`}>
          {/* Spacer for mobile header */}
          <div className="h-14 lg:hidden" />
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </ThemeProvider>
  )
}
