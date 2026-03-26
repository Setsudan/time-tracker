import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/app-shell'
import { RecapDashboard } from '@/components/recap/recap-dashboard'

export default async function RecapPage() {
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
      <h1 className="mb-8 text-3xl font-bold text-foreground">Recapitulatif</h1>
      <RecapDashboard 
        userId={user.id} 
        weeklyContractHours={profile?.weekly_contract_hours || 35}
        hourlyWage={profile?.hourly_wage}
      />
    </AppShell>
  )
}
