'use client'

import { useState, useEffect, useRef } from 'react'
import { format, parseISO } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { Plus, Save, X } from 'lucide-react'
import { Shift } from '@/lib/timeLogic'

interface ShiftFormProps {
  onSubmit: (data: {
    start_time: string
    end_time: string
    break_minutes: number
    notes: string
  }) => Promise<void>
  editingShift?: Shift | null
  onCancelEdit?: () => void
  defaultBreakMinutes?: number
}

export function ShiftForm({ onSubmit, editingShift, onCancelEdit, defaultBreakMinutes = 60 }: ShiftFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [breakMinutes, setBreakMinutes] = useState('60')
  const [notes, setNotes] = useState('')
  
  // Use ref to avoid re-triggering useEffect when defaultBreakMinutes changes
  const defaultBreakRef = useRef(defaultBreakMinutes)
  defaultBreakRef.current = defaultBreakMinutes

  // Track the editing shift ID for stable comparison
  const editingShiftIdRef = useRef<string | null>(null)

  useEffect(() => {
    const currentId = editingShift?.id ?? null
    
    // Only run if the shift ID actually changed
    if (currentId === editingShiftIdRef.current) return
    editingShiftIdRef.current = currentId

    if (editingShift) {
      const start = parseISO(editingShift.start_time)
      setDate(format(start, 'yyyy-MM-dd'))
      setStartTime(format(start, 'HH:mm'))
      // Handle running shifts (null end_time)
      if (editingShift.end_time) {
        const end = parseISO(editingShift.end_time)
        setEndTime(format(end, 'HH:mm'))
      } else {
        setEndTime('17:00')
      }
      setBreakMinutes(editingShift.break_minutes.toString())
      setNotes(editingShift.notes || '')
    } else {
      // Default to today
      setDate(format(new Date(), 'yyyy-MM-dd'))
      setStartTime('09:00')
      setEndTime('17:00')
      setBreakMinutes(defaultBreakRef.current.toString())
      setNotes('')
    }
  }, [editingShift])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const startDateTime = new Date(`${date}T${startTime}:00`)
      const endDateTime = new Date(`${date}T${endTime}:00`)

      // Handle overnight shifts
      if (endDateTime <= startDateTime) {
        endDateTime.setDate(endDateTime.getDate() + 1)
      }

      await onSubmit({
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        break_minutes: parseInt(breakMinutes) || 0,
        notes,
      })

      // Reset form if not editing
      if (!editingShift) {
        setStartTime('09:00')
        setEndTime('17:00')
        setBreakMinutes(defaultBreakRef.current.toString())
        setNotes('')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-foreground">
          <span>{editingShift ? 'Modifier le shift' : 'Ajouter un shift'}</span>
          {editingShift && onCancelEdit && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onCancelEdit}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="date">Date</FieldLabel>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="bg-input text-foreground"
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="startTime">Debut</FieldLabel>
                <Input
                  id="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className="bg-input text-foreground"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="endTime">Fin</FieldLabel>
                <Input
                  id="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  className="bg-input text-foreground"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="breakMinutes">Pause (minutes)</FieldLabel>
              <Input
                id="breakMinutes"
                type="number"
                min="0"
                max="480"
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(e.target.value)}
                placeholder="60"
                className="bg-input text-foreground"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="notes">Notes (optionnel)</FieldLabel>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ajouter des notes..."
                rows={2}
                className="resize-none bg-input text-foreground"
              />
            </Field>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                'Enregistrement...'
              ) : editingShift ? (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Sauvegarder
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Ajouter
                </>
              )}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
