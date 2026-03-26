'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/components/theme-provider'
import { Check, Palette, Clock, Briefcase, User } from 'lucide-react'

interface Profile {
  id: string
  display_name: string | null
  weekly_contract_hours: number | null
  hourly_wage: number | null
  default_break_minutes: number | null
  theme: string | null
  background: string | null
}

const themes = [
  { id: 'dark', name: 'Sombre', colors: ['#0a0a0a', '#1a1a1a', '#3b82f6'] },
  { id: 'light', name: 'Clair', colors: ['#ffffff', '#f5f5f5', '#3b82f6'] },
  { id: 'blue', name: 'Ocean', colors: ['#0c1929', '#1e3a5f', '#60a5fa'] },
  { id: 'green', name: 'Foret', colors: ['#0a1a0a', '#1a2e1a', '#22c55e'] },
]

const backgrounds = [
  { id: 'none', name: 'Aucun', gradient: null },
  { id: 'aurora', name: 'Aurore', gradient: 'linear-gradient(135deg, #2d1b4e 0%, #1a3a4a 50%, #2d1b3d 100%)' },
  { id: 'sunset', name: 'Coucher', gradient: 'linear-gradient(135deg, #2d1a1a 0%, #2d1a2d 50%, #1a1a2d 100%)' },
  { id: 'ocean', name: 'Ocean', gradient: 'linear-gradient(135deg, #1a2a3a 0%, #1a3a3a 50%, #1a2a4a 100%)' },
  { id: 'forest', name: 'Foret', gradient: 'linear-gradient(135deg, #1a2d1a 0%, #1a3a2a 50%, #1a2d1a 100%)' },
  { id: 'midnight', name: 'Minuit', gradient: 'linear-gradient(135deg, #0d0d1a 0%, #1a1a2d 50%, #0d0d1a 100%)' },
  { id: 'cream', name: 'Creme', gradient: 'linear-gradient(135deg, #f5f0e6 0%, #e6e0d6 50%, #f0ebe1 100%)' },
]

interface SettingsFormProps {
  profile: Profile | null
  userId: string
}

export function SettingsForm({ profile, userId }: SettingsFormProps) {
  const supabase = createClient()
  const { setTheme, setBackground } = useTheme()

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
      // Apply theme and background changes via context (also updates DOM)
      setTheme(selectedTheme as 'dark' | 'light' | 'blue' | 'green')
      setBackground(selectedBackground as 'none' | 'aurora' | 'sunset' | 'ocean' | 'forest' | 'midnight' | 'cream')
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Profile Section */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">Profil</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">Vos informations personnelles</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="displayName" className="text-foreground text-sm">Nom d&apos;affichage</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Votre nom"
              className="bg-input border-border text-foreground"
            />
          </div>
        </CardContent>
      </Card>

      {/* Work Settings */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">Contrat de travail</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">Parametres lies a votre contrat</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-4">
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="weeklyHours" className="text-foreground text-sm">Heures hebdo.</Label>
              <div className="relative">
                <Input
                  id="weeklyHours"
                  type="number"
                  min="0"
                  max="48"
                  step="0.5"
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  className="bg-input border-border text-foreground pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">h</span>
              </div>
              <p className="text-xs text-muted-foreground">Legale: 35h</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="hourlyWage" className="text-foreground text-sm">Taux horaire</Label>
              <div className="relative">
                <Input
                  id="hourlyWage"
                  type="number"
                  min="0"
                  step="0.01"
                  value={hourlyWage}
                  onChange={(e) => setHourlyWage(e.target.value)}
                  placeholder="11.65"
                  className="bg-input border-border text-foreground pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">EUR</span>
              </div>
              <p className="text-xs text-muted-foreground">SMIC: 11.65 EUR/h</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timer Settings */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">Pointage</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">Parametres par defaut du pointage</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="defaultBreak" className="text-foreground text-sm">Pause par defaut</Label>
            <div className="relative">
              <Input
                id="defaultBreak"
                type="number"
                min="0"
                max="180"
                step="5"
                value={defaultBreak}
                onChange={(e) => setDefaultBreak(e.target.value)}
                className="bg-input border-border text-foreground pr-12"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">min</span>
            </div>
            <p className="text-xs text-muted-foreground">Appliquee aux nouveaux pointages</p>
          </div>
        </CardContent>
      </Card>

      {/* Theme Settings */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <CardTitle className="text-foreground text-base sm:text-lg">Apparence</CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm">Personnalisez l&apos;apparence</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-4 sm:space-y-6">
          {/* Theme Selection */}
          <div className="space-y-3">
            <Label className="text-foreground text-sm">Theme</Label>
            <div className="grid grid-cols-2 gap-2 sm:gap-4 sm:grid-cols-4">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setSelectedTheme(theme.id)}
                  className={`relative flex flex-col items-center gap-1.5 sm:gap-2 rounded-2xl border-2 p-2.5 sm:p-4 transition-all ${
                    selectedTheme === theme.id
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  <div className="flex gap-0.5 sm:gap-1">
                    {theme.colors.map((color, i) => (
                      <div
                        key={i}
                        className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border border-border shadow-sm"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-foreground">{theme.name}</span>
                  {selectedTheme === theme.id && (
                    <div className="absolute -right-1 -top-1 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-primary shadow-md">
                      <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-primary-foreground" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Background Selection */}
          <div className="space-y-3">
            <Label className="text-foreground text-sm">Fond d&apos;ecran</Label>
            <p className="text-[10px] sm:text-xs text-muted-foreground">S&apos;adapte au theme clair/sombre</p>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 sm:grid-cols-4">
              {backgrounds.map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => setSelectedBackground(bg.id)}
                  className={`relative flex flex-col items-center gap-1.5 sm:gap-2 rounded-2xl border-2 p-2 sm:p-3 transition-all ${
                    selectedBackground === bg.id
                      ? 'border-primary shadow-md'
                      : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  <div
                    className="h-8 sm:h-12 w-full rounded-lg sm:rounded-xl border border-border shadow-inner"
                    style={{
                      background: bg.gradient || 'var(--background)',
                    }}
                  />
                  <span className="text-[10px] sm:text-xs font-medium text-foreground">{bg.name}</span>
                  {selectedBackground === bg.id && (
                    <div className="absolute -right-1 -top-1 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-primary shadow-md">
                      <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-primary-foreground" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-center sm:justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full sm:w-auto min-w-32"
        >
          {saving ? 'Enregistrement...' : saved ? 'Enregistre !' : 'Enregistrer'}
        </Button>
      </div>
    </div>
  )
}
