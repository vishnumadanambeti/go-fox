export type DateCategory = 'current' | 'to_date' | 'previous' | 'within_last' | 'custom'

export type CurrentPreset = 'today' | 'current_week' | 'current_month' | 'current_quarter' | 'current_year'
export type ToDatePreset = 'week_to_date' | 'month_to_date' | 'quarter_to_date' | 'year_to_date'
export type PreviousPreset = 'previous_day' | 'previous_week' | 'previous_month' | 'previous_quarter' | 'previous_year'
export type RelativeUnit = 'days' | 'weeks' | 'months' | 'quarters' | 'years'

export interface DateRangeSpec {
  category: DateCategory
  preset?: CurrentPreset | ToDatePreset | PreviousPreset
  amount?: number
  unit?: RelativeUnit
  from?: string
  to?: string
}

export interface ResolvedDateRange {
  from: string
  to: string
  prevFrom: string
  prevTo: string
  label: string
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toIsoDay(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function addDays(d: Date, days: number): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  copy.setDate(copy.getDate() + days)
  return copy
}

function addMonths(d: Date, months: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + months, d.getDate())
}

function startOfWeek(d: Date): Date {
  const day = d.getDay() // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day // Monday start
  return addDays(d, diff)
}

function startOfQuarter(d: Date): Date {
  const qMonth = Math.floor(d.getMonth() / 3) * 3
  return new Date(d.getFullYear(), qMonth, 1)
}

function endOfMonth(year: number, month: number): Date {
  return new Date(year, month + 1, 0)
}

export const DEFAULT_DATE_SPEC: DateRangeSpec = {
  category: 'to_date',
  preset: 'month_to_date',
}

export function resolveDateRange(spec: DateRangeSpec, now = new Date()): ResolvedDateRange {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let start = today
  let end = today
  let label = 'Month to date'

  if (spec.category === 'current') {
    const p = (spec.preset as CurrentPreset) || 'current_month'
    if (p === 'today') {
      start = today
      end = today
      label = 'Today'
    } else if (p === 'current_week') {
      start = startOfWeek(today)
      end = addDays(start, 6)
      label = 'Current week'
    } else if (p === 'current_month') {
      start = new Date(today.getFullYear(), today.getMonth(), 1)
      end = endOfMonth(today.getFullYear(), today.getMonth())
      label = 'Current month'
    } else if (p === 'current_quarter') {
      start = startOfQuarter(today)
      end = new Date(start.getFullYear(), start.getMonth() + 3, 0)
      label = 'Current quarter'
    } else if (p === 'current_year') {
      start = new Date(today.getFullYear(), 0, 1)
      end = new Date(today.getFullYear(), 11, 31)
      label = 'Current year'
    }
  } else if (spec.category === 'to_date') {
    const p = (spec.preset as ToDatePreset) || 'month_to_date'
    end = today
    if (p === 'week_to_date') {
      start = startOfWeek(today)
      label = 'Week to date'
    } else if (p === 'month_to_date') {
      start = new Date(today.getFullYear(), today.getMonth(), 1)
      label = 'Month to date'
    } else if (p === 'quarter_to_date') {
      start = startOfQuarter(today)
      label = 'Quarter to date'
    } else if (p === 'year_to_date') {
      start = new Date(today.getFullYear(), 0, 1)
      label = 'Year to date'
    }
  } else if (spec.category === 'previous') {
    const p = (spec.preset as PreviousPreset) || 'previous_month'
    if (p === 'previous_day') {
      start = addDays(today, -1)
      end = start
      label = 'Previous day'
    } else if (p === 'previous_week') {
      const thisWeekStart = startOfWeek(today)
      start = addDays(thisWeekStart, -7)
      end = addDays(thisWeekStart, -1)
      label = 'Previous week'
    } else if (p === 'previous_month') {
      const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      start = prevMonthDate
      end = endOfMonth(prevMonthDate.getFullYear(), prevMonthDate.getMonth())
      label = 'Previous month'
    } else if (p === 'previous_quarter') {
      const curQStart = startOfQuarter(today)
      start = new Date(curQStart.getFullYear(), curQStart.getMonth() - 3, 1)
      end = new Date(curQStart.getFullYear(), curQStart.getMonth(), 0)
      label = 'Previous quarter'
    } else if (p === 'previous_year') {
      start = new Date(today.getFullYear() - 1, 0, 1)
      end = new Date(today.getFullYear() - 1, 11, 31)
      label = 'Previous year'
    }
  } else if (spec.category === 'within_last') {
    const amount = Math.max(1, Math.min(3650, Number(spec.amount || 30)))
    const unit = spec.unit || 'days'
    end = today
    if (unit === 'days') start = addDays(today, -(amount - 1))
    else if (unit === 'weeks') start = addDays(today, -(amount * 7 - 1))
    else if (unit === 'months') start = addMonths(today, -amount)
    else if (unit === 'quarters') start = addMonths(today, -(amount * 3))
    else if (unit === 'years') start = new Date(today.getFullYear() - amount, today.getMonth(), today.getDate())
    label = `Last ${amount} ${amount === 1 ? unit.slice(0, -1) : unit}`
  } else if (spec.category === 'custom') {
    const fromStr = spec.from || toIsoDay(addDays(today, -29))
    const toStr = spec.to || toIsoDay(today)
    const [fy, fm, fd] = fromStr.split('-').map(Number)
    const [ty, tm, td] = toStr.split('-').map(Number)
    start = new Date(fy, (fm || 1) - 1, fd || 1)
    end = new Date(ty, (tm || 1) - 1, td || 1)
    if (end < start) end = start
    label = `${toIsoDay(start)} – ${toIsoDay(end)}`
  }

  const spanDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1)
  const prevEnd = addDays(start, -1)
  const prevStart = addDays(prevEnd, -(spanDays - 1))

  return {
    from: toIsoDay(start),
    to: toIsoDay(end),
    prevFrom: toIsoDay(prevStart),
    prevTo: toIsoDay(prevEnd),
    label,
  }
}

export interface ComparisonSummary {
  direction: 'up' | 'down' | 'flat'
  pctText: string
  detailText: string
}

export function formatComparison(current: number, previous: number, formatter?: (n: number) => string): ComparisonSummary {
  const fmt = formatter ?? ((n: number) => String(n))
  if (previous === 0 && current === 0) {
    return { direction: 'flat', pctText: '0%', detailText: `No change from ${fmt(0)}` }
  }
  if (previous === 0) {
    return { direction: current > 0 ? 'up' : 'down', pctText: 'New', detailText: `From ${fmt(0)} prior` }
  }
  const diff = current - previous
  if (diff === 0) {
    return { direction: 'flat', pctText: '0%', detailText: `No change from ${fmt(previous)}` }
  }
  const pct = Math.round((Math.abs(diff) / Math.abs(previous)) * 1000) / 10
  return {
    direction: diff > 0 ? 'up' : 'down',
    pctText: `${pct}%`,
    detailText: `from ${fmt(previous)}`,
  }
}
