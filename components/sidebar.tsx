'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Clock, BarChart3, Settings, User, LogOut, Menu, X, ChevronLeft, ChevronRight, CalendarOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useLocale } from '@/lib/locale-context'

interface SidebarProps {
  displayName?: string | null
}

export function Sidebar({ displayName }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { t, locale, setLocale } = useLocale()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const navItems = [
    { href: '/', label: t.navHome, icon: Clock, description: t.navHomeDesc },
    { href: '/absences', label: t.navAbsences, icon: CalendarOff, description: t.navAbsencesDesc },
    { href: '/recap', label: t.navRecap, icon: BarChart3, description: t.navRecapDesc },
    { href: '/settings', label: t.navSettings, icon: Settings, description: t.navSettingsDesc },
  ]

  // Persist collapsed state
  useEffect(() => {
    const stored = localStorage.getItem('sidebar-collapsed')
    if (stored === 'true') setCollapsed(true)
  }, [])

  const toggleCollapsed = () => {
    const newValue = !collapsed
    setCollapsed(newValue)
    localStorage.setItem('sidebar-collapsed', newValue.toString())
    window.dispatchEvent(new CustomEvent('sidebar-collapse', { detail: newValue }))
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.refresh()
  }

  const SidebarContent = ({ isCollapsed = false }: { isCollapsed?: boolean }) => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className={`flex h-16 items-center border-b border-border ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-4'}`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary shadow-md">
          <Clock className="h-5 w-5 text-primary-foreground" />
        </div>
        {!isCollapsed && <span className="text-lg font-semibold text-foreground">{t.appName}</span>}
      </div>

      {/* Navigation */}
      <nav className={`flex-1 space-y-1 ${isCollapsed ? 'p-2' : 'p-3'}`}>
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={() => setMobileOpen(false)}
              title={isCollapsed ? item.label : undefined}
              className={`group flex items-center rounded-2xl text-sm font-medium transition-all duration-200 ${
                isCollapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'
              } ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${isActive ? '' : 'group-hover:text-foreground'}`} />
              {!isCollapsed && (
                <div className="flex flex-col">
                  <span>{item.label}</span>
                  <span className={`text-xs ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>
                    {item.description}
                  </span>
                </div>
              )}
            </Link>
          )
        })}
      </nav>

      {/* User section */}
      <div className={`border-t border-border ${isCollapsed ? 'p-2' : 'p-3'}`}>
        {/* Language toggle */}
        {!isCollapsed && (
          <div className="mb-2 flex items-center justify-between rounded-2xl px-4 py-2">
            <span className="text-xs text-muted-foreground">{t.languageLabel}</span>
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button
                onClick={() => setLocale('fr')}
                className={`px-2 py-1 text-xs font-medium transition-colors ${
                  locale === 'fr'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                FR
              </button>
              <button
                onClick={() => setLocale('en')}
                className={`px-2 py-1 text-xs font-medium transition-colors border-l border-border ${
                  locale === 'en'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        )}

        <Link
          href="/profile"
          prefetch={true}
          onClick={() => setMobileOpen(false)}
          title={isCollapsed ? (displayName || t.navProfile) : undefined}
          className={`mb-3 flex items-center rounded-2xl bg-accent/50 transition-all duration-200 hover:bg-accent hover:shadow-md ${
            isCollapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'
          } ${pathname === '/profile' ? 'ring-2 ring-primary shadow-md' : ''}`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
            <User className="h-4 w-4" />
          </div>
          {!isCollapsed && (
            <div className="flex-1 truncate">
              <p className="truncate text-sm font-medium text-foreground">
                {displayName || t.user}
              </p>
              <p className="text-xs text-muted-foreground">{t.navProfile}</p>
            </div>
          )}
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          title={isCollapsed ? t.signOut : undefined}
          className={`text-muted-foreground hover:text-destructive ${isCollapsed ? 'w-full justify-center p-2' : 'w-full justify-start'}`}
        >
          <LogOut className={isCollapsed ? 'h-4 w-4' : 'mr-2 h-4 w-4'} />
          {!isCollapsed && t.signOut}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 hidden border-r border-border bg-card transition-all duration-200 lg:flex lg:flex-col ${collapsed ? 'w-16' : 'w-64'}`}>
        <SidebarContent isCollapsed={collapsed} />
        <button
          onClick={toggleCollapsed}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm hover:bg-accent hover:text-foreground"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>
      </aside>

      {/* Mobile header */}
      <header className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-md">
            <Clock className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-semibold text-foreground">{t.appName}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="text-foreground"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={`fixed left-0 top-14 z-50 h-[calc(100vh-3.5rem)] w-64 border-r border-border bg-card transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  )
}
