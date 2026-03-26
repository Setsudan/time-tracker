'use client'

import { useState } from 'react'
import { User, Mail, Calendar, Clock, Pencil, Check, X } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Profile {
  id: string
  display_name: string | null
  weekly_contract_hours: number
  hourly_wage: number | null
  default_break_minutes: number | null
  theme: string | null
  created_at: string
}

interface ProfileViewProps {
  profile: Profile | null
  userId: string
  email: string
  totalShifts: number
  memberSince: string
}

export function ProfileView({ profile, userId, email, totalShifts, memberSince }: ProfileViewProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [saving, setSaving] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleSave = async () => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName })
        .eq('id', userId)

      if (!error) {
        setIsEditing(false)
        router.refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setDisplayName(profile?.display_name || '')
    setIsEditing(false)
  }

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground">Informations personnelles</CardTitle>
          <CardDescription>Gerez vos informations de compte</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar and Name */}
          <div className="flex items-start gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/20 text-primary">
              <User className="h-10 w-10" />
            </div>
            <div className="flex-1">
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Votre nom"
                    className="max-w-xs"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleSave}
                    disabled={saving}
                    className="text-success hover:text-success"
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleCancel}
                    className="text-muted-foreground"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-semibold text-foreground">
                    {profile?.display_name || 'Utilisateur'}
                  </h2>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setIsEditing(true)}
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-4 w-4" />
                {email}
              </p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-accent/30 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span className="text-sm">Membre depuis</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-foreground capitalize">{memberSince}</p>
            </div>
            <div className="rounded-lg border border-border bg-accent/30 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="text-sm">Shifts enregistres</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-foreground">{totalShifts}</p>
            </div>
            <div className="rounded-lg border border-border bg-accent/30 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="text-sm">Contrat hebdo</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {profile?.weekly_contract_hours || 35}h
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Links */}
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground">Actions rapides</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              className="h-auto justify-start gap-3 p-4"
              onClick={() => router.push('/settings')}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Clock className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-medium text-foreground">Configuration</p>
                <p className="text-sm text-muted-foreground">Modifier vos parametres</p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto justify-start gap-3 p-4"
              onClick={() => router.push('/recap')}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-medium text-foreground">Recapitulatif</p>
                <p className="text-sm text-muted-foreground">Voir l&apos;historique</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
