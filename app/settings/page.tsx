import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/app-shell'
import { SettingsForm } from '@/components/settings/settings-form'
import { LocalizedPageTitle } from '@/components/localized-page-title'

export default async function SettingsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <AppShell displayName={profile?.display_name} theme={profile?.theme} background={profile?.background}>
      <LocalizedPageTitle titleKey="settingsTitle" />
      <SettingsForm profile={profile} userId={user.id} />
    </AppShell>
  )
}
