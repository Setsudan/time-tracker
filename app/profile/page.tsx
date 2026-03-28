import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/app-shell'
import { ProfileView } from '@/components/profile/profile-view'
import { LocalizedPageTitle } from '@/components/localized-page-title'

export default async function ProfilePage() {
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

  // Get shift stats
  const { data: shifts } = await supabase
    .from('shifts')
    .select('*')
    .eq('user_id', user.id)

  const totalShifts = shifts?.length || 0
  return (
    <AppShell displayName={profile?.display_name} theme={profile?.theme} background={profile?.background}>
      <LocalizedPageTitle titleKey="profileTitle" />
      <ProfileView
        profile={profile}
        userId={user.id}
        email={user.email || ''}
        totalShifts={totalShifts}
        memberSinceAt={profile?.created_at ?? null}
      />
    </AppShell>
  )
}
