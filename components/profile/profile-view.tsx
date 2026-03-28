'use client'

import { useState, useRef, useCallback, useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import { getDateFnsLocale } from '@/lib/date-fns-locale'
import { useLocale } from '@/lib/locale-context'
import {
  User, Mail, Calendar, Clock, Pencil, Check, X,
  Upload, Eye, EyeOff, KeyRound, ImagePlus, ZoomIn, ZoomOut, RotateCw
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Profile {
  id: string
  display_name: string | null
  weekly_contract_hours: number
  hourly_wage: number | null
  default_break_minutes: number | null
  theme: string | null
  avatar_url: string | null
  created_at: string
}

interface ProfileViewProps {
  profile: Profile | null
  userId: string
  email: string
  totalShifts: number
  memberSinceAt: string | null
}

const MAX_SIZE_BYTES = 1 * 1024 * 1024 // 1 MB
const CANVAS_SIZE = 300 // Output size for crop canvas

export function ProfileView({ profile, userId, email, totalShifts, memberSinceAt }: ProfileViewProps) {
  const { t, locale } = useLocale()
  const memberSinceLabel = useMemo(() => {
    if (!memberSinceAt) return t.unknownMember
    try {
      return format(parseISO(memberSinceAt), 'MMMM yyyy', { locale: getDateFnsLocale(locale) })
    } catch {
      return t.unknownMember
    }
  }, [memberSinceAt, locale, t])
  const [isEditing, setIsEditing] = useState(false)
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [saving, setSaving] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url || null)

  // Crop state
  const [cropSrc, setCropSrc] = useState<string | null>(null)
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 })
  const [cropScale, setCropScale] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const cropImgRef = useRef<HTMLImageElement>(null)
  const cropCanvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  // Password state
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  const handleSaveName = async () => {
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

  // ---- Avatar / Crop logic ----

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null)
    const file = e.target.files?.[0]
    if (!file) return

    // Read as data URL for preview (we'll compress on canvas export)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const src = ev.target?.result as string
      setCropSrc(src)
      setCropOffset({ x: 0, y: 0 })
      setCropScale(1)
    }
    reader.readAsDataURL(file)

    // Reset input so same file can be re-selected
    e.target.value = ''
  }

  const handleCropMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y })
  }

  const handleCropMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return
    setCropOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }, [isDragging, dragStart])

  const handleCropMouseUp = () => setIsDragging(false)

  const handleCropTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    setIsDragging(true)
    setDragStart({ x: touch.clientX - cropOffset.x, y: touch.clientY - cropOffset.y })
  }

  const handleCropTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging) return
    const touch = e.touches[0]
    setCropOffset({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y,
    })
  }, [isDragging, dragStart])

  const exportCrop = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = cropImgRef.current
      if (!img) return reject('No image')

      const container = 200 // display size of crop box
      const canvas = document.createElement('canvas')
      canvas.width = CANVAS_SIZE
      canvas.height = CANVAS_SIZE
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject('No canvas context')

      const scale = CANVAS_SIZE / container
      const imgW = img.naturalWidth
      const imgH = img.naturalHeight

      // How many natural pixels fit in the display container per scale unit
      const displayedW = img.offsetWidth * cropScale
      const displayedH = img.offsetHeight * cropScale

      const srcX = (-cropOffset.x / cropScale) * (imgW / img.offsetWidth)
      const srcY = (-cropOffset.y / cropScale) * (imgH / img.offsetHeight)
      const srcW = (container / cropScale) * (imgW / img.offsetWidth)
      const srcH = (container / cropScale) * (imgH / img.offsetHeight)

      ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, CANVAS_SIZE, CANVAS_SIZE)

      canvas.toBlob(
        (blob) => {
          if (blob) {
            if (blob.size > MAX_SIZE_BYTES) {
              // Re-export at lower quality
              canvas.toBlob(
                (b2) => { if (b2) resolve(b2); else reject('Compression failed') },
                'image/jpeg', 0.6
              )
            } else {
              resolve(blob)
            }
          } else {
            reject('Failed to export blob')
          }
        },
        'image/jpeg', 0.85
      )
    })
  }

  const handleConfirmCrop = async () => {
    setUploading(true)
    setUploadError(null)
    try {
      const blob = await exportCrop()

      if (blob.size > MAX_SIZE_BYTES) {
        setUploadError(t.imageTooLargeMax1mb)
        setUploading(false)
        return
      }

      const ext = 'jpg'
      const path = `${userId}/avatar.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: 'image/jpeg' })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(path)

      // Bust cache with timestamp
      const url = `${publicUrl}?t=${Date.now()}`

      await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId)
      setAvatarUrl(url)
      setCropSrc(null)
      router.refresh()
    } catch (err: any) {
      setUploadError(err.message || t.uploadError)
    } finally {
      setUploading(false)
    }
  }

  // ---- Password logic ----

  const handleChangePassword = async () => {
    setPasswordError(null)
    setPasswordSuccess(false)

    if (newPassword.length < 8) {
      setPasswordError(t.passwordMin8Chars)
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t.passwordMismatch)
      return
    }

    setSavingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      setPasswordSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => {
        setShowPasswordForm(false)
        setPasswordSuccess(false)
      }, 2000)
    } catch (err: any) {
      setPasswordError(err.message || t.passwordChangeFailed)
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Profile Card */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-foreground text-base sm:text-lg">{t.profileInfoSectionTitle}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">{t.profileInfoSectionDesc}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-6">
          {/* Avatar + Name */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            {/* Avatar */}
            <div className="relative group shrink-0">
              <div className="h-20 w-20 rounded-full overflow-hidden bg-primary/20 flex items-center justify-center ring-2 ring-border">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-10 w-10 text-primary" />
                )}
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                title={t.changeAvatar}
              >
                <ImagePlus className="h-5 w-5 text-white" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {/* Name */}
            <div className="flex-1 text-center sm:text-left">
              {isEditing ? (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={t.displayNamePlaceholder}
                    className="max-w-xs"
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  />
                  <Button size="icon" variant="ghost" onClick={handleSaveName} disabled={saving} className="text-success hover:text-success shrink-0">
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => { setDisplayName(profile?.display_name || ''); setIsEditing(false) }} className="text-muted-foreground shrink-0">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <h2 className="text-xl font-semibold text-foreground">
                    {profile?.display_name || t.user}
                  </h2>
                  <Button size="icon" variant="ghost" onClick={() => setIsEditing(true)} className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0">
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground justify-center sm:justify-start">
                <Mail className="h-4 w-4 shrink-0" />
                {email}
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 text-xs text-primary hover:underline sm:hidden"
              >
                {t.changeProfilePhoto}
              </button>
            </div>
          </div>

          {/* Crop tool */}
          {cropSrc && (
            <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-3">
              <p className="text-sm font-medium text-foreground">{t.cropTitle}</p>
              <p className="text-xs text-muted-foreground">{t.cropDragHint}</p>

              {/* Crop box */}
              <div className="flex justify-center">
                <div
                  className="relative overflow-hidden rounded-full cursor-grab active:cursor-grabbing bg-muted"
                  style={{ width: 200, height: 200 }}
                  onMouseDown={handleCropMouseDown}
                  onMouseMove={handleCropMouseMove}
                  onMouseUp={handleCropMouseUp}
                  onMouseLeave={handleCropMouseUp}
                  onTouchStart={handleCropTouchStart}
                  onTouchMove={handleCropTouchMove}
                  onTouchEnd={handleCropMouseUp}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={cropImgRef}
                    src={cropSrc}
                    alt="Crop preview"
                    crossOrigin="anonymous"
                    draggable={false}
                    style={{
                      position: 'absolute',
                      transform: `translate(${cropOffset.x}px, ${cropOffset.y}px) scale(${cropScale})`,
                      transformOrigin: 'top left',
                      maxWidth: 'none',
                      userSelect: 'none',
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Circle overlay guide */}
                  <div className="absolute inset-0 rounded-full ring-2 ring-primary pointer-events-none" />
                </div>
              </div>

              {/* Zoom controls */}
              <div className="flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCropScale(s => Math.max(0.5, s - 0.1))}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-xs text-muted-foreground w-12 text-center">
                  {Math.round(cropScale * 100)}%
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCropScale(s => Math.min(3, s + 0.1))}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => { setCropOffset({ x: 0, y: 0 }); setCropScale(1) }}
                  title={t.resetCrop}
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
              </div>

              {uploadError && (
                <p className="text-xs text-destructive text-center">{uploadError}</p>
              )}

              <div className="flex gap-2 justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setCropSrc(null); setUploadError(null) }}
                >
                  {t.cancel}
                </Button>
                <Button
                  size="sm"
                  onClick={handleConfirmCrop}
                  disabled={uploading}
                >
                  <Upload className="mr-2 h-3 w-3" />
                  {uploading ? t.uploading : t.save}
                </Button>
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-accent/30 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4 shrink-0" />
                <span className="text-sm">{t.memberSince}</span>
              </div>
              <p className="mt-1 text-base sm:text-lg font-semibold text-foreground capitalize">{memberSinceLabel}</p>
            </div>
            <div className="rounded-xl border border-border bg-accent/30 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0" />
                <span className="text-sm">{t.totalShifts}</span>
              </div>
              <p className="mt-1 text-base sm:text-lg font-semibold text-foreground">{totalShifts}</p>
            </div>
            <div className="rounded-xl border border-border bg-accent/30 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0" />
                <span className="text-sm">{t.weeklyContract}</span>
              </div>
              <p className="mt-1 text-base sm:text-lg font-semibold text-foreground">
                {profile?.weekly_contract_hours || 35}h
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-foreground text-base sm:text-lg flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-primary" />
                {t.profilePasswordTitle}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm mt-1">
                {t.profilePasswordDesc}
              </CardDescription>
            </div>
            {!showPasswordForm && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPasswordForm(true)}
                className="shrink-0"
              >
                {t.edit}
              </Button>
            )}
          </div>
        </CardHeader>

        {showPasswordForm && (
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-sm text-foreground">{t.newPassword}</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t.passwordPlaceholderMin8}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm text-foreground">{t.confirmPassword}</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t.passwordConfirmPlaceholder}
                onKeyDown={(e) => e.key === 'Enter' && handleChangePassword()}
              />
            </div>

            {/* Password strength indicator */}
            {newPassword.length > 0 && (
              <div className="space-y-1">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((level) => {
                    const strength = Math.min(4, Math.floor(newPassword.length / 3))
                    return (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          level <= strength
                            ? strength <= 1 ? 'bg-destructive'
                            : strength <= 2 ? 'bg-warning'
                            : 'bg-success'
                            : 'bg-muted'
                        }`}
                      />
                    )
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {newPassword.length < 8
                    ? t.passwordCharsMissing(8 - newPassword.length)
                    : newPassword.length < 12
                      ? t.passwordStrengthOk
                      : t.passwordStrengthStrong}
                </p>
              </div>
            )}

            {passwordError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {passwordError}
              </p>
            )}
            {passwordSuccess && (
              <p className="rounded-lg bg-success/10 px-3 py-2 text-xs text-success">
                {t.passwordChanged}
              </p>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowPasswordForm(false)
                  setNewPassword('')
                  setConfirmPassword('')
                  setCurrentPassword('')
                  setPasswordError(null)
                }}
              >
                {t.cancel}
              </Button>
              <Button
                size="sm"
                onClick={handleChangePassword}
                disabled={savingPassword || newPassword.length < 8}
              >
                {savingPassword ? t.saving : t.save}
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Quick Links */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-foreground text-base sm:text-lg">{t.quickLinks}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              className="h-auto justify-start gap-3 p-4"
              onClick={() => router.push('/settings')}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-medium text-foreground">{t.goSettings}</p>
                <p className="text-sm text-muted-foreground">{t.goSettingsDesc}</p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto justify-start gap-3 p-4"
              onClick={() => router.push('/recap')}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="font-medium text-foreground">{t.goRecap}</p>
                <p className="text-sm text-muted-foreground">{t.goRecapDesc}</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
