import { describe, expect, it } from 'vitest'
import { getPublicPlanCards } from './public-pricing'

describe('public plan cards', () => {
  it('uses the canonical All-in-One prices for all billing terms', () => {
    const monthly = getPublicPlanCards('monthly')
    const yearly = getPublicPlanCards('yearly')
    const biennial = getPublicPlanCards('biennial')

    expect(monthly.map((plan) => plan.price)).toEqual(['$0', '$12.99', '$49.99', '$79.99'])
    expect(yearly.map((plan) => plan.price)).toEqual(['$0', '$11.69', '$44.99', '$71.99'])
    expect(biennial.map((plan) => plan.price)).toEqual(['$0', '$10.39', '$39.99', '$63.99'])
    expect(yearly[1].billingNote).toContain('billed yearly')
    expect(biennial[1].billingNote).toContain('billed every 2 years')
  })

  it('shows capacity and support features from the same plan matrix', () => {
    const [launch, core, prime, elite] = getPublicPlanCards('monthly')

    expect(launch.features).toContain('250 contacts · 250 companies')
    expect(core.features).toContain('2,500 contacts · 2,500 companies')
    expect(prime.features).toContain('50 forms · 25 AI landing pages')
    expect(prime.features).toContain('10 marketing workflows')
    expect(prime.features).toContain('10 sales workflows')
    expect(elite.features).toContain('Dedicated account manager')
    expect(elite.features).toContain('Uptime SLA terms subject to service agreement')
  })
})
