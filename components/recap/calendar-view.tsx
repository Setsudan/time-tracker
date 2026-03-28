'use client'

import { useMemo } from 'react'
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  parseISO,
  format,
  isSameMonth,
  isToday,
  startOfWeek,
  endOfWeek,
  addDays,
} from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Shift, calculateShiftDuration } from '@/lib/timeLogic'
import { isFrenchHoliday, isOnLeave, type Leave } from '@/lib/holidays'
import type { Translations } from '@/lib/i18n'
import { useLocale } from '@/lib/locale-context'
import { getDateFnsLocale } from '@/lib/date-fns-locale'

function leaveTypeLabel(type: string, t: Translations): string {
  switch (type) {
    case 'conge':
      return t.leaveCongeOption
    case 'maladie':
      return t.leaveMaladieOption
    case 'rtt':
      return t.leaveRttOption
    case 'alternance':
      return t.leaveAlternanceOption
    case 'sans_solde':
      return t.leaveSansSoldeOption
    case 'autre':
      return t.leaveAutreOption
    default:
      return t.leaveAutreOption
  }
}

interface CalendarViewProps {
  shifts: Shift[]
  leaves?: Leave[]
  month: Date
  weeklyContractHours: number
}

export function CalendarView({
  shifts,
  leaves = [],
  month,
  weeklyContractHours,
}: CalendarViewProps) {
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)
  const dailyHoursTarget = weeklyContractHours / 5

  const dayLabels = useMemo(() => {
    const monday = new Date(2024, 0, 1)
    return [0, 1, 2, 3, 4, 5, 6].map((i) => format(addDays(monday, i), 'EEE', { locale: dfLocale }))
  }, [dfLocale])

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(month)
    const monthEnd = endOfMonth(month)
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
    return eachDayOfInterval({ start: calStart, end: calEnd })
  }, [month])

  const dayShiftMap = useMemo(() => {
    const map: Record<string, number> = {}
    for (const shift of shifts) {
      if (!shift.end_time) continue
      const key = format(parseISO(shift.start_time), 'yyyy-MM-dd')
      const { workedHours } = calculateShiftDuration(shift)
      map[key] = (map[key] || 0) + workedHours
    }
    return map
  }, [shifts])

  const getIntensity = (hours: number): string => {
    if (hours === 0) return ''
    const ratio = Math.min(hours / dailyHoursTarget, 1.4)
    if (ratio >= 1.2) return 'bg-primary text-primary-foreground'
    if (ratio >= 0.9) return 'bg-primary/70 text-primary-foreground'
    if (ratio >= 0.6) return 'bg-primary/45 text-foreground'
    if (ratio >= 0.3) return 'bg-primary/25 text-foreground'
    return 'bg-primary/12 text-foreground'
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="capitalize text-foreground text-base sm:text-lg">
          {format(month, 'MMMM yyyy', { locale: dfLocale })}
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          {t.calendarSubtitle(dailyHoursTarget.toFixed(1))}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="mb-1 grid grid-cols-7">
          {dayLabels.map((label) => (
            <div
              key={label}
              className="py-1 text-center text-[10px] font-medium text-muted-foreground sm:text-xs"
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
          {calendarDays.map((day) => {
            const key = format(day, 'yyyy-MM-dd')
            const hours = dayShiftMap[key] || 0
            const inMonth = isSameMonth(day, month)
            const today = isToday(day)
            const isWeekend = getDay(day) === 0 || getDay(day) === 6
            const holidayName = isFrenchHoliday(day)
            const { isOnLeave: onLeave, leave } = isOnLeave(day, leaves)
            const hasHoliday = Boolean(holidayName)
            const hasLeave = onLeave && Boolean(leave)

            const titleParts: string[] = []
            if (holidayName) titleParts.push(holidayName)
            if (leave) titleParts.push(leaveTypeLabel(leave.type, t))
            if (hours > 0) titleParts.push(t.calendarCellHoursTitle(hours.toFixed(1)))
            const title = titleParts.length > 0 ? titleParts.join(' - ') : ''

            const leaveWeekdayBg =
              inMonth && hasLeave && !isWeekend && !hasHoliday && hours === 0
            const leaveWeekendBg =
              inMonth && hasLeave && isWeekend && !hasHoliday && hours === 0
            const plainWeekendBg =
              inMonth && isWeekend && hours === 0 && !hasHoliday && !hasLeave

            const intensity = inMonth && hours > 0 ? getIntensity(hours) : ''
            const ringHolidayWork = hasHoliday && inMonth && hours > 0
            const ringLeaveWork = hasLeave && !hasHoliday && !isWeekend && inMonth && hours > 0

            const showHolidayDot = inMonth && hours === 0 && hasHoliday
            const showLeaveDot =
              inMonth && hours === 0 && hasLeave && (isWeekend || hasHoliday)

            return (
              <div
                key={key}
                title={title}
                className={[
                  'relative flex flex-col items-center justify-center rounded-lg sm:rounded-xl',
                  'aspect-square p-0.5 sm:p-1 transition-colors',
                  !inMonth ? 'opacity-20' : '',
                  today ? 'ring-2 ring-primary ring-offset-1 ring-offset-card' : '',
                  hasHoliday && inMonth ? 'bg-warning/15' : '',
                  leaveWeekdayBg ? 'bg-sky-500/15 dark:bg-sky-400/10' : '',
                  leaveWeekendBg ? 'bg-sky-500/10 dark:bg-sky-400/10' : '',
                  plainWeekendBg ? 'bg-muted/30' : '',
                  intensity,
                  ringHolidayWork ? 'ring-1 ring-warning/50 ring-inset' : '',
                  ringLeaveWork ? 'ring-1 ring-sky-500/50 ring-inset dark:ring-sky-400/40' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span
                  className={[
                    'text-[10px] font-medium leading-none sm:text-xs',
                    !inMonth ? 'text-muted-foreground' : '',
                    today && !hours ? 'font-bold text-primary' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {format(day, 'd')}
                </span>
                {hours > 0 && inMonth && (
                  <span className="mt-0.5 font-mono text-[8px] leading-none opacity-80 sm:text-[10px]">
                    {hours.toFixed(1)}h
                  </span>
                )}
                {inMonth && hours === 0 && (showHolidayDot || showLeaveDot) && (
                  <span className="mt-0.5 flex items-center justify-center gap-0.5">
                    {showHolidayDot && (
                      <span className="h-1 w-1 shrink-0 rounded-full bg-warning" />
                    )}
                    {showLeaveDot && (
                      <span className="h-1 w-1 shrink-0 rounded-full bg-sky-500 dark:bg-sky-400" />
                    )}
                  </span>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-3">
          <span className="text-xs text-muted-foreground">{t.calendarIntensityLabel}</span>
          {[
            { label: t.calendarLegendLight, cls: 'bg-primary/25' },
            { label: t.calendarLegendMid, cls: 'bg-primary/45' },
            { label: t.calendarLegendHigh, cls: 'bg-primary/70' },
            { label: t.calendarLegendOvertime, cls: 'bg-primary' },
          ].map(({ label, cls }) => (
            <div key={label} className="flex items-center gap-1">
              <div className={`h-3 w-3 rounded sm:h-3.5 sm:w-3.5 ${cls}`} />
              <span className="text-[10px] text-muted-foreground sm:text-xs">{label}</span>
            </div>
          ))}
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-warning/40 sm:h-3.5 sm:w-3.5" />
            <span className="text-[10px] text-muted-foreground sm:text-xs">{t.exportHoliday}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-sky-500/40 sm:h-3.5 sm:w-3.5 dark:bg-sky-400/35" />
            <span className="text-[10px] text-muted-foreground sm:text-xs">{t.calendarLegendLeave}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
