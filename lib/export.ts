import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Shift, calculateShiftDuration, formatHoursMinutes } from './timeLogic'

interface ExportStats {
  totalHours: number
  totalOvertime25: number
  totalOvertime50: number
  totalOvertimeHours: number
  violations: number
  estimatedEarnings: number
  estimatedOvertimeEarnings: number
}

interface DateRange {
  start: Date
  end: Date
}

export async function generateCSV(
  shifts: Shift[],
  stats: ExportStats,
  dateRange: DateRange,
  weeklyContractHours: number
) {
  const headers = [
    'Date',
    'Jour',
    'Debut',
    'Fin',
    'Pause (min)',
    'Heures travaillees',
    'Notes',
  ]

  const rows = shifts.map((shift) => {
    const startDate = parseISO(shift.start_time)
    const endDate = shift.end_time ? parseISO(shift.end_time) : null
    const calc = calculateShiftDuration(shift)

    return [
      format(startDate, 'dd/MM/yyyy'),
      format(startDate, 'EEEE', { locale: fr }),
      format(startDate, 'HH:mm'),
      endDate ? format(endDate, 'HH:mm') : '-',
      shift.break_minutes.toString(),
      formatHoursMinutes(calc.workedHours),
      shift.notes || '',
    ]
  })

  // Add summary
  rows.push([])
  rows.push(['RECAPITULATIF'])
  rows.push(['Periode', `${format(dateRange.start, 'dd/MM/yyyy')} - ${format(dateRange.end, 'dd/MM/yyyy')}`])
  rows.push(['Heures contractuelles/semaine', `${weeklyContractHours}h`])
  rows.push(['Total heures travaillees', formatHoursMinutes(stats.totalHours)])
  rows.push(['Heures supplementaires +25%', formatHoursMinutes(stats.totalOvertime25)])
  rows.push(['Heures supplementaires +50%', formatHoursMinutes(stats.totalOvertime50)])
  rows.push(['Total heures supplementaires', formatHoursMinutes(stats.totalOvertimeHours)])

  const csvContent = [
    headers.join(';'),
    ...rows.map((row) => row.join(';')),
  ].join('\n')

  // Add BOM for Excel UTF-8 compatibility
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = `cagnotte-${format(dateRange.start, 'yyyy-MM')}-${format(dateRange.end, 'yyyy-MM')}.csv`
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  
  // Clean up after a short delay to ensure download starts
  setTimeout(() => {
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, 100)
}

export async function generatePDF(
  shifts: Shift[],
  stats: ExportStats,
  dateRange: DateRange,
  weeklyContractHours: number,
  hourlyWage: number | null
) {
  // Create a printable HTML document
  const startDateStr = format(dateRange.start, 'd MMMM yyyy', { locale: fr })
  const endDateStr = format(dateRange.end, 'd MMMM yyyy', { locale: fr })

  const shiftRows = shifts
    .map((shift) => {
      const startDate = parseISO(shift.start_time)
      const endDate = shift.end_time ? parseISO(shift.end_time) : null
      const calc = calculateShiftDuration(shift)

      return `
        <tr>
          <td>${format(startDate, 'dd/MM/yyyy')}</td>
          <td>${format(startDate, 'EEEE', { locale: fr })}</td>
          <td>${format(startDate, 'HH:mm')}</td>
          <td>${endDate ? format(endDate, 'HH:mm') : '-'}</td>
          <td>${shift.break_minutes} min</td>
          <td><strong>${formatHoursMinutes(calc.workedHours)}</strong></td>
        </tr>
      `
    })
    .join('')

  const html = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Cagnotte - Recapitulatif</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #1a1a1a; }
        h1 { font-size: 24px; margin-bottom: 8px; }
        .subtitle { color: #666; margin-bottom: 32px; }
        .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 32px; }
        .stat { background: #f5f5f5; padding: 16px; border-radius: 8px; }
        .stat-label { font-size: 12px; color: #666; text-transform: uppercase; margin-bottom: 4px; }
        .stat-value { font-size: 24px; font-weight: bold; }
        .stat-value.highlight { color: #3b82f6; }
        table { width: 100%; border-collapse: collapse; margin-top: 24px; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e5e5; }
        th { background: #f5f5f5; font-weight: 600; font-size: 12px; text-transform: uppercase; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #666; }
        @media print { body { padding: 20px; } }
      </style>
    </head>
    <body>
      <h1>Recapitulatif des heures</h1>
      <p class="subtitle">${startDateStr} - ${endDateStr}</p>
      
      <div class="summary">
        <div class="stat">
          <div class="stat-label">Heures totales</div>
          <div class="stat-value">${formatHoursMinutes(stats.totalHours)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">Heures supplementaires</div>
          <div class="stat-value highlight">${formatHoursMinutes(stats.totalOvertimeHours)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">HS +25% (35h-43h)</div>
          <div class="stat-value">${formatHoursMinutes(stats.totalOvertime25)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">HS +50% (>43h)</div>
          <div class="stat-value">${formatHoursMinutes(stats.totalOvertime50)}</div>
        </div>
        ${hourlyWage ? `
        <div class="stat">
          <div class="stat-label">Gains estimes</div>
          <div class="stat-value">${stats.estimatedEarnings.toFixed(2)} EUR</div>
        </div>
        <div class="stat">
          <div class="stat-label">dont HS</div>
          <div class="stat-value">${stats.estimatedOvertimeEarnings.toFixed(2)} EUR</div>
        </div>
        ` : ''}
      </div>

      <h2>Detail des pointages</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Jour</th>
            <th>Debut</th>
            <th>Fin</th>
            <th>Pause</th>
            <th>Duree</th>
          </tr>
        </thead>
        <tbody>
          ${shiftRows}
        </tbody>
      </table>

      <div class="footer">
        <p>Genere par Cagnotte le ${format(new Date(), 'd MMMM yyyy a HH:mm', { locale: fr })}</p>
        <p>Contrat: ${weeklyContractHours}h/semaine | Duree legale: 35h/semaine</p>
      </div>
    </body>
    </html>
  `

  const printWindow = window.open('', '_blank')
  if (printWindow) {
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
    }, 250)
  }
}
