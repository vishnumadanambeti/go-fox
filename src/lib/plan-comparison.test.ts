import { describe, expect, it } from 'vitest'
import { getPlan } from './commercial-plans'
import { getPlanComparisonValue } from './plan-comparison'

describe('plan comparison values', () => {
  it('reads displayed capacity and feature flags from the selected product family matrix', () => {
    const allInOneCore = getPlan('all-in-one', 'core')
    const salesCore = getPlan('sales-fox', 'core')

    expect(getPlanComparisonValue('contacts', allInOneCore, 'monthly')).toBe('2,500')
    expect(getPlanComparisonValue('add_seat', allInOneCore, 'monthly')).toBe('$6.50 / seat / month')
    expect(getPlanComparisonValue('add_seat', allInOneCore, 'yearly')).toBe('$5.85 / seat / month')
    expect(getPlanComparisonValue('landing_pages', salesCore, 'monthly')).toBe('Not included')
    expect(getPlanComparisonValue('invoices', allInOneCore, 'monthly')).toBe(true)
    expect(getPlanComparisonValue('api_webhooks', allInOneCore, 'monthly')).toBe('Not included')
  })

  it('does not advertise unsupported Launch add-on seats or zero-quota capabilities', () => {
    const launch = getPlan('all-in-one', 'launch')

    expect(getPlanComparisonValue('add_seat', launch, 'monthly')).toBe('Not available')
    expect(getPlanComparisonValue('ai_credits', launch, 'monthly')).toBe('Not included')
    expect(getPlanComparisonValue('uptime_sla', getPlan('all-in-one', 'prime'), 'monthly')).toBe(false)
  })
})
