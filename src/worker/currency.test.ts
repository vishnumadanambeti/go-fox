import { describe, expect, it } from 'vitest'
import { isValidCurrencyCode, roundCurrency, SUPPORTED_CURRENCIES } from './currency'

describe('Multi-Currency Engine', () => {
  it('validates ISO 4217 currency codes', () => {
    expect(isValidCurrencyCode('INR')).toBe(true)
    expect(isValidCurrencyCode('usd')).toBe(true)
    expect(isValidCurrencyCode('AED')).toBe(true)
    expect(isValidCurrencyCode('XYZ')).toBe(false)
  })

  it('applies currency-specific decimal precision rounding', () => {
    expect(roundCurrency(1234.567, 'USD')).toBe(1234.57)
    expect(roundCurrency(1234.567, 'INR')).toBe(1234.57)
    expect(roundCurrency(1234.567, 'JPY')).toBe(1235)
    expect(SUPPORTED_CURRENCIES.length).toBeGreaterThanOrEqual(9)
  })
})
