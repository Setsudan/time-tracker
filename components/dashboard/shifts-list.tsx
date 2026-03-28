'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useLocale } from '@/lib/locale-context'
import { getDateFnsLocale } from '@/lib/date-fns-locale'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Trash2, Edit2 } from 'lucide-react'
import { Shift, calculateShiftDuration, formatHoursMinutes, isRunningShift } from '@/lib/timeLogic'

interface ShiftsListProps {
  shifts: Shift[]
  onDelete: (id: string) => void
  onEdit: (shift: Shift) => void
  warningShiftIds?: string[]
}

export function ShiftsList({ shifts, onDelete, onEdit, warningShiftIds = [] }: ShiftsListProps) {
  const { t, locale } = useLocale()
  const dfLocale = getDateFnsLocale(locale)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      await onDelete(id)
    } finally {
      setDeletingId(null)
    }
  }

  const sortedShifts = [...shifts].sort(
    (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
  )

  return (
    <Card className="border-border bg-card">
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="text-foreground text-base sm:text-lg">{t.shiftsWeek}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        {shifts.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            {t.noShifts}
          </div>
        ) : (
          <>
            {/* Mobile view - Cards */}
            <div className="space-y-3 sm:hidden">
              {sortedShifts.map((shift) => {
                const calc = calculateShiftDuration(shift)
                const hasWarning = warningShiftIds.includes(shift.id)
                const startDate = parseISO(shift.start_time)
                const running = isRunningShift(shift)
                const endDate = shift.end_time ? parseISO(shift.end_time) : null

                return (
                  <div
                    key={shift.id}
                    className={`rounded-2xl border p-4 ${hasWarning ? 'border-warning/50 bg-warning/5' : 'border-border'} ${running ? 'border-primary/50 bg-primary/5' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground text-sm">
                            {format(startDate, 'EEE d MMM', { locale: dfLocale })}
                          </span>
                          {running && (
                            <Badge className="bg-primary text-primary-foreground text-[10px]">
                              {t.timerRunning}
                            </Badge>
                          )}
                          {calc.exceedsMaxHours && (
                            <Badge variant="outline" className="border-warning text-warning text-[10px]">
                              {'>'}10h
                            </Badge>
                          )}
                        </div>
                        <div className="mt-2 flex items-center gap-3 text-sm">
                          <span className="text-muted-foreground">
                            {format(startDate, 'HH:mm')} - {endDate ? format(endDate, 'HH:mm') : <span className="text-primary animate-pulse">--:--</span>}
                          </span>
                          <span className={`font-semibold ${running ? 'text-primary' : 'text-foreground'}`}>
                            {formatHoursMinutes(calc.workedHours)}
                          </span>
                        </div>
                        {shift.break_minutes > 0 && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {t.shiftBreakWithMinutes(shift.break_minutes)}
                          </p>
                        )}
                        {shift.notes && (
                          <p className="mt-1 text-xs text-muted-foreground truncate">
                            {shift.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        {!running && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onEdit(shift)}
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(shift.id)}
                          disabled={deletingId === shift.id}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop view - Table */}
            <div className="hidden sm:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-muted-foreground">{t.date}</TableHead>
                    <TableHead className="text-muted-foreground">{t.start}</TableHead>
                    <TableHead className="text-muted-foreground">{t.end}</TableHead>
                    <TableHead className="text-muted-foreground">{t.exportPdfColBreak}</TableHead>
                    <TableHead className="text-muted-foreground">{t.shiftDurationCol}</TableHead>
                    <TableHead className="text-muted-foreground">{t.notes}</TableHead>
                    <TableHead className="text-right text-muted-foreground">{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedShifts.map((shift) => {
                    const calc = calculateShiftDuration(shift)
                    const hasWarning = warningShiftIds.includes(shift.id)
                    const startDate = parseISO(shift.start_time)
                    const running = isRunningShift(shift)
                    const endDate = shift.end_time ? parseISO(shift.end_time) : null

                    return (
                      <TableRow
                        key={shift.id}
                        className={`border-border ${hasWarning ? 'bg-warning/5' : ''} ${running ? 'bg-primary/5' : ''}`}
                      >
                        <TableCell className="font-medium text-foreground">
                          <div className="flex items-center gap-2">
                            {format(startDate, 'EEEE d MMM', { locale: dfLocale })}
                            {running && (
                              <Badge className="bg-primary text-primary-foreground text-xs">
                                {t.timerRunning}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-foreground">
                          {format(startDate, 'HH:mm')}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {endDate ? format(endDate, 'HH:mm') : (
                            <span className="text-primary animate-pulse">--:--</span>
                          )}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {shift.break_minutes > 0 ? `${shift.break_minutes}min` : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className={`${running ? 'text-primary' : 'text-foreground'}`}>
                              {formatHoursMinutes(calc.workedHours)}
                            </span>
                            {calc.exceedsMaxHours && (
                              <Badge variant="outline" className="border-warning text-warning text-xs">
                                {'>'}10h
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-32 truncate text-muted-foreground">
                          {shift.notes || t.noNotes}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {!running && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onEdit(shift)}
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(shift.id)}
                              disabled={deletingId === shift.id}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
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
  )
}
