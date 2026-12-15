import { describe, expect, it } from 'vitest'
import {
  COMMERCIAL_PLANS,
  calculatePlanTotal,
  getPlan,
  type ProductFamily,
  type PlanTier,
  type BillingFrequency,
} from '../lib/commercial-plans'

describe('GoFox Commercial Engine & Membership Plans', () => {
  it('validates All-in-One plan catalog against authoritative pricing', () => {
    // Launch
    const launch = getPlan('all-in-one', 'launch')
    expect(launch.pricing.monthly).toBe(0)
    expect(launch.matrix.includedSeats).toBe(5)
    expect(launch.matrix.contacts).toBe(250)
    expect(launch.matrix.storageMb).toBe(512)
    expect(launch.matrix.emailAbTesting).toBe(false)
    expect(launch.matrix.liveChatWithAibot).toBe(true)

    // Core
    const core = getPlan('all-in-one', 'core')
    expect(core.pricing.biennial).toBe(10.39) // From screenshot
    expect(core.pricing.additionalUserBiennial).toBe(5.20) // From screenshot
    expect(core.matrix.includedSeats).toBe(1)
    expect(core.matrix.contacts).toBe(2500)
    expect(core.matrix.storageMb).toBe(2048)
    expect(core.matrix.aiEmailTemplates).toBe(true)

    // Prime
    const prime = getPlan('all-in-one', 'prime')
    expect(prime.pricing.biennial).toBe(39.99) // From screenshot
    expect(prime.pricing.additionalUserBiennial).toBe(20.00) // From screenshot
    expect(prime.matrix.includedSeats).toBe(2)
    expect(prime.matrix.contacts).toBe(15000)
    expect(prime.matrix.storageMb).toBe(10240)
    expect(prime.matrix.emailAbTesting).toBe(true)
    expect(prime.matrix.aiCreditsPerMonth).toBe(500)

    // Elite
    const elite = getPlan('all-in-one', 'elite')
    expect(elite.pricing.biennial).toBe(63.99) // From screenshot
    expect(elite.pricing.additionalUserBiennial).toBe(32.00) // From screenshot
    expect(elite.matrix.includedSeats).toBe(2)
    expect(elite.matrix.contacts).toBe(100000)
    expect(elite.matrix.storageMb).toBe(30720)
    expect(elite.matrix.aiCreditsPerMonth).toBe(2000)
    expect(elite.matrix.uptimeSla).toBe(true)
  })

  it('calculates exact totals for multi-seat subscriptions across frequencies', () => {
    // Core with 1 user, biennial: $10.39/mo * 24 = $249.36
    const core1 = calculatePlanTotal('all-in-one', 'core', 'biennial', 1)
    expect(core1.totalPerMonth).toBe(10.39)
    expect(core1.billedAmount).toBe(249.36)

    // Core with 3 users (1 included + 2 extra @ $5.20): $10.39 + 10.40 = $20.79/mo
    const core3 = calculatePlanTotal('all-in-one', 'core', 'biennial', 3)
    expect(core3.additionalUsersCount).toBe(2)
    expect(core3.totalPerMonth).toBe(20.79)

    // Prime with 2 users, biennial: $39.99/mo * 24 = $959.76
    const prime2 = calculatePlanTotal('all-in-one', 'prime', 'biennial', 2)
    expect(prime2.totalPerMonth).toBe(39.99)
    expect(prime2.billedAmount).toBe(959.76)

    // Prime with 4 users (2 included + 2 extra @ $20.00): $39.99 + $40.00 = $79.99/mo
    const prime4 = calculatePlanTotal('all-in-one', 'prime', 'biennial', 4)
    expect(prime4.additionalUsersCount).toBe(2)
    expect(prime4.totalPerMonth).toBe(79.99)
  })

  it('validates Marketing Fox and Sales Fox starting prices', () => {
    const mktCore = getPlan('marketing-fox', 'core')
    expect(mktCore.pricing.biennial).toBe(8.79) // Starts at $8.79 USD

    const salesCore = getPlan('sales-fox', 'core')
    expect(salesCore.pricing.biennial).toBe(8.79) // Starts at $8.79 USD
  })
})
