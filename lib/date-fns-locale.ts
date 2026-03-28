import { fr, enUS } from 'date-fns/locale'
import type { Locale } from './i18n'

export function getDateFnsLocale(locale: Locale) {
  return locale === 'en' ? enUS : fr
}
