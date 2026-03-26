"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, Square } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface TodayTimerProps {
  userId: string
  onTimerChange: () => void
}

interface RunningShift {
  id: string
  start_time: string
}

export function TodayTimer({ userId, onTimerChange }: TodayTimerProps) {
  const [runningShift, setRunningShift] = useState<RunningShift | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const supabase = createClient()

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

  useEffect(() => {
    fetchRunningShift()
  }, [fetchRunningShift])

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

    setIsActionLoading(true)
    const now = new Date().toISOString()

    const { error } = await supabase
      .from("shifts")
      .update({ end_time: now })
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
    return new Date(isoString).toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (isLoading) {
    return (
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
          <CardTitle className="text-base sm:text-lg font-medium">
            {"Aujourd'hui"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="flex items-center justify-center py-6 sm:py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
        <CardTitle className="text-base sm:text-lg font-medium">
          {"Aujourd'hui"}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        {runningShift ? (
          <div className="space-y-3 sm:space-y-4">
            <div className="text-center">
              <p className="text-xs sm:text-sm text-muted-foreground mb-1">
                {"Debut a"} {formatStartTime(runningShift.start_time)}
              </p>
              <p className="text-3xl sm:text-4xl font-mono font-bold text-primary tabular-nums">
                {formatElapsed(elapsed)}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                En cours...
              </p>
            </div>
            <Button
              onClick={handleStop}
              disabled={isActionLoading}
              variant="destructive"
              className="w-full"
              size="default"
            >
              <Square className="mr-2 h-4 w-4 fill-current" />
              {isActionLoading ? "Arret..." : "Arreter"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            <div className="text-center py-2 sm:py-4">
              <p className="text-3xl sm:text-4xl font-mono font-bold text-muted-foreground tabular-nums">
                00:00:00
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Pret a demarrer
              </p>
            </div>
            <Button
              onClick={handleStart}
              disabled={isActionLoading}
              className="w-full"
              size="default"
            >
              <Play className="mr-2 h-4 w-4 fill-current" />
              {isActionLoading ? "Demarrage..." : "Demarrer"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
