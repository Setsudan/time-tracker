'use client'

import { useMemo } from 'react'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/components/theme-provider'
import { Check, Palette, Clock, Briefcase, User, Languages } from 'lucide-react'
import { useLocale } from '@/lib/locale-context'
import type { Translations } from '@/lib/i18n'

interface Profile {
  id: string
  display_name: string | null
  weekly_contract_hours: number | null
  hourly_wage: number | null
  default_break_minutes: number | null
  theme: string | null
  background: string | null
}

const THEME_IDS = ['dark', 'light', 'blue', 'green'] as const
const BG_IDS = ['none', 'aurora', 'sunset', 'ocean', 'forest', 'midnight', 'cream'] as const

function themeLabel(id: string, t: Translations): string {
  const m: Record<string, string> = {
    dark: t.themeDark,
    light: t.themeLight,
    blue: t.themeBlue,
    green: t.themeGreen,
  }
  return m[id] ?? id
}

function backgroundLabel(id: string, t: Translations): string {
  const m: Record<string, string> = {
    none: t.bgNone,
    aurora: t.bgAurora,
    sunset: t.bgSunset,
    ocean: t.bgOcean,
    forest: t.bgForest,
    midnight: t.bgMidnight,
    cream: t.bgCream,
  }
  return m[id] ?? id
}

interface SettingsFormProps {
  profile: Profile | null
  userId: string
}

