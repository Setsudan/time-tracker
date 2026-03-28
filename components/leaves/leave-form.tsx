'use client'

import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Check, X } from 'lucide-react'
import { useLocale } from '@/lib/locale-context'

interface LeaveFormProps {
  onSubmit: (data: {
    start_date: string
    end_date: string
    type: string
    notes: string
  }) => Promise<void>
  onCancel: () => void
}

export function LeaveForm({ onSubmit, onCancel }: LeaveFormProps) {
  const { t } = useLocale()
  const leaveTypes = useMemo(
    () => [
      { id: 'conge', label: t.leaveCongeOption, description: t.leaveFormCongeDesc },
      { id: 'maladie', label: t.leaveMaladieOption, description: t.leaveFormMaladieDesc },
      { id: 'rtt', label: t.leaveRttOption, description: t.leaveFormRttDesc },
      { id: 'alternance', label: t.leaveAlternanceOption, description: t.leaveFormAlternanceDesc },
      { id: 'sans_solde', label: t.leaveSansSoldeOption, description: t.leaveFormSansSoldeDesc },
      { id: 'autre', label: t.leaveAutreOption, description: t.leaveFormAutreDesc },
    ],
    [t]
  )

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [type, setType] = useState('conge')
  const [notes, setNotes] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!startDate || !endDate) return

    setIsSubmitting(true)

    try {
      await onSubmit({
        start_date: startDate,
        end_date: endDate,
        type,
        notes,
      })

      setStartDate(format(new Date(), 'yyyy-MM-dd'))
      setEndDate(format(new Date(), 'yyyy-MM-dd'))
      setType('conge')
      setNotes('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleStartDateChange = (value: string) => {
    setStartDate(value)
    if (value > endDate) {
      setEndDate(value)
    }
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="p-4">
        <form onSubmit={handleSubmit}>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>{t.leaveStart}</FieldLabel>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel>{t.leaveEnd}</FieldLabel>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                  required
                />
              </Field>
            </div>

            <Field>
              <FieldLabel>{t.leaveFormTypeLabel}</FieldLabel>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((lt) => (
                    <SelectItem key={lt.id} value={lt.id}>
                      <div className="flex flex-col">
                        <span>{lt.label}</span>
                        <span className="text-xs text-muted-foreground">{lt.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>{t.leaveNotes}</FieldLabel>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.leaveNotesPlaceholder}
                rows={2}
              />
            </Field>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
                <X className="mr-2 h-4 w-4" />
                {t.cancel}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Check className="mr-2 h-4 w-4" />
                {isSubmitting ? t.saving : t.save}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
