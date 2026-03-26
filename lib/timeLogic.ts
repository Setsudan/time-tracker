import {
  differenceInMinutes,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  parseISO,
  isBefore,
} from 'date-fns'

/**
 * French legal work week (35 hours)
 */
export const WEEKLY_LEGAL_HOURS = 35

export interface Shift {
  id: string
  user_id: string
  start_time: string
  end_time: string | null // null when timer is running
  break_minutes: number
  notes: string | null
  created_at: string
}

export interface WeeklyCalculation {
  totalWorkedHours: number
  totalWorkedMinutes: number
  overtimeTier1Hours: number // +25% (hours between contract and +8)
  overtimeTier2Hours: number // +50% (hours beyond +8)
  contractHours: number
  regularHours: number
  flags: {
    exceedsMaxDailyHours: boolean // Any shift > 10 hours
    insufficientRest: boolean // Rest between consecutive shifts < 11 hours
    shiftsExceedingMax: string[] // IDs of shifts exceeding 10 hours
    insufficientRestPairs: Array<{ shift1: string; shift2: string }> // Pairs with < 11h rest
  }
}

export interface ShiftCalculation {
  shiftId: string
  workedMinutes: number
  workedHours: number
  exceedsMaxHours: boolean
}

/**
 * Calculate the worked duration for a single shift
 * For running shifts (end_time is null), calculates duration up to now
 */
export function calculateShiftDuration(shift: Shift): ShiftCalculation {
  const start = parseISO(shift.start_time)
  const end = shift.end_time ? parseISO(shift.end_time) : new Date()
  const totalMinutes = differenceInMinutes(end, start)
  const workedMinutes = Math.max(0, totalMinutes - shift.break_minutes)
  const workedHours = workedMinutes / 60

  return {
    shiftId: shift.id,
    workedMinutes,
    workedHours,
    exceedsMaxHours: workedHours > 10,
  }
}

/**
 * Check if a shift is currently running (no end time)
 */
export function isRunningShift(shift: Shift): boolean {
  return shift.end_time === null
}

/**
 * Get the start of the week (Monday) for a given date
 * French weeks start on Monday
 */
export function getWeekStart(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 })
}

/**
 * Get the end of the week (Sunday) for a given date
 * French weeks start on Monday
 */
export function getWeekEnd(date: Date): Date {
  return endOfWeek(date, { weekStartsOn: 1 })
}

/**
 * Filter shifts for a specific week
 */
export function getShiftsForWeek(shifts: Shift[], weekDate: Date): Shift[] {
  const weekStart = getWeekStart(weekDate)
  const weekEnd = getWeekEnd(weekDate)

  return shifts.filter((shift) => {
    const shiftStart = parseISO(shift.start_time)
    return isWithinInterval(shiftStart, { start: weekStart, end: weekEnd })
  })
}

/**
 * Calculate rest time between two consecutive shifts in hours
 * Returns Infinity if shift1 is still running (no end time)
 */
function calculateRestBetweenShifts(shift1: Shift, shift2: Shift): number {
  if (!shift1.end_time) return Infinity // Can't calculate rest if first shift is still running
  const end1 = parseISO(shift1.end_time)
  const start2 = parseISO(shift2.start_time)
  return differenceInMinutes(start2, end1) / 60
}

/**
 * Main calculation function for French labor law overtime
 * 
 * French overtime rules:
 * - Standard work week: 35 hours (configurable via weekly_contract_hours)
 * - Overtime Tier 1: Hours from 35 to 43 (contract + 8) paid at +25%
 * - Overtime Tier 2: Hours beyond 43 paid at +50%
 * - Maximum daily work: 10 hours
 * - Minimum rest between shifts: 11 hours
 */
export function calculateWeeklyOvertime(
  shifts: Shift[],
  weeklyContractHours: number = 35
): WeeklyCalculation {
  // Sort shifts by start time
  const sortedShifts = [...shifts].sort((a, b) =>
    isBefore(parseISO(a.start_time), parseISO(b.start_time)) ? -1 : 1
  )

  // Calculate total worked time
  let totalWorkedMinutes = 0
  const shiftsExceedingMax: string[] = []

  for (const shift of sortedShifts) {
    const calc = calculateShiftDuration(shift)
    totalWorkedMinutes += calc.workedMinutes
    if (calc.exceedsMaxHours) {
      shiftsExceedingMax.push(shift.id)
    }
  }

  const totalWorkedHours = totalWorkedMinutes / 60

  // Check for insufficient rest between consecutive shifts
  const insufficientRestPairs: Array<{ shift1: string; shift2: string }> = []
  for (let i = 0; i < sortedShifts.length - 1; i++) {
    const restHours = calculateRestBetweenShifts(sortedShifts[i], sortedShifts[i + 1])
    if (restHours < 11) {
      insufficientRestPairs.push({
        shift1: sortedShifts[i].id,
        shift2: sortedShifts[i + 1].id,
      })
    }
  }

  // Calculate overtime tiers
  const tier1Threshold = weeklyContractHours + 8 // e.g., 43 hours for 35h contract
  
  let regularHours = 0
  let overtimeTier1Hours = 0
  let overtimeTier2Hours = 0

  if (totalWorkedHours <= weeklyContractHours) {
    // No overtime
    regularHours = totalWorkedHours
  } else if (totalWorkedHours <= tier1Threshold) {
    // Only Tier 1 overtime
    regularHours = weeklyContractHours
    overtimeTier1Hours = totalWorkedHours - weeklyContractHours
  } else {
    // Both Tier 1 and Tier 2 overtime
    regularHours = weeklyContractHours
    overtimeTier1Hours = 8 // Maximum 8 hours at Tier 1
    overtimeTier2Hours = totalWorkedHours - tier1Threshold
  }

  return {
    totalWorkedHours,
    totalWorkedMinutes,
    overtimeTier1Hours,
    overtimeTier2Hours,
    contractHours: weeklyContractHours,
    regularHours,
    flags: {
      exceedsMaxDailyHours: shiftsExceedingMax.length > 0,
      insufficientRest: insufficientRestPairs.length > 0,
      shiftsExceedingMax,
      insufficientRestPairs,
    },
  }
}

/**
 * Format hours to display string (e.g., "8h 30m")
 */
export function formatHoursMinutes(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

/**
 * Calculate potential earnings from overtime
 */
export function calculateOvertimeEarnings(
  calculation: WeeklyCalculation,
  hourlyWage: number
): {
  tier1Earnings: number
  tier2Earnings: number
  totalOvertimeEarnings: number
} {
  const tier1Rate = hourlyWage * 1.25
  const tier2Rate = hourlyWage * 1.5
  
  const tier1Earnings = calculation.overtimeTier1Hours * tier1Rate
  const tier2Earnings = calculation.overtimeTier2Hours * tier2Rate
  
  return {
    tier1Earnings,
    tier2Earnings,
    totalOvertimeEarnings: tier1Earnings + tier2Earnings,
  }
}
