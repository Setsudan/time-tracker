"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Play, Square, CalendarOff, Clock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { isFrenchHoliday } from "@/lib/holidays"
import { parseISO, differenceInMinutes } from "date-fns"
import { format } from "date-fns"
import { useLocale } from "@/lib/locale-context"
import { getDateFnsLocale } from "@/lib/date-fns-locale"

const MIN_SHIFT_MINUTES = 35

interface TodayTimerProps {
  userId: string
  onTimerChange: () => void
}

interface RunningShift {
  id: string
  start_time: string
}

interface Leave {
  id: string
  start_date: string
  end_date: string
  type: string
}

export function TodayTimer({ userId, onTimerChange }: TodayTimerProps) {
  const [runningShift, setRunningShift] = useState<RunningShift | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [todayLeave, setTodayLeave] = useState<Leave | null>(null)
  const [todayHoliday, setTodayHoliday] = useState<string | null>(null)
  const [stopError, setStopError] = useState<string | null>(null)
  const supabase = createClient()
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)

  const today = new Date()

  const fetchRunningShift = useCallback(async () => {
    const { data, error } = await supabase
      .from("shifts")
      .select("id, start_time")
      .eq("user_id", userId)
      .is("end_time", null)
      .order("start_time", { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== "PGRST116") {
      console.error("Error fetching running shift:", error)
    }

    setRunningShift(data || null)
    setIsLoading(false)
  }, [supabase, userId])

  const fetchTodayLeave = useCallback(async () => {
    const todayStr = format(today, "yyyy-MM-dd")
    const { data } = await supabase
      .from("leaves")
      .select("id, start_date, end_date, type")
      .eq("user_id", userId)
      .lte("start_date", todayStr)
      .gte("end_date", todayStr)
      .limit(1)
      .single()

    setTodayLeave(data || null)
  }, [supabase, userId])

  useEffect(() => {
    // Check if today is a French holiday
    const holiday = isFrenchHoliday(today)
    setTodayHoliday(holiday)

    fetchRunningShift()
    fetchTodayLeave()
  }, [fetchRunningShift, fetchTodayLeave])

  // Real-time elapsed counter
  useEffect(() => {
    if (!runningShift) {
      setElapsed(0)
      return
    }

    const startTime = new Date(runningShift.start_time).getTime()

    const updateElapsed = () => {
      const now = Date.now()
      setElapsed(Math.floor((now - startTime) / 1000))
    }

    updateElapsed()
    const interval = setInterval(updateElapsed, 1000)

    return () => clearInterval(interval)
  }, [runningShift])

  const handleStart = async () => {
    setIsActionLoading(true)
    const now = new Date().toISOString()

    const { error } = await supabase.from("shifts").insert({
      user_id: userId,
      start_time: now,
      break_minutes: 0,
    })

    if (error) {
      console.error("Error starting shift:", error)
    } else {
      await fetchRunningShift()
      onTimerChange()
    }
    setIsActionLoading(false)
  }

  const handleStop = async () => {
    if (!runningShift) return

    // Enforce minimum 35-minute shift duration
    const startTime = parseISO(runningShift.start_time)
    const now = new Date()
    const minutesElapsed = differenceInMinutes(now, startTime)

    if (minutesElapsed < MIN_SHIFT_MINUTES) {
      const remaining = MIN_SHIFT_MINUTES - minutesElapsed
      setStopError(t.timerMinError(MIN_SHIFT_MINUTES, remaining))
      setTimeout(() => setStopError(null), 4000)
      return
    }

    setIsActionLoading(true)
    setStopError(null)

    const { error } = await supabase
      .from("shifts")
      .update({ end_time: now.toISOString() })
      .eq("id", runningShift.id)

    if (error) {
      console.error("Error stopping shift:", error)
    } else {
      setRunningShift(null)
      onTimerChange()
    }
    setIsActionLoading(false)
  }

  const formatElapsed = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const formatStartTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString(locale === "en" ? "en-US" : "fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getLeaveTypeLabel = (type: string) => {
    const map: Record<string, string> = {
      conge: t.leaveConge,
      maladie: t.leaveMaladie,
      rtt: t.leaveRtt,
      alternance: t.leaveAlternance,
      sans_solde: t.leaveSansSolde,
      autre: t.leaveAutre,
    }
    return map[type] || type
  }

  const isNonWorkingDay = todayLeave !== null || todayHoliday !== null

  // Compute whether stop button should be disabled due to min duration
  const elapsedMinutes = Math.floor(elapsed / 60)
  const canStop = elapsedMinutes >= MIN_SHIFT_MINUTES

  if (isLoading) {
    return (
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
          <CardTitle className="text-base sm:text-lg font-medium">{t.today}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="flex items-center justify-center py-6 sm:py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        </CardContent>
      </Card>
    )
  }

  // Non-working day: show blocked state (unless a shift is already running)
  if (isNonWorkingDay && !runningShift) {
    return (
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
          <CardTitle className="text-base sm:text-lg font-medium">{t.today}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="flex flex-col items-center justify-center gap-3 py-4 sm:py-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <CalendarOff className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                {todayHoliday ?? getLeaveTypeLabel(todayLeave!.type)}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{t.timerNonWorking}</p>
            </div>
            <Badge variant="secondary" className="bg-muted text-muted-foreground">
              {format(today, "EEEE d MMMM", { locale: dfLocale })}
            </Badge>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="text-base sm:text-lg font-medium">{t.today}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        {runningShift ? (
          <div className="space-y-3 sm:space-y-4">
            <div className="text-center">
              <p className="text-xs sm:text-sm text-muted-foreground mb-1">
                {t.timerStartedAt} {formatStartTime(runningShift.start_time)}
              </p>
              <p className="text-3xl sm:text-4xl font-mono font-bold text-primary tabular-nums">
                {formatElapsed(elapsed)}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {canStop ? t.timerRunning : (
                  <span className="flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />
                    {MIN_SHIFT_MINUTES - elapsedMinutes} {t.timerMinBefore}
                  </span>
                )}
              </p>
            </div>
            {stopError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-center text-xs text-destructive">
                {stopError}
              </p>
            )}
            <Button
              onClick={handleStop}
              disabled={isActionLoading || !canStop}
              variant="destructive"
              className="w-full"
              size="default"
            >
              <Square className="mr-2 h-4 w-4 fill-current" />
              {isActionLoading ? t.timerStopping : t.timerStop}
            </Button>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            <div className="text-center py-2 sm:py-4">
              <p className="text-3xl sm:text-4xl font-mono font-bold text-muted-foreground tabular-nums">
                00:00:00
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">{t.timerReady}</p>
            </div>
            <Button
              onClick={handleStart}
              disabled={isActionLoading}
              className="w-full"
              size="default"
            >
              <Play className="mr-2 h-4 w-4 fill-current" />
              {isActionLoading ? t.timerStarting : t.timerStart}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
