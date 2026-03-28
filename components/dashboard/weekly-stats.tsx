'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Clock, TrendingUp, AlertTriangle, Euro, CalendarOff } from 'lucide-react'
import { WeeklyCalculation, formatHoursMinutes, calculateOvertimeEarnings } from '@/lib/timeLogic'
import { NonWorkingDay } from '@/lib/holidays'
import { format } from 'date-fns'
import { useLocale } from '@/lib/locale-context'
import { getDateFnsLocale } from '@/lib/date-fns-locale'

interface ExpectedHoursData {
  expectedHours: number
  workingDays: number
  totalDays: number
  nonWorkingDays: NonWorkingDay[]
}

interface WeeklyStatsProps {
  calculation: WeeklyCalculation
  hourlyWage?: number
  expectedHoursData?: ExpectedHoursData
  fullContractHours?: number
}

export function WeeklyStats({ calculation, hourlyWage, expectedHoursData, fullContractHours }: WeeklyStatsProps) {
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)
  const progressPercent = Math.min(
    100,
    (calculation.totalWorkedHours / calculation.contractHours) * 100
  )
  const hasOvertime = calculation.overtimeTier1Hours > 0 || calculation.overtimeTier2Hours > 0
  const hasWarnings = calculation.flags.exceedsMaxDailyHours || calculation.flags.insufficientRest
  const hasNonWorkingDays = expectedHoursData && expectedHoursData.nonWorkingDays.length > 0

  const earnings = hourlyWage
    ? calculateOvertimeEarnings(calculation, hourlyWage)
    : null

  return (
    <div className="space-y-4">
      {/* Non-working days notice */}
      {hasNonWorkingDays && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/20">
              <CalendarOff className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground text-sm sm:text-base">
                {t.nonWorkingDays(expectedHoursData.nonWorkingDays.length)}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
                {expectedHoursData.nonWorkingDays.map((day, i) => (
                  <Badge key={i} variant="secondary" className="bg-primary/10 text-primary text-xs">
                    {format(day.date, 'EEE d', { locale: dfLocale })} - {day.reason}
                  </Badge>
                ))}
              </div>
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
                {t.adjustedGoal(parseFloat(expectedHoursData.expectedHours.toFixed(1)), fullContractHours ?? 35)}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
            {t.weekHours}
          </CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground hidden sm:block" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="text-xl sm:text-2xl font-bold text-foreground">
            {formatHoursMinutes(calculation.totalWorkedHours)}
          </div>
          <Progress value={progressPercent} className="mt-2 sm:mt-3 h-1.5 sm:h-2" />
          <p className="mt-1.5 sm:mt-2 text-[10px] sm:text-xs text-muted-foreground">
            {t.on} {calculation.contractHours}h
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
            {t.overtime}
          </CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground hidden sm:block" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <span className="text-xl sm:text-2xl font-bold text-foreground">
              {formatHoursMinutes(calculation.overtimeTier1Hours + calculation.overtimeTier2Hours)}
            </span>
            {hasOvertime && (
              <Badge variant="secondary" className="bg-primary/20 text-primary text-[10px] sm:text-xs w-fit">
                +25%/+50%
              </Badge>
            )}
          </div>
          <div className="mt-1.5 sm:mt-2 flex flex-col sm:flex-row sm:gap-4 text-[10px] sm:text-xs text-muted-foreground">
            <span>+25%: {formatHoursMinutes(calculation.overtimeTier1Hours)}</span>
            <span>+50%: {formatHoursMinutes(calculation.overtimeTier2Hours)}</span>
          </div>
        </CardContent>
      </Card>

      {earnings && (
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2 sm:p-6 sm:pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
              {t.bonusEarnings}
            </CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground hidden sm:block" />
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <div className="text-xl sm:text-2xl font-bold text-success">
              +{earnings.totalOvertimeEarnings.toFixed(0)}EUR
            </div>
            <div className="mt-1.5 sm:mt-2 flex flex-col sm:flex-row sm:gap-4 text-[10px] sm:text-xs text-muted-foreground">
              <span>+25%: {earnings.tier1Earnings.toFixed(0)}EUR</span>
              <span>+50%: {earnings.tier2Earnings.toFixed(0)}EUR</span>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className={`border-border bg-card ${hasWarnings ? 'border-warning/50' : ''}`}>
        <CardHeader className="flex flex-row items-center justify-between p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
            {t.alerts}
          </CardTitle>
          <AlertTriangle className={`h-4 w-4 hidden sm:block ${hasWarnings ? 'text-warning' : 'text-muted-foreground'}`} />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          {hasWarnings ? (
            <div className="flex flex-col gap-1.5 sm:gap-2">
              {calculation.flags.exceedsMaxDailyHours && (
                <Badge variant="outline" className="border-warning text-warning text-[10px] sm:text-xs w-fit">
                  {t.shiftsOver10h(calculation.flags.shiftsExceedingMax.length)}
                </Badge>
              )}
              {calculation.flags.insufficientRest && (
                <Badge variant="outline" className="border-warning text-warning text-[10px] sm:text-xs w-fit">
                  {t.restUnder11h}
                </Badge>
              )}
            </div>
          ) : (
            <div className="text-xl sm:text-2xl font-bold text-success">{t.noAlerts}</div>
          )}
          <p className="mt-1.5 sm:mt-2 text-[10px] sm:text-xs text-muted-foreground">
            {t.laborLaw}
          </p>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
