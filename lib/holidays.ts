import { 
  format, 
  parseISO, 
  isWithinInterval, 
  eachDayOfInterval,
  isWeekend,
  getYear,
  addDays
} from 'date-fns'

export interface Leave {
  id: string
  user_id: string
  start_date: string
  end_date: string
  type: 'conge' | 'maladie' | 'rtt' | 'autre' | 'alternance' | 'sans_solde'
  notes: string | null
  created_at: string
}

export interface NonWorkingDay {
  date: Date
  reason: string
  type: 'holiday' | 'leave' | 'weekend'
}

/**
 * Calculate Easter Sunday for a given year using the Anonymous Gregorian algorithm
 */
function getEasterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  
  return new Date(year, month - 1, day)
}

/**
 * Get all French public holidays for a given year
 */
export function getFrenchHolidays(year: number): { date: Date; name: string }[] {
  const easter = getEasterSunday(year)
  
  const holidays = [
    // Fixed holidays
    { date: new Date(year, 0, 1), name: 'Jour de l\'An' },
    { date: new Date(year, 4, 1), name: 'Fete du Travail' },
    { date: new Date(year, 4, 8), name: 'Victoire 1945' },
    { date: new Date(year, 6, 14), name: 'Fete Nationale' },
    { date: new Date(year, 7, 15), name: 'Assomption' },
    { date: new Date(year, 10, 1), name: 'Toussaint' },
    { date: new Date(year, 10, 11), name: 'Armistice 1918' },
    { date: new Date(year, 11, 25), name: 'Noel' },
    
    // Easter-based holidays
    { date: addDays(easter, 1), name: 'Lundi de Paques' },
    { date: addDays(easter, 39), name: 'Ascension' },
    { date: addDays(easter, 50), name: 'Lundi de Pentecote' },
  ]
  
  return holidays.sort((a, b) => a.date.getTime() - b.date.getTime())
}

/**
 * Check if a date is a French public holiday — returns holiday name or null
 */
export function isFrenchHoliday(date: Date): string | null {
  const year = getYear(date)
  const holidays = getFrenchHolidays(year)
  const dateStr = format(date, 'yyyy-MM-dd')
  const holiday = holidays.find(h => format(h.date, 'yyyy-MM-dd') === dateStr)
  return holiday?.name ?? null
}

/**
 * Check if a date falls within any leave period
 */
export function isOnLeave(date: Date, leaves: Leave[]): { isOnLeave: boolean; leave?: Leave } {
  const dateStr = format(date, 'yyyy-MM-dd')
  
  for (const leave of leaves) {
    const start = parseISO(leave.start_date)
    const end = parseISO(leave.end_date)
    
    if (isWithinInterval(date, { start, end }) || 
        dateStr === leave.start_date || 
        dateStr === leave.end_date) {
      return { isOnLeave: true, leave }
    }
  }
  
  return { isOnLeave: false }
}

/**
 * Check if a date is a non-working day (weekend, holiday, or leave)
 */
export function isNonWorkingDay(
  date: Date, 
  leaves: Leave[] = []
): { isNonWorking: boolean; reason?: string; type?: 'holiday' | 'leave' | 'weekend' } {
  // Check weekend first
  if (isWeekend(date)) {
    return { isNonWorking: true, reason: 'Week-end', type: 'weekend' }
  }
  
  // Check French holidays
  const holidayName = isFrenchHoliday(date)
  if (holidayName) {
    return { isNonWorking: true, reason: holidayName, type: 'holiday' }
  }
  
  // Check leaves
  const leaveCheck = isOnLeave(date, leaves)
  if (leaveCheck.isOnLeave && leaveCheck.leave) {
    const leaveTypes: Record<string, string> = {
      conge: 'Conges',
      maladie: 'Arret maladie',
      rtt: 'RTT',
      autre: 'Absence',
      alternance: 'Alternance',
      sans_solde: 'Conge sans solde',
    }
    return { 
      isNonWorking: true, 
      reason: leaveTypes[leaveCheck.leave.type] || 'Absence',
      type: 'leave' 
    }
  }
  
  return { isNonWorking: false }
}

/**
 * Get all non-working days in a date range
 */
export function getNonWorkingDaysInRange(
  startDate: Date,
  endDate: Date,
  leaves: Leave[] = []
): NonWorkingDay[] {
  const days = eachDayOfInterval({ start: startDate, end: endDate })
  const nonWorkingDays: NonWorkingDay[] = []
  
  for (const day of days) {
    const check = isNonWorkingDay(day, leaves)
    if (check.isNonWorking && check.reason && check.type) {
      nonWorkingDays.push({
        date: day,
        reason: check.reason,
        type: check.type
      })
    }
  }
  
  return nonWorkingDays
}

/**
 * Count working days in a date range (excluding weekends, holidays, and leaves)
 */
export function countWorkingDays(
  startDate: Date,
  endDate: Date,
  leaves: Leave[] = []
): number {
  const days = eachDayOfInterval({ start: startDate, end: endDate })
  let workingDays = 0
  
  for (const day of days) {
    const check = isNonWorkingDay(day, leaves)
    if (!check.isNonWorking) {
      workingDays++
    }
  }
  
  return workingDays
}

/**
 * Get expected working hours for a week, accounting for holidays and leaves
 */
export function getExpectedWeeklyHours(
  weekStart: Date,
  weekEnd: Date,
  weeklyContractHours: number,
  leaves: Leave[] = []
): { expectedHours: number; workingDays: number; totalDays: number; nonWorkingDays: NonWorkingDay[] } {
  const totalDays = 5 // Monday to Friday
  const hoursPerDay = weeklyContractHours / 5
  
  const nonWorkingDays = getNonWorkingDaysInRange(weekStart, weekEnd, leaves)
    .filter(d => !isWeekend(d.date)) // Only count weekday non-working days
  
  const workingDays = totalDays - nonWorkingDays.length
  const expectedHours = workingDays * hoursPerDay
  
  return {
    expectedHours,
    workingDays,
    totalDays,
    nonWorkingDays
  }
}

/**
 * Get leave type label in French
 */
export function getLeaveTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    conge: 'Conges payes',
    maladie: 'Arret maladie',
    rtt: 'RTT',
    autre: 'Autre absence',
    alternance: 'Alternance / apprentissage',
    sans_solde: 'Conge sans solde',
  }
  return labels[type] || type
}

/**
 * Get leave type color for UI
 */
export function getLeaveTypeColor(type: string): string {
  const colors: Record<string, string> = {
    conge: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    maladie: 'bg-red-500/20 text-red-400 border-red-500/30',
    rtt: 'bg-green-500/20 text-green-400 border-green-500/30',
    autre: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    alternance: 'bg-violet-500/20 text-violet-400 border-violet-500/30',
    sans_solde: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  }
  return colors[type] || colors.autre
}
