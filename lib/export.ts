import { format, parseISO } from 'date-fns'
import { Shift, calculateShiftDuration, formatHoursMinutes } from './timeLogic'
import { translations, type Locale } from './i18n'
import { getDateFnsLocale } from './date-fns-locale'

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
  weeklyContractHours: number,
  locale: Locale
) {
  const t = translations[locale]
  const dfLocale = getDateFnsLocale(locale)

  const headers = [
    t.exportCsvColDate,
    t.exportCsvColDay,
    t.exportCsvColStart,
    t.exportCsvColEnd,
    t.exportCsvColBreakMin,
    t.exportCsvColWorked,
    t.exportCsvColNotes,
  ]

  const rows = shifts.map((shift) => {
    const startDate = parseISO(shift.start_time)
    const endDate = shift.end_time ? parseISO(shift.end_time) : null
    const calc = calculateShiftDuration(shift)

    return [
      format(startDate, 'dd/MM/yyyy'),
      format(startDate, 'EEEE', { locale: dfLocale }),
      format(startDate, 'HH:mm'),
      endDate ? format(endDate, 'HH:mm') : '-',
      shift.break_minutes.toString(),
      formatHoursMinutes(calc.workedHours),
      shift.notes || '',
    ]
  })

  rows.push([])
  rows.push([t.exportCsvSummary])
  rows.push([t.exportCsvPeriod, `${format(dateRange.start, 'dd/MM/yyyy')} - ${format(dateRange.end, 'dd/MM/yyyy')}`])
  rows.push([t.exportCsvContractWeek, `${weeklyContractHours}h`])
  rows.push([t.exportCsvTotalWorked, formatHoursMinutes(stats.totalHours)])
  rows.push([t.exportCsvOT25, formatHoursMinutes(stats.totalOvertime25)])
  rows.push([t.exportCsvOT50, formatHoursMinutes(stats.totalOvertime50)])
  rows.push([t.exportCsvTotalOT, formatHoursMinutes(stats.totalOvertimeHours)])

  const csvContent = [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n')

  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = `cagnotte-${format(dateRange.start, 'yyyy-MM')}-${format(dateRange.end, 'yyyy-MM')}.csv`
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()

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
  hourlyWage: number | null,
  locale: Locale
) {
  const t = translations[locale]
  const dfLocale = getDateFnsLocale(locale)

  const startDateStr = format(dateRange.start, 'd MMMM yyyy', { locale: dfLocale })
  const endDateStr = format(dateRange.end, 'd MMMM yyyy', { locale: dfLocale })

  const shiftRows = shifts
    .map((shift) => {
      const startDate = parseISO(shift.start_time)
      const endDate = shift.end_time ? parseISO(shift.end_time) : null
      const calc = calculateShiftDuration(shift)

      return `
        <tr>
          <td>${format(startDate, 'dd/MM/yyyy')}</td>
          <td>${format(startDate, 'EEEE', { locale: dfLocale })}</td>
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
    <html lang="${locale}">
    <head>
      <meta charset="UTF-8">
      <title>${t.exportPdfDocTitle}</title>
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
      <h1>${t.exportTitle}</h1>
      <p class="subtitle">${startDateStr} - ${endDateStr}</p>

      <div class="summary">
        <div class="stat">
          <div class="stat-label">${t.totalHours}</div>
          <div class="stat-value">${formatHoursMinutes(stats.totalHours)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">${t.totalOvertime}</div>
          <div class="stat-value highlight">${formatHoursMinutes(stats.totalOvertimeHours)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">${t.exportPdfStatOT25Short}</div>
          <div class="stat-value">${formatHoursMinutes(stats.totalOvertime25)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">${t.exportPdfStatOT50Short}</div>
          <div class="stat-value">${formatHoursMinutes(stats.totalOvertime50)}</div>
        </div>
        ${
          hourlyWage
            ? `
        <div class="stat">
          <div class="stat-label">${t.exportPdfEstimated}</div>
          <div class="stat-value">${stats.estimatedEarnings.toFixed(2)} EUR</div>
        </div>
        <div class="stat">
          <div class="stat-label">${t.exportPdfOfWhichOT}</div>
          <div class="stat-value">${stats.estimatedOvertimeEarnings.toFixed(2)} EUR</div>
        </div>
        `
            : ''
        }
      </div>

      <h2>${t.exportPdfDetailHeading}</h2>
      <table>
        <thead>
          <tr>
            <th>${t.exportCsvColDate}</th>
            <th>${t.exportCsvColDay}</th>
            <th>${t.exportCsvColStart}</th>
            <th>${t.exportCsvColEnd}</th>
            <th>${t.exportPdfColBreak}</th>
            <th>${t.exportPdfColDuration}</th>
          </tr>
        </thead>
        <tbody>
          ${shiftRows}
        </tbody>
      </table>

      <div class="footer">
        <p>${t.exportGenerated(format(new Date(), 'd MMMM yyyy HH:mm', { locale: dfLocale }))}</p>
        <p>${t.exportContract(weeklyContractHours)}</p>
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
