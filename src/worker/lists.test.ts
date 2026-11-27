import { describe, expect, it } from 'vitest'
import { buildSmartListFilter } from './lists'

describe('Smart List conditions', () => {
  it('builds case-insensitive ALL conditions with correctly ordered parameters', () => {
    const filter = buildSmartListFilter({
      matchType: 'ALL',
      conditions: [
        { field: 'Name', operator: 'starts_with', value: 'Ada' },
        { field: 'Status', operator: 'is', value: 'Active' },
      ],
    })

    expect(filter).toEqual({
      sql: "SUBSTR(LOWER(TRIM(COALESCE(c.first_name, '') || ' ' || COALESCE(c.last_name, ''))), 1, LENGTH(?)) = LOWER(?) AND LOWER(COALESCE(c.status, '')) = LOWER(?)",
      binds: ['ada', 'ada', 'active'],
    })
  })

  it('combines ANY conditions and rejects invalid criteria rather than matching every contact', () => {
    const filter = buildSmartListFilter({
      matchType: 'ANY',
      conditions: [
        { field: 'Company', operator: 'contains', value: 'northwind' },
        { field: 'City', operator: 'is', value: 'seattle' },
      ],
    })

    expect(filter?.sql).toContain(' OR ')
    expect(filter?.binds).toEqual(['northwind', 'seattle'])
    expect(buildSmartListFilter({ matchType: 'ANY', conditions: [{ field: 'id', operator: 'is', value: '*' }] })).toBeNull()
    expect(buildSmartListFilter({ matchType: 'ALL', conditions: [{ field: 'Email', operator: 'contains', value: '' }] })).toBeNull()
  })
})
