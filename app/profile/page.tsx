import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/app-shell'
import { ProfileView } from '@/components/profile/profile-view'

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
  const memberSince = profile?.created_at 
    ? new Date(profile.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : 'Inconnu'

  return (
    <AppShell displayName={profile?.display_name} theme={profile?.theme} background={profile?.background}>
      <h1 className="mb-8 text-3xl font-bold text-foreground">Mon Profil</h1>
      <ProfileView 
        profile={profile} 
        userId={user.id}
        email={user.email || ''}
        totalShifts={totalShifts}
        memberSince={memberSince}
      />
    </AppShell>
  )
}
