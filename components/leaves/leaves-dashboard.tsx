'use client'

import { useState, useCallback } from 'react'
import useSWR from 'swr'
import { format, parseISO, getYear, startOfYear, endOfYear, isAfter, isBefore } from 'date-fns'
import { fr } from 'date-fns/locale'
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
  TableRow 
} from '@/components/ui/table'
import { createClient } from '@/lib/supabase/client'
import { 
  Leave, 
  getFrenchHolidays, 
  getLeaveTypeLabel, 
  getLeaveTypeColor,
  countWorkingDays
} from '@/lib/holidays'
import { LeaveForm } from './leave-form'
import { Calendar, Trash2, Plus, Sun, Briefcase, Heart, Clock } from 'lucide-react'

interface LeavesDashboardProps {
  userId: string
}

const fetcher = async (url: string) => {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('leaves')
    .select('*')
    .order('start_date', { ascending: false })

  if (error) throw error
  return data as Leave[]
}

export function LeavesDashboard({ userId }: LeavesDashboardProps) {
  const { data: leaves, error, isLoading, mutate } = useSWR('/api/leaves', fetcher)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const supabase = createClient()
  
  const currentYear = getYear(new Date())
  const holidays = getFrenchHolidays(currentYear)

  const handleAddLeave = useCallback(async (leaveData: {
    start_date: string
    end_date: string
    type: string
    notes: string
  }) => {
    const { error } = await supabase
      .from('leaves')
      .insert({
        user_id: userId,
        ...leaveData
      })

    if (!error) {
      mutate()
      setShowForm(false)
    }
  }, [supabase, userId, mutate])

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id)
    const { error } = await supabase
      .from('leaves')
      .delete()
      .eq('id', id)

    if (!error) {
      mutate()
    }
    setDeletingId(null)
  }, [supabase, mutate])

  // Calculate stats for current year
  const yearStart = startOfYear(new Date())
  const yearEnd = endOfYear(new Date())
  const yearLeaves = leaves?.filter(l => {
    const start = parseISO(l.start_date)
    return isAfter(start, yearStart) || format(start, 'yyyy') === currentYear.toString()
  }) || []

  const totalLeaveDays = yearLeaves.reduce((acc, leave) => {
    const start = parseISO(leave.start_date)
    const end = parseISO(leave.end_date)
    return acc + countWorkingDays(start, end, [])
  }, 0)

  const leavesByType = yearLeaves.reduce((acc, leave) => {
    acc[leave.type] = (acc[leave.type] || 0) + countWorkingDays(
      parseISO(leave.start_date),
      parseISO(leave.end_date),
      []
    )
    return acc
  }, {} as Record<string, number>)

  // Upcoming holidays (next 3)
  const today = new Date()
  const upcomingHolidays = holidays
    .filter(h => isAfter(h.date, today))
    .slice(0, 3)

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Total {currentYear}</p>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{totalLeaveDays}j</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10">
                <Sun className="h-5 w-5 sm:h-6 sm:w-6 text-blue-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Conges</p>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{leavesByType.conge || 0}j</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-green-500/10">
                <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-green-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">RTT</p>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{leavesByType.rtt || 0}j</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/10">
                <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-red-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Maladie</p>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{leavesByType.maladie || 0}j</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        {/* Leaves List */}
        <div className="lg:col-span-2 order-2 lg:order-1">
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-6">
              <div>
                <CardTitle className="text-foreground text-base sm:text-lg">Mes absences</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Conges, RTT, arrets maladie</CardDescription>
              </div>
              <Button onClick={() => setShowForm(true)} className="gap-2 w-full sm:w-auto" size="sm">
                <Plus className="h-4 w-4" />
                Declarer
              </Button>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
              {showForm && (
                <div className="mb-4 sm:mb-6">
                  <LeaveForm 
                    onSubmit={handleAddLeave}
                    onCancel={() => setShowForm(false)}
                  />
                </div>
              )}

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : !leaves || leaves.length === 0 ? (
                <div className="py-8 sm:py-12 text-center">
                  <Calendar className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground/50" />
                  <p className="mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground">Aucune absence declaree</p>
                  <Button 
                    variant="outline" 
                    className="mt-3 sm:mt-4"
                    size="sm"
                    onClick={() => setShowForm(true)}
                  >
                    Declarer une absence
                  </Button>
                </div>
              ) : (
                <>
                  {/* Mobile view - Cards */}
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
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge className={`${getLeaveTypeColor(leave.type)} text-xs`}>
                                  {getLeaveTypeLabel(leave.type)}
                                </Badge>
                                <span className="text-xs text-muted-foreground">{days}j</span>
                              </div>
                              <p className="mt-2 text-sm font-medium text-foreground">
                                {format(start, 'd MMM', { locale: fr })}
                                {leave.start_date !== leave.end_date && (
                                  <span className="text-muted-foreground"> - {format(end, 'd MMM', { locale: fr })}</span>
                                )}
                              </p>
                              {leave.notes && (
                                <p className="mt-1 text-xs text-muted-foreground truncate">
                                  {leave.notes}
                                </p>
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

                  {/* Desktop view - Table */}
                  <div className="hidden sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border">
                          <TableHead className="text-muted-foreground">Periode</TableHead>
                          <TableHead className="text-muted-foreground">Type</TableHead>
                          <TableHead className="text-muted-foreground">Jours</TableHead>
                          <TableHead className="text-muted-foreground">Notes</TableHead>
                          <TableHead className="text-right text-muted-foreground">Actions</TableHead>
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
                                  <span>{format(start, 'd MMM', { locale: fr })}</span>
                                  {leave.start_date !== leave.end_date && (
                                    <span className="text-xs text-muted-foreground">
                                      au {format(end, 'd MMM yyyy', { locale: fr })}
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={getLeaveTypeColor(leave.type)}>
                                  {getLeaveTypeLabel(leave.type)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-foreground">
                                {days} jour{days > 1 ? 's' : ''}
                              </TableCell>
                              <TableCell className="max-w-32 truncate text-muted-foreground">
                                {leave.notes || '-'}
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

        {/* French Holidays */}
        <div className="order-1 lg:order-2">
          <Card className="border-border bg-card">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                <CardTitle className="text-foreground text-base sm:text-lg">Feries {currentYear}</CardTitle>
              </div>
              <CardDescription className="text-xs sm:text-sm">Jours feries francais</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
              <div className="space-y-2 sm:space-y-3 max-h-[400px] lg:max-h-none overflow-y-auto">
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
                        <p className="font-medium text-foreground text-sm truncate">{holiday.name}</p>
                        <p className="text-xs sm:text-sm text-muted-foreground truncate">
                          {format(holiday.date, 'EEE d MMM', { locale: fr })}
                        </p>
                      </div>
                      {!isPast && (
                        <Badge variant="outline" className="border-primary/30 text-primary text-[10px] sm:text-xs shrink-0 ml-2">
                          A venir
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
