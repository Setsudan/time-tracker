'use client'

import { useState, useMemo } from 'react'
import useSWR from 'swr'
import { format, startOfMonth, endOfMonth, subMonths, parseISO, startOfWeek, endOfWeek, eachWeekOfInterval } from 'date-fns'
import { getDateFnsLocale } from '@/lib/date-fns-locale'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { Shift, calculateWeeklyOvertime, formatHoursMinutes } from '@/lib/timeLogic'
import { Leave, getExpectedWeeklyHours } from '@/lib/holidays'
import { Download, FileText, TrendingUp, Clock, AlertTriangle, Euro, CalendarDays, List } from 'lucide-react'
import { generateCSV, generatePDF } from '@/lib/export'
import { CalendarView } from './calendar-view'
import { useLocale } from '@/lib/locale-context'

interface RecapDashboardProps {
  userId: string
  weeklyContractHours: number
  hourlyWage: number | null
}

export function RecapDashboard({ userId, weeklyContractHours, hourlyWage }: RecapDashboardProps) {
  const supabase = createClient()
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)
  const [period, setPeriod] = useState('current')
  const [exporting, setExporting] = useState<string | null>(null)
  const [view, setView] = useState<'list' | 'calendar'>('list')

  const periodOptions = [
    { value: 'current', label: t.periodCurrent },
    { value: '1', label: t.period1 },
    { value: '3', label: t.period3 },
    { value: '6', label: t.period6 },
    { value: '12', label: t.period12 },
  ]

  const dateRange = useMemo(() => {
    const now = new Date()
    let start: Date
    let end: Date = endOfMonth(now)

    if (period === 'current') {
      start = startOfMonth(now)
    } else {
      const months = parseInt(period)
      start = startOfMonth(subMonths(now, months))
    }

    return { start, end }
  }, [period])

  const { data: shifts, isLoading } = useSWR<Shift[]>(
    [`shifts-recap`, userId, dateRange.start, dateRange.end],
    async () => {
      const { data, error } = await supabase
        .from('shifts')
        .select('*')
        .eq('user_id', userId)
        .gte('start_time', dateRange.start.toISOString())
        .lte('start_time', dateRange.end.toISOString())
        .not('end_time', 'is', null)
        .order('start_time', { ascending: true })

      if (error) throw error
      return data || []
    }
  )

  const { data: leaves } = useSWR<Leave[]>(
    [`leaves-recap`, userId],
    async () => {
      const { data, error } = await supabase
        .from('leaves')
        .select('*')
        .eq('user_id', userId)
        .order('start_date', { ascending: false })

      if (error) throw error
      return data || []
    }
  )

  const stats = useMemo(() => {
    if (!shifts || shifts.length === 0) {
      return {
        totalHours: 0,
        totalOvertime25: 0,
        totalOvertime50: 0,
        totalOvertimeHours: 0,
        weeklyBreakdown: [],
        violations: 0,
        estimatedEarnings: 0,
        estimatedOvertimeEarnings: 0,
      }
    }

    const weeks = eachWeekOfInterval(
      { start: dateRange.start, end: dateRange.end },
      { weekStartsOn: 1 }
    )

    let totalHours = 0
    let totalOvertime25 = 0
    let totalOvertime50 = 0
    let violations = 0
    const weeklyBreakdown: Array<{
      weekStart: Date
      hours: number
      overtime25: number
      overtime50: number
      hasViolation: boolean
    }> = []

    weeks.forEach((weekStart) => {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 })
      const weekShifts = shifts.filter((s) => {
        const shiftDate = parseISO(s.start_time)
        return shiftDate >= weekStart && shiftDate <= weekEnd
      })

      if (weekShifts.length > 0) {
        const { expectedHours } = getExpectedWeeklyHours(
          weekStart,
          weekEnd,
          weeklyContractHours,
          leaves || []
        )
        const weekCalc = calculateWeeklyOvertime(weekShifts, expectedHours)
        totalHours += weekCalc.totalWorkedHours
        totalOvertime25 += weekCalc.overtimeTier1Hours
        totalOvertime50 += weekCalc.overtimeTier2Hours
        
        const hasViolation = weekCalc.flags.exceedsMaxDailyHours || weekCalc.flags.insufficientRest
        if (hasViolation) violations++

        weeklyBreakdown.push({
          weekStart,
          hours: weekCalc.totalWorkedHours,
          overtime25: weekCalc.overtimeTier1Hours,
          overtime50: weekCalc.overtimeTier2Hours,
          hasViolation,
        })
      }
    })

    const totalOvertimeHours = totalOvertime25 + totalOvertime50
    
    let estimatedEarnings = 0
    let estimatedOvertimeEarnings = 0
    if (hourlyWage) {
      const regularHours = totalHours - totalOvertimeHours
      estimatedEarnings = regularHours * hourlyWage
      estimatedOvertimeEarnings = (totalOvertime25 * hourlyWage * 1.25) + (totalOvertime50 * hourlyWage * 1.5)
      estimatedEarnings += estimatedOvertimeEarnings
    }

    return {
      totalHours,
      totalOvertime25,
      totalOvertime50,
      totalOvertimeHours,
      weeklyBreakdown,
      violations,
      estimatedEarnings,
      estimatedOvertimeEarnings,
    }
  }, [shifts, dateRange, weeklyContractHours, hourlyWage, leaves])

  const handleExportCSV = async () => {
    if (!shifts) return
    setExporting('csv')
    try {
      await generateCSV(shifts, stats, dateRange, weeklyContractHours, locale)
    } finally {
      setExporting(null)
    }
  }

  const handleExportPDF = async () => {
    if (!shifts) return
    setExporting('pdf')
    try {
      await generatePDF(shifts, stats, dateRange, weeklyContractHours, hourlyWage, locale)
    } finally {
      setExporting(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Period selector, view toggle, and export buttons */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-full sm:w-44 bg-input border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periodOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* View toggle */}
          <div className="flex rounded-lg border border-border overflow-hidden shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setView('list')}
              className={`rounded-none px-3 h-9 ${view === 'list' ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'text-muted-foreground'}`}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setView('calendar')}
              className={`rounded-none px-3 h-9 border-l border-border ${view === 'calendar' ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'text-muted-foreground'}`}
            >
              <CalendarDays className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportCSV}
            disabled={exporting !== null || !shifts?.length}
            className="border-border flex-1 sm:flex-none"
            size="sm"
          >
            <Download className="mr-2 h-4 w-4" />
            {exporting === 'csv' ? t.exporting : t.exportCsv}
          </Button>
          <Button
            variant="outline"
            onClick={handleExportPDF}
            disabled={exporting !== null || !shifts?.length}
            className="border-border flex-1 sm:flex-none"
            size="sm"
          >
            <FileText className="mr-2 h-4 w-4" />
            {exporting === 'pdf' ? t.exporting : t.exportPdf}
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
            <CardDescription className="flex items-center gap-2 text-xs sm:text-sm">
              <Clock className="h-4 w-4 hidden sm:block" />
              {t.totalHours}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <p className="text-2xl sm:text-3xl font-bold text-foreground">
              {formatHoursMinutes(stats.totalHours)}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t.weeks(stats.weeklyBreakdown.length)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
            <CardDescription className="flex items-center gap-2 text-xs sm:text-sm">
              <TrendingUp className="h-4 w-4 hidden sm:block" />
              {t.totalOvertime}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <p className="text-2xl sm:text-3xl font-bold text-primary">
              {formatHoursMinutes(stats.totalOvertimeHours)}
            </p>
            <div className="flex flex-col sm:flex-row sm:gap-4 text-xs sm:text-sm text-muted-foreground">
              <span>+25%: {formatHoursMinutes(stats.totalOvertime25)}</span>
              <span>+50%: {formatHoursMinutes(stats.totalOvertime50)}</span>
            </div>
          </CardContent>
        </Card>

        {hourlyWage && (
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
              <CardDescription className="flex items-center gap-2 text-xs sm:text-sm">
                <Euro className="h-4 w-4 hidden sm:block" />
                {t.estimatedEarnings}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
              <p className="text-2xl sm:text-3xl font-bold text-foreground">
                {stats.estimatedEarnings.toFixed(0)} EUR
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {t.overtimeEurLine(stats.estimatedOvertimeEarnings.toFixed(0))}
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
            <CardDescription className="flex items-center gap-2 text-xs sm:text-sm">
              <AlertTriangle className="h-4 w-4 hidden sm:block" />
              {t.alerts}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <p className={`text-2xl sm:text-3xl font-bold ${stats.violations > 0 ? 'text-warning' : 'text-foreground'}`}>
              {stats.violations}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t.alertsCount(stats.violations)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* List view: Weekly breakdown */}
      {view === 'list' && (
      <Card className="border-border bg-card">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-foreground text-base sm:text-lg">{t.weeklyBreakdown}</CardTitle>
          <CardDescription className="text-xs sm:text-sm">{t.weeklyBreakdownDesc}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          {stats.weeklyBreakdown.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">{t.noDataPeriod}</p>
          ) : (
            <div className="space-y-2 sm:space-y-3">
              {stats.weeklyBreakdown.map((week, i) => (
                <div
                  key={i}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between rounded-2xl border p-3 sm:p-4 gap-2 sm:gap-4 ${
                    week.hasViolation ? 'border-warning/50 bg-warning/5' : 'border-border'
                  }`}
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground text-sm sm:text-base truncate">
                        {t.weekLabel(format(week.weekStart, 'd MMM', { locale: dfLocale }))}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        {t.workedLabel(formatHoursMinutes(week.hours))}
                      </p>
                    </div>
                    {week.hasViolation && (
                      <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                    )}
                  </div>
                  <div className="text-left sm:text-right">
                    {(week.overtime25 > 0 || week.overtime50 > 0) ? (
                      <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0">
                        <p className="font-medium text-primary text-sm sm:text-base">
                          {t.overtimeLabel(formatHoursMinutes(week.overtime25 + week.overtime50))}
                        </p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">
                          {week.overtime25 > 0 && `+25%: ${formatHoursMinutes(week.overtime25)}`}
                          {week.overtime25 > 0 && week.overtime50 > 0 && ' | '}
                          {week.overtime50 > 0 && `+50%: ${formatHoursMinutes(week.overtime50)}`}
                        </p>
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-sm">{t.noOvertime}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Calendar view */}
      {view === 'calendar' && (
        <div className="space-y-4">
          {Array.from({ length: Math.max(1, period === 'current' ? 1 : parseInt(period)) }).map((_, idx) => {
            const monthDate = subMonths(dateRange.end, idx)
            return (
              <CalendarView
                key={idx}
                shifts={shifts || []}
                leaves={leaves ?? []}
                month={startOfMonth(monthDate)}
                weeklyContractHours={weeklyContractHours}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
