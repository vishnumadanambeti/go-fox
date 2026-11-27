import { describe, expect, it } from 'vitest'
import { ENTITIES, applyCreateDefaults, isValidEmail, validateValues } from './entities'

describe('resource create defaults', () => {
  it('restores defaults when optional form fields submit empty values', () => {
    const record = applyCreateDefaults(
      { subject: 'Login issue', channel: null, category: null, priority: null, status: null, company_id: null },
      { channel: 'email', category: 'General', priority: 'medium', status: 'open' },
    )

    expect(record).toEqual({
      subject: 'Login issue',
      channel: 'email',
      category: 'General',
      priority: 'medium',
      status: 'open',
      company_id: null,
    })
  })

  it('preserves explicit values chosen in the form', () => {
    const record = applyCreateDefaults(
      { channel: 'chat', category: 'Billing', priority: 'urgent', status: 'pending' },
      { channel: 'email', category: 'General', priority: 'medium', status: 'open' },
    )

    expect(record).toEqual({ channel: 'chat', category: 'Billing', priority: 'urgent', status: 'pending' })
  })
})

describe('contact email validation & normalization', () => {
  it('accepts valid email formats and rejects invalid syntax', () => {
    expect(isValidEmail('user@company.com')).toBe(true)
    expect(isValidEmail('sales.team@example.in')).toBe(true)
    expect(isValidEmail('user@')).toBe(false)
    expect(isValidEmail('user.com')).toBe(false)
    expect(isValidEmail('@company.com')).toBe(false)
    expect(isValidEmail('user @company.com')).toBe(false)
    expect(isValidEmail('   ')).toBe(false)
  })

  it('normalizes valid contact email to lowercase trimmed value and rejects invalid input in validateValues', () => {
    const def = ENTITIES.contacts
    const valid = validateValues(def, { first_name: 'Jane', email: '  Jane.Doe@Company.COM  ' }, false)
    expect(valid.errors).toEqual({})
    expect(valid.values.email).toBe('jane.doe@company.com')

    const invalid = validateValues(def, { first_name: 'Jane', email: 'user @company.com' }, false)
    expect(invalid.errors.email).toBeTruthy()
  })
})
