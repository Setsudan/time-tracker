'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Clock, AlertCircle } from 'lucide-react'
import { useLocale } from '@/lib/locale-context'

export function AuthForm() {
  const router = useRouter()
  const { t, locale, setLocale } = useLocale()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [hourlyWage, setHourlyWage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      setIsLoading(false)
    } else {
      router.refresh()
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    const supabase = createClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/`,
        data: { display_name: displayName || email.split('@')[0] },
      },
    })
    if (error) {
      setError(error.message)
      setIsLoading(false)
    } else if (data.user && !data.session) {
      setMessage(t.checkEmail)
      setIsLoading(false)
    } else {
      if (data.user && hourlyWage) {
        await supabase.from('profiles').update({ hourly_wage: parseFloat(hourlyWage) }).eq('id', data.user.id)
      }
      router.refresh()
    }
  }

  return (
    <Card className="w-full max-w-md border-border bg-card">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Clock className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl text-foreground">{t.authTitle}</CardTitle>
        <CardDescription className="text-muted-foreground">{t.authDesc}</CardDescription>
        <div className="flex items-center justify-center gap-2 pt-3">
          <span className="text-xs text-muted-foreground">{t.languageLabel}</span>
          <div className="flex overflow-hidden rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setLocale('fr')}
              className={`px-2 py-1 text-xs font-medium transition-colors ${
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
              className={`border-l border-border px-2 py-1 text-xs font-medium transition-colors ${
                locale === 'en'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {message ? (
          <div className="rounded-lg bg-success/10 p-4 text-center text-success">{message}</div>
        ) : (
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-secondary">
              <TabsTrigger value="signin" className="data-[state=active]:bg-card">
                {t.signIn}
              </TabsTrigger>
              <TabsTrigger value="signup" className="data-[state=active]:bg-card">
                {t.signUp}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-4">
              <form onSubmit={handleSignIn}>
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="signin-email">{t.email}</FieldLabel>
                    <Input
                      id="signin-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      required
                      className="bg-input text-foreground"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="signin-password">{t.password}</FieldLabel>
                    <Input
                      id="signin-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      required
                      className="bg-input text-foreground"
                    />
                  </Field>
                  {error && (
                    <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {error}
                    </div>
                  )}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? t.signingIn : t.signInBtn}
                  </Button>
                </FieldGroup>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-4">
              <form onSubmit={handleSignUp}>
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="signup-name">{t.name}</FieldLabel>
                    <Input
                      id="signup-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t.namePlaceholder}
                      className="bg-input text-foreground"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="signup-email">{t.email}</FieldLabel>
                    <Input
                      id="signup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      required
                      className="bg-input text-foreground"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="signup-password">{t.password}</FieldLabel>
                    <Input
                      id="signup-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.passwordMin}
                      minLength={6}
                      required
                      className="bg-input text-foreground"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="signup-wage">{t.hourlyWageLabel}</FieldLabel>
                    <Input
                      id="signup-wage"
                      type="number"
                      step="0.01"
                      min="0"
                      value={hourlyWage}
                      onChange={(e) => setHourlyWage(e.target.value)}
                      placeholder={t.hourlyWagePlaceholder}
                      className="bg-input text-foreground"
                    />
                  </Field>
                  {error && (
                    <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {error}
                    </div>
                  )}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? t.signingUp : t.signUpBtn}
                  </Button>
                </FieldGroup>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}
