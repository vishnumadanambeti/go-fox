import { describe, expect, it } from 'vitest'
import { computeAnalyticsDateRange } from './analytics-service'

describe('Analytics Date Range Engine', () => {
  it('correctly calculates 7d boundaries', () => {
    const range = computeAnalyticsDateRange('7d')
    expect(range.preset).toBe('7d')
    expect(range.label).toBe('Last 7 Days')
    expect(range.durationDays).toBeGreaterThanOrEqual(7)
    expect(new Date(range.startIso).getTime()).toBeLessThan(new Date(range.endIso).getTime())
    expect(new Date(range.prevStartIso).getTime()).toBeLessThan(new Date(range.startIso).getTime())
  })

  it('correctly calculates 30d boundaries', () => {
    const range = computeAnalyticsDateRange('30d')
    expect(range.preset).toBe('30d')
    expect(range.label).toBe('Last 30 Days')
    expect(range.durationDays).toBeGreaterThanOrEqual(30)
  })

  it('correctly calculates custom date boundaries', () => {
    const from = '2026-11-01'
    const to = '2026-11-15'
    const range = computeAnalyticsDateRange('custom', from, to)
    expect(range.preset).toBe('custom')
    expect(range.startIso.slice(0, 10)).toBe('2026-11-01')
    expect(range.endIso.slice(0, 10)).toBe('2026-11-15')
    expect(range.durationDays).toBe(15)
  })

  it('supports quarter and ytd presets', () => {
    const quarter = computeAnalyticsDateRange('this_quarter')
    expect(quarter.label).toBe('This Quarter')

    const ytd = computeAnalyticsDateRange('this_year')
    expect(ytd.label).toBe('This Year (YTD)')
  })
})
