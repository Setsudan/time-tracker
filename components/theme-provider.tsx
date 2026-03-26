'use client'

import * as React from 'react'
import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'dark' | 'light' | 'blue' | 'green'
type Background = 'none' | 'aurora' | 'sunset' | 'ocean' | 'forest' | 'midnight' | 'cream'

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  background: Background
  setBackground: (background: Background) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: React.ReactNode
  initialTheme?: Theme
  initialBackground?: Background
}

const darkBackgrounds = ['aurora', 'sunset', 'ocean', 'forest', 'midnight']
const lightBackgrounds = ['aurora-light', 'sunset-light', 'ocean-light', 'forest-light', 'cream-light']

export function ThemeProvider({ children, initialTheme = 'dark', initialBackground = 'none' }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(initialTheme)
  const [background, setBackgroundState] = useState<Background>(initialBackground)

  useEffect(() => {
    // Apply theme class on mount and whenever it changes
    const root = document.documentElement
    root.classList.remove('theme-dark', 'theme-light', 'theme-blue', 'theme-green')
    root.classList.add(`theme-${theme}`)
  }, [theme])

  useEffect(() => {
    // Apply background class
    const body = document.body
    // Remove all background classes
    darkBackgrounds.forEach(bg => body.classList.remove(`bg-${bg}`))
    lightBackgrounds.forEach(bg => body.classList.remove(`bg-${bg}`))
    
    if (background !== 'none') {
      // Determine if we're in a light theme
      const isLight = theme === 'light'
      const bgClass = isLight ? `bg-${background}-light` : `bg-${background}`
      body.classList.add(bgClass)
    }
  }, [background, theme])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
  }

  const setBackground = (newBackground: Background) => {
    setBackgroundState(newBackground)
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, background, setBackground }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