export function SettingsForm({ profile, userId }: SettingsFormProps) {
  const supabase = createClient()
  const { setTheme, setBackground } = useTheme()
  const { t, locale, setLocale } = useLocale()

  const themes = useMemo(
    () =>
      THEME_IDS.map((id) => ({
        id,
        name: themeLabel(id, t),
        colors:
          id === 'dark'
            ? ['#0a0a0a', '#1a1a1a', '#3b82f6']
            : id === 'light'
              ? ['#ffffff', '#f5f5f5', '#3b82f6']
              : id === 'blue'
                ? ['#0c1929', '#1e3a5f', '#60a5fa']
                : ['#0a1a0a', '#1a2e1a', '#22c55e'],
      })),
    [t]
  )

  const backgrounds = useMemo(
    () =>
      BG_IDS.map((id) => ({
        id,
        name: backgroundLabel(id, t),
        gradient:
          id === 'none'
            ? null
            : id === 'aurora'
              ? 'linear-gradient(135deg, #2d1b4e 0%, #1a3a4a 50%, #2d1b3d 100%)'
              : id === 'sunset'
                ? 'linear-gradient(135deg, #2d1a1a 0%, #2d1a2d 50%, #1a1a2d 100%)'
                : id === 'ocean'
                  ? 'linear-gradient(135deg, #1a2a3a 0%, #1a3a3a 50%, #1a2a4a 100%)'
                  : id === 'forest'
                    ? 'linear-gradient(135deg, #1a2d1a 0%, #1a3a2a 50%, #1a2d1a 100%)'
                    : id === 'midnight'
                      ? 'linear-gradient(135deg, #0d0d1a 0%, #1a1a2d 50%, #0d0d1a 100%)'
                      : 'linear-gradient(135deg, #f5f0e6 0%, #e6e0d6 50%, #f0ebe1 100%)',
      })),
    [t]
  )

  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [weeklyHours, setWeeklyHours] = useState(profile?.weekly_contract_hours?.toString() || '35')
  const [hourlyWage, setHourlyWage] = useState(profile?.hourly_wage?.toString() || '')
  const [defaultBreak, setDefaultBreak] = useState(profile?.default_break_minutes?.toString() || '60')
  const [selectedTheme, setSelectedTheme] = useState(profile?.theme || 'dark')
  const [selectedBackground, setSelectedBackground] = useState(profile?.background || 'none')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: displayName || null,
        weekly_contract_hours: parseFloat(weeklyHours) || 35,
        hourly_wage: hourlyWage ? parseFloat(hourlyWage) : null,
        default_break_minutes: parseInt(defaultBreak) || 60,
        theme: selectedTheme,
        background: selectedBackground,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)

    setSaving(false)

    if (!error) {
      setSaved(true)
      setTheme(selectedTheme as 'dark' | 'light' | 'blue' | 'green')
      setBackground(selectedBackground as 'none' | 'aurora' | 'sunset' | 'ocean' | 'forest' | 'midnight' | 'cream')
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">{t.languageLabel}</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">{t.settingsLanguageDesc}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted-foreground">{t.languageLabel}</span>
            <div className="flex overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                onClick={() => setLocale('fr')}
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  locale === 'fr'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`border-l border-border px-3 py-2 text-sm font-medium transition-colors ${
                  locale === 'en'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">{t.profileSection}</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">{t.profileDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="space-y-2">
            <Label htmlFor="displayName" className="text-sm text-foreground">
              {t.displayName}
            </Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t.displayNamePlaceholder}
              className="border-border bg-input text-foreground"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">{t.contractSection}</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">{t.contractDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="weeklyHours" className="text-sm text-foreground">
                {t.weeklyHoursLabel}
              </Label>
              <div className="relative">
                <Input
                  id="weeklyHours"
                  type="number"
                  min="0"
                  max="48"
                  step="0.5"
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  className="border-border bg-input pr-8 text-foreground"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">h</span>
              </div>
              <p className="text-xs text-muted-foreground">{t.legalHours}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="hourlyWage" className="text-sm text-foreground">
                {t.hourlyRateLabel}
              </Label>
              <div className="relative">
                <Input
                  id="hourlyWage"
                  type="number"
                  min="0"
                  step="0.01"
                  value={hourlyWage}
                  onChange={(e) => setHourlyWage(e.target.value)}
                  placeholder="11.65"
                  className="border-border bg-input pr-12 text-foreground"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">EUR</span>
              </div>
              <p className="text-xs text-muted-foreground">{t.smicNote}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">{t.timerSection}</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">{t.timerDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="space-y-2">
            <Label htmlFor="defaultBreak" className="text-sm text-foreground">
              {t.defaultBreak}
            </Label>
            <div className="relative">
              <Input
                id="defaultBreak"
                type="number"
                min="0"
                max="180"
                step="5"
                value={defaultBreak}
                onChange={(e) => setDefaultBreak(e.target.value)}
                className="border-border bg-input pr-12 text-foreground"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">min</span>
            </div>
            <p className="text-xs text-muted-foreground">{t.defaultBreakNote}</p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">{t.appearanceSection}</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">{t.appearanceDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0 sm:p-6 sm:pt-0 sm:space-y-6">
          <div className="space-y-3">
            <Label className="text-sm text-foreground">{t.themeLabel}</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setSelectedTheme(theme.id)}
                  className={`relative flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 transition-all sm:gap-2 sm:p-4 ${
                    selectedTheme === theme.id
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  <div className="flex gap-0.5 sm:gap-1">
                    {theme.colors.map((color, i) => (
                      <div
                        key={i}
                        className="h-5 w-5 rounded-full border border-border shadow-sm sm:h-6 sm:w-6"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-foreground sm:text-sm">{theme.name}</span>
                  {selectedTheme === theme.id && (
                    <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary shadow-md sm:h-5 sm:w-5">
                      <Check className="h-2.5 w-2.5 text-primary-foreground sm:h-3 sm:w-3" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm text-foreground">{t.backgroundLabel}</Label>
            <p className="text-[10px] text-muted-foreground sm:text-xs">{t.backgroundNote}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
              {backgrounds.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setSelectedBackground(bg.id)}
                  className={`relative flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2 transition-all sm:gap-2 sm:p-3 ${
                    selectedBackground === bg.id ? 'border-primary shadow-md' : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  <div
                    className="h-8 w-full rounded-lg border border-border shadow-inner sm:h-12 sm:rounded-xl"
                    style={{
                      background: bg.gradient || 'var(--background)',
                    }}
                  />
                  <span className="text-[10px] font-medium text-foreground sm:text-xs">{bg.name}</span>
                  {selectedBackground === bg.id && (
                    <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary shadow-md sm:h-5 sm:w-5">
                      <Check className="h-2.5 w-2.5 text-primary-foreground sm:h-3 sm:w-3" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center sm:justify-end">
        <Button onClick={handleSave} disabled={saving} className="min-w-32 w-full sm:w-auto">
          {saving ? t.saving : saved ? t.saved : t.save}
        </Button>
      </div>
    </div>
  )
}
