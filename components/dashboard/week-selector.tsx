'use client'

import { format } from 'date-fns'
import { useLocale } from '@/lib/locale-context'
import { getDateFnsLocale } from '@/lib/date-fns-locale'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { getWeekStart, getWeekEnd } from '@/lib/timeLogic'

interface WeekSelectorProps {
  currentWeek: Date
  onWeekChange: (date: Date) => void
}

export function WeekSelector({ currentWeek, onWeekChange }: WeekSelectorProps) {
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)
  const weekStart = getWeekStart(currentWeek)
  const weekEnd = getWeekEnd(currentWeek)

  const goToPreviousWeek = () => {
    const newDate = new Date(currentWeek)
    newDate.setDate(newDate.getDate() - 7)
    onWeekChange(newDate)
  }

  const goToNextWeek = () => {
    const newDate = new Date(currentWeek)
    newDate.setDate(newDate.getDate() + 7)
    onWeekChange(newDate)
  }

  const goToCurrentWeek = () => {
    onWeekChange(new Date())
  }

  const isCurrentWeek = () => {
    const now = new Date()
    const currentWeekStart = getWeekStart(now)
    return weekStart.getTime() === currentWeekStart.getTime()
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          onClick={goToPreviousWeek}
          className="h-9 w-9 border-border bg-card text-foreground hover:bg-accent"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={goToNextWeek}
          className="h-9 w-9 border-border bg-card text-foreground hover:bg-accent"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium text-foreground">
          {format(weekStart, 'd MMM', { locale: dfLocale })} - {format(weekEnd, 'd MMM yyyy', { locale: dfLocale })}
        </span>
      </div>

      {!isCurrentWeek() && (
        <Button
          variant="ghost"
          size="sm"
          onClick={goToCurrentWeek}
          className="text-primary hover:text-primary/80"
        >
          {t.today}
        </Button>
      )}
    </div>
  )
}
