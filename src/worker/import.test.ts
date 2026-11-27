import { describe, expect, it } from 'vitest'
import { ENTITIES, validateValues } from './entities'

describe('Bulk Import Validation & Deduplication Logic', () => {
  it('validates contact fields and extracts valid transformed values', () => {
    const def = ENTITIES['contacts']
    expect(def).toBeDefined()
    if (!def) return

    const raw = {
      first_name: 'Alex',
      last_name: 'Mercer',
      email: 'alex@mercer.dev',
      phone: '+1-555-0199',
    }

    const { values, errors } = validateValues(def, raw, false)
    expect(Object.keys(errors).length).toBe(0)
    expect(values.first_name).toBe('Alex')
    expect(values.last_name).toBe('Mercer')
    expect(values.email).toBe('alex@mercer.dev')
  })

  it('rejects invalid email formats during bulk ingestion', () => {
    const def = ENTITIES['contacts']
    expect(def).toBeDefined()
    if (!def) return

    const raw = {
      first_name: 'Invalid',
      email: 'not-an-email',
    }

    const { errors } = validateValues(def, raw, false)
    expect(errors.email).toBeDefined()
  })

  it('detects in-memory duplicate uniqueness within the same batch', () => {
    const existingEmails = new Set(['existing@acme.corp'])
    const batch = [
      { email: 'user1@acme.corp', name: 'User 1' },
      { email: 'existing@acme.corp', name: 'Duplicate Existing' },
      { email: 'user1@acme.corp', name: 'Duplicate Within Batch' },
      { email: 'user2@acme.corp', name: 'User 2' },
    ]

    const toInsert: any[] = []
    const failed: any[] = []

    for (let idx = 0; idx < batch.length; idx++) {
      const email = batch[idx].email.toLowerCase()
      if (existingEmails.has(email)) {
        failed.push({ index: idx, reason: `Duplicate Email: ${email}` })
        continue
      }
      existingEmails.add(email)
      toInsert.push(batch[idx])
    }

    expect(toInsert.length).toBe(2)
    expect(failed.length).toBe(2)
    expect(failed[0].reason).toBe('Duplicate Email: existing@acme.corp')
    expect(failed[1].reason).toBe('Duplicate Email: user1@acme.corp')
  })
})
