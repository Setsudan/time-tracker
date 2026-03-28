'use client'

import { useState, useCallback, useMemo } from 'react'
import useSWR from 'swr'
import { createClient } from '@/lib/supabase/client'
import { WeeklyStats } from './weekly-stats'
import { ShiftsList } from './shifts-list'
import { ShiftForm } from './shift-form'
import { WeekSelector } from './week-selector'
import { TodayTimer } from './today-timer'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import {
  Shift,
  getWeekStart,
  getWeekEnd,
  getShiftsForWeek,
  calculateWeeklyOvertime,
} from '@/lib/timeLogic'
import { Leave, getExpectedWeeklyHours } from '@/lib/holidays'
import { useLocale } from '@/lib/locale-context'

interface Profile {
  id: string
  display_name: string | null
  weekly_contract_hours: number
  hourly_wage: number | null
  default_break_minutes: number | null
  theme: string | null
}

interface DashboardProps {
  initialProfile: Profile | null
  userId: string
}

const shiftsFetcher = async (url: string) => {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .order('start_time', { ascending: false })

  if (error) throw error
  return data as Shift[]
}

const leavesFetcher = async (url: string) => {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('leaves')
    .select('*')
    .order('start_date', { ascending: false })

  if (error) throw error
  return data as Leave[]
}

export function Dashboard({ initialProfile, userId }: DashboardProps) {
  const [currentWeek, setCurrentWeek] = useState(new Date())
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const { t } = useLocale()

  const { data: allShifts, error, mutate, isLoading } = useSWR(
    `/api/shifts?userId=${userId}`,
    shiftsFetcher
  )

  const { data: leaves } = useSWR(
    `/api/leaves?userId=${userId}`,
    leavesFetcher
  )

  const weekShifts = useMemo(() => {
    if (!allShifts) return []
    return getShiftsForWeek(allShifts, currentWeek)
  }, [allShifts, currentWeek])

  const weekStart = getWeekStart(currentWeek)
  const weekEnd = getWeekEnd(currentWeek)

  const expectedHoursData = useMemo(() => {
    return getExpectedWeeklyHours(
      weekStart,
      weekEnd,
      initialProfile?.weekly_contract_hours || 35,
      leaves || []
    )
  }, [weekStart, weekEnd, initialProfile?.weekly_contract_hours, leaves])

  const weeklyCalculation = useMemo(() => {
    return calculateWeeklyOvertime(
      weekShifts,
      expectedHoursData.expectedHours // Use adjusted hours based on holidays/leaves
    )
  }, [weekShifts, expectedHoursData.expectedHours])

  const warningShiftIds = useMemo(() => {
    const ids: string[] = [...weeklyCalculation.flags.shiftsExceedingMax]
    weeklyCalculation.flags.insufficientRestPairs.forEach(pair => {
      ids.push(pair.shift1, pair.shift2)
    })
    return [...new Set(ids)]
  }, [weeklyCalculation])

  const handleAddShift = useCallback(async (data: {
    start_time: string
    end_time: string
    break_minutes: number
    notes: string
  }) => {
    const supabase = createClient()

    if (editingShift) {
      const { error } = await supabase
        .from('shifts')
        .update({
          start_time: data.start_time,
          end_time: data.end_time,
          break_minutes: data.break_minutes,
          notes: data.notes || null,
        })
        .eq('id', editingShift.id)

      if (error) throw error
      setEditingShift(null)
    } else {
      const { error } = await supabase.from('shifts').insert({
        user_id: userId,
        start_time: data.start_time,
        end_time: data.end_time,
        break_minutes: data.break_minutes,
        notes: data.notes || null,
      })

      if (error) throw error
    }

    mutate()
  }, [editingShift, userId, mutate])

  const handleDeleteShift = useCallback(async (id: string) => {
    const supabase = createClient()
    const { error } = await supabase.from('shifts').delete().eq('id', id)
    if (error) throw error
    mutate()
  }, [mutate])

  const handleEditShift = useCallback((shift: Shift) => {
    setEditingShift(shift)
  }, [])

  const handleCancelEdit = useCallback(() => {
    setEditingShift(null)
  }, [])

  const handleTimerChange = useCallback(() => {
    mutate()
  }, [mutate])

  if (error) {
    return (
      <Card className="border-destructive bg-destructive/10">
        <CardContent className="py-6 text-center text-destructive">
          {t.dashboardError}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t.dashboardTitle}</h1>
          <p className="text-muted-foreground">
            {t.dashboardWelcome} {initialProfile?.display_name || t.user}
          </p>
        </div>
        <WeekSelector currentWeek={currentWeek} onWeekChange={setCurrentWeek} />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="border-border bg-card">
              <CardContent className="p-6">
                <Skeleton className="mb-4 h-4 w-24" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="mt-4 h-2 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <WeeklyStats
          calculation={weeklyCalculation}
          hourlyWage={initialProfile?.hourly_wage || undefined}
          expectedHoursData={expectedHoursData}
          fullContractHours={initialProfile?.weekly_contract_hours || 35}
        />
      )}

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        {/* On mobile, show timer first, then form, then shifts list */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6 order-2 lg:order-1">
          <div className="lg:hidden">
            <TodayTimer userId={userId} onTimerChange={handleTimerChange} />
          </div>
          <div className="hidden lg:block">
            <TodayTimer userId={userId} onTimerChange={handleTimerChange} />
          </div>
          {isLoading ? (
            <Card className="border-border bg-card">
              <CardContent className="p-4 sm:p-6">
                <Skeleton className="mb-4 h-6 w-48" />
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="mb-2 h-12 w-full" />
                ))}
              </CardContent>
            </Card>
          ) : (
            <ShiftsList
              shifts={weekShifts}
              onDelete={handleDeleteShift}
              onEdit={handleEditShift}
              warningShiftIds={warningShiftIds}
            />
          )}
        </div>
        <div className="order-1 lg:order-2">
          <ShiftForm
            onSubmit={handleAddShift}
            editingShift={editingShift}
            onCancelEdit={handleCancelEdit}
            defaultBreakMinutes={initialProfile?.default_break_minutes || 60}
          />
        </div>
      </div>
    </div>
  )
}
