import { createClient } from '@/lib/supabase/server'
import { Dashboard } from '@/components/dashboard/dashboard'
import { AuthForm } from '@/components/auth/auth-form'
import { AppShell } from '@/components/app-shell'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <AuthForm />
      </main>
    )
  }

  // Fetch user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <AppShell displayName={profile?.display_name} theme={profile?.theme} background={profile?.background}>
      <Dashboard initialProfile={profile} userId={user.id} />
    </AppShell>
  )
}
