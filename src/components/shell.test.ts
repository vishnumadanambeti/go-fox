import { describe, expect, it } from 'vitest'
import { isMobileTabActive } from './shell'

describe('mobile navigation tabs', () => {
  it('opens and marks the Home dashboard instead of Explore', () => {
    expect(isMobileTabActive('/home', '/home')).toBe(true)
    expect(isMobileTabActive('/dashboard', '/home')).toBe(true)
    expect(isMobileTabActive('/explore', '/home')).toBe(false)
    expect(isMobileTabActive('/', '/home')).toBe(false)
  })

  it('keeps nested records active in their parent tab', () => {
    expect(isMobileTabActive('/contacts/record-1', '/contacts')).toBe(true)
    expect(isMobileTabActive('/support/tickets/record-1', '/support/tickets')).toBe(true)
    expect(isMobileTabActive('/sales/deals', '/contacts')).toBe(false)
  })
})
