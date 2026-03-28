'use client'

import { useLocale } from '@/lib/locale-context'

type PageTitleKey = 'settingsTitle' | 'leavesTitle' | 'recapTitle' | 'profileTitle'

export function LocalizedPageTitle({ titleKey }: { titleKey: PageTitleKey }) {
  const { t } = useLocale()
  return <h1 className="mb-8 text-3xl font-bold text-foreground">{t[titleKey]}</h1>
}
