'use client'

import { useState, useCallback } from 'react'
import useSWR from 'swr'
import { format, parseISO, getYear, startOfYear, endOfYear, isAfter, isBefore } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { createClient } from '@/lib/supabase/client'
import { Leave, getFrenchHolidays, getLeaveTypeColor, countWorkingDays } from '@/lib/holidays'
import { LeaveForm } from './leave-form'
import {
  Calendar,
  Trash2,
  Plus,
  Sun,
  Heart,
  Clock,
  GraduationCap,
  Wallet,
  Briefcase,
} from 'lucide-react'
import { useLocale } from '@/lib/locale-context'
import { getDateFnsLocale } from '@/lib/date-fns-locale'
import type { Translations } from '@/lib/i18n'

interface LeavesDashboardProps {
  userId: string
}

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
      return type
  }
}

const fetcher = async (url: string) => {
  const supabase = createClient()
  const { data, error } = await supabase.from('leaves').select('*').order('start_date', { ascending: false })

  if (error) throw error
  return data as Leave[]
}

export function LeavesDashboard({ userId }: LeavesDashboardProps) {
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)
  const { data: leaves, isLoading, mutate } = useSWR('/api/leaves', fetcher)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const supabase = createClient()

  const currentYear = getYear(new Date())
  const holidays = getFrenchHolidays(currentYear)

  const handleAddLeave = useCallback(
    async (leaveData: { start_date: string; end_date: string; type: string; notes: string }) => {
      const { error } = await supabase.from('leaves').insert({
        user_id: userId,
        ...leaveData,
      })

      if (!error) {
        mutate()
        setShowForm(false)
      }
    },
    [supabase, userId, mutate]
  )

  const handleDelete = useCallback(
    async (id: string) => {
      setDeletingId(id)
      const { error } = await supabase.from('leaves').delete().eq('id', id)

      if (!error) {
        mutate()
      }
      setDeletingId(null)
    },
    [supabase, mutate]
  )

  const yearStart = startOfYear(new Date())
  const yearLeaves =
    leaves?.filter((l) => {
      const start = parseISO(l.start_date)
      return isAfter(start, yearStart) || format(start, 'yyyy') === currentYear.toString()
    }) || []

  const totalLeaveDays = yearLeaves.reduce((acc, leave) => {
    const start = parseISO(leave.start_date)
    const end = parseISO(leave.end_date)
    return acc + countWorkingDays(start, end, [])
  }, 0)

  const leavesByType = yearLeaves.reduce(
    (acc, leave) => {
      acc[leave.type] =
        (acc[leave.type] || 0) +
        countWorkingDays(parseISO(leave.start_date), parseISO(leave.end_date), [])
      return acc
    },
    {} as Record<string, number>
  )

  const today = new Date()

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 sm:h-12 sm:w-12">
                <Calendar className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{t.totalYear(currentYear)}</p>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {totalLeaveDays}
                  {t.dayShortSuffix}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 sm:h-12 sm:w-12">
                <Sun className="h-5 w-5 text-blue-400 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{t.conge}</p>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {leavesByType.conge || 0}
                  {t.dayShortSuffix}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-green-500/10 sm:h-12 sm:w-12">
                <Clock className="h-5 w-5 text-green-400 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{t.rtt}</p>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {leavesByType.rtt || 0}
                  {t.dayShortSuffix}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-500/10 sm:h-12 sm:w-12">
                <Heart className="h-5 w-5 text-red-400 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{t.maladie}</p>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {leavesByType.maladie || 0}
                  {t.dayShortSuffix}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 sm:h-12 sm:w-12">
                <GraduationCap className="h-5 w-5 text-violet-400 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{t.alternance}</p>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {leavesByType.alternance || 0}
                  {t.dayShortSuffix}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 sm:h-12 sm:w-12">
                <Wallet className="h-5 w-5 text-amber-400 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{t.sansSolde}</p>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {leavesByType.sans_solde || 0}
                  {t.dayShortSuffix}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="order-2 lg:order-1 lg:col-span-2">
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-6">
              <div>
                <CardTitle className="text-base text-foreground sm:text-lg">{t.leaveListTitle}</CardTitle>
                <CardDescription className="text-xs sm:text-sm">{t.leavesSubtitle}</CardDescription>
              </div>
              <Button onClick={() => setShowForm(true)} className="w-full gap-2 sm:w-auto" size="sm">
                <Plus className="h-4 w-4" />
                {t.declareLeave}
              </Button>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
              {showForm && (
                <div className="mb-4 sm:mb-6">
                  <LeaveForm onSubmit={handleAddLeave} onCancel={() => setShowForm(false)} />
                </div>
              )}

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : !leaves || leaves.length === 0 ? (
                <div className="py-8 text-center sm:py-12">
                  <Calendar className="mx-auto h-10 w-10 text-muted-foreground/50 sm:h-12 sm:w-12" />
                  <p className="mt-3 text-sm text-muted-foreground sm:mt-4 sm:text-base">{t.noLeaves}</p>
                  <Button variant="outline" className="mt-3 sm:mt-4" size="sm" onClick={() => setShowForm(true)}>
                    {t.declare}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-3 sm:hidden">
                    {leaves.map((leave) => {
                      const start = parseISO(leave.start_date)
                      const end = parseISO(leave.end_date)
                      const days = countWorkingDays(start, end, [])
                      const isPast = isBefore(end, today)

                      return (
                        <div
                          key={leave.id}
                          className={`rounded-2xl border border-border p-3 ${isPast ? 'opacity-60' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className={`${getLeaveTypeColor(leave.type)} text-xs`}>
                                  {leaveTypeLabel(leave.type, t)}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {days}
                                  {t.dayShortSuffix}
                                </span>
                              </div>
                              <p className="mt-2 text-sm font-medium text-foreground">
                                {format(start, 'd MMM', { locale: dfLocale })}
                                {leave.start_date !== leave.end_date && (
                                  <span className="text-muted-foreground">
                                    {' '}
                                    - {format(end, 'd MMM', { locale: dfLocale })}
                                  </span>
                                )}
                              </p>
                              {leave.notes && (
                                <p className="mt-1 truncate text-xs text-muted-foreground">{leave.notes}</p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(leave.id)}
                              disabled={deletingId === leave.id}
                              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="hidden sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border">
                          <TableHead className="text-muted-foreground">{t.period}</TableHead>
                          <TableHead className="text-muted-foreground">{t.type}</TableHead>
                          <TableHead className="text-muted-foreground">{t.daysTableHeader}</TableHead>
                          <TableHead className="text-muted-foreground">{t.notes}</TableHead>
                          <TableHead className="text-right text-muted-foreground">{t.actions}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leaves.map((leave) => {
                          const start = parseISO(leave.start_date)
                          const end = parseISO(leave.end_date)
                          const days = countWorkingDays(start, end, [])
                          const isPast = isBefore(end, today)

                          return (
                            <TableRow key={leave.id} className={`border-border ${isPast ? 'opacity-60' : ''}`}>
                              <TableCell className="font-medium text-foreground">
                                <div className="flex flex-col">
                                  <span>{format(start, 'd MMM', { locale: dfLocale })}</span>
                                  {leave.start_date !== leave.end_date && (
                                    <span className="text-xs text-muted-foreground">
                                      {t.to} {format(end, 'd MMM yyyy', { locale: dfLocale })}
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={getLeaveTypeColor(leave.type)}>
                                  {leaveTypeLabel(leave.type, t)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-foreground">{t.days(days)}</TableCell>
                              <TableCell className="max-w-32 truncate text-muted-foreground">
                                {leave.notes || t.noNotes}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDelete(leave.id)}
                                  disabled={deletingId === leave.id}
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="order-1 lg:order-2">
          <Card className="border-border bg-card">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                <CardTitle className="text-base text-foreground sm:text-lg">{t.holidays(currentYear)}</CardTitle>
              </div>
              <CardDescription className="text-xs sm:text-sm">{t.frenchHolidays}</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
              <div className="max-h-[400px] space-y-2 overflow-y-auto sm:space-y-3 lg:max-h-none">
                {holidays.map((holiday, i) => {
                  const isPast = isBefore(holiday.date, today)
                  return (
                    <div
                      key={i}
                      className={`flex items-center justify-between rounded-xl p-2.5 sm:p-3 ${
                        isPast ? 'bg-muted/30 opacity-50' : 'bg-muted/50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{holiday.name}</p>
                        <p className="truncate text-xs text-muted-foreground sm:text-sm">
                          {format(holiday.date, 'EEE d MMM', { locale: dfLocale })}
                        </p>
                      </div>
                      {!isPast && (
                        <Badge
                          variant="outline"
                          className="ml-2 shrink-0 border-primary/30 text-[10px] text-primary sm:text-xs"
                        >
                          {t.upcoming}
                        </Badge>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
