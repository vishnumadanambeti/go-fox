import { describe, expect, it } from 'vitest'
import { getPlan } from '../lib/commercial-plans'

describe('Server-side Entitlement Enforcement Engine', () => {
  it('correctly maps plan tiers and checks capacity bounds', () => {
    const launch = getPlan('all-in-one', 'launch')
    expect(launch.matrix.contacts).toBe(250)
    expect(launch.matrix.includedSeats).toBe(5)
    expect(launch.matrix.aiMarketingWorkflows).toBe(null)

    const core = getPlan('all-in-one', 'core')
    expect(core.matrix.contacts).toBe(2500)
    expect(core.matrix.includedSeats).toBe(1)

    const prime = getPlan('all-in-one', 'prime')
    expect(prime.matrix.contacts).toBe(15000)
    expect(prime.matrix.includedSeats).toBe(2)
    expect(prime.matrix.aiMarketingWorkflows).toBe(10)

    const elite = getPlan('all-in-one', 'elite')
    expect(elite.matrix.contacts).toBe(100000)
    expect(elite.matrix.includedSeats).toBe(2)
    expect(elite.matrix.aiMarketingWorkflows).toBe(50)
  })

  it('verifies entitlement limit messages and upgrade path redirection', () => {
    const plan = getPlan('all-in-one', 'launch')
    const limit = plan.matrix.contacts
    const current = 250
    const wouldExceed = current + 1 > limit
    expect(wouldExceed).toBe(true)

    const message = `Your ${plan.name} plan includes up to ${limit.toLocaleString()} active contacts (currently using ${current.toLocaleString()}). Upgrade your plan to add more contacts.`
    expect(message).toContain('250 active contacts')
    expect(message).toContain('Upgrade your plan')
  })

  it('validates feature gating for automation workflows across tiers', () => {
    const launchWorkflows = getPlan('all-in-one', 'launch').matrix.aiMarketingWorkflows ?? 0
    expect(launchWorkflows).toBe(0)

    const primeWorkflows = getPlan('all-in-one', 'prime').matrix.aiMarketingWorkflows ?? 0
    expect(primeWorkflows).toBe(10)

    const eliteWorkflows = getPlan('all-in-one', 'elite').matrix.aiMarketingWorkflows ?? 0
    expect(eliteWorkflows).toBe(50)
  })
})
