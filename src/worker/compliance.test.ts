import { describe, expect, it } from 'vitest'
import { getComplianceStatus } from './compliance'
import type { Env } from './db'

describe('organization security and data-management status', () => {
  it('returns live organization counts without inventing regulatory assessment results', async () => {
    // Mock D1 database interface
    const mockDb = {
      prepare: (query: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => {
            if (query.includes('audit_logs')) return { c: 42 } as T
            if (query.includes('sessions')) return { c: 3 } as T
            if (query.includes('deleted_at')) return { total: 5 } as T
            return null as T
          },
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => ({ meta: { changes: 0 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const status = await getComplianceStatus(mockEnv, 'org-test-123')

    expect(status.controls.map((control) => control.id)).toContain('audit-events')
    expect(status.controls.map((control) => control.id)).toContain('active-sessions')
    expect(status.controls.find((control) => control.id === 'audit-events')?.value).toBe('42')
    expect(status.controls.find((control) => control.id === 'external-assessment')?.status).toBe('review_required')
    expect(status.controls.find((control) => control.id === 'external-assessment')?.value).toBe('Not assessed here')

    expect(status.securityPosture.tenantIsolation).toContain('other routes are not evaluated here')
    expect(status.securityPosture.atRestEncryption).toContain('verify current D1')
    expect(status.securityPosture.inTransitEncryption).toContain('no external scan result')
    expect(status.securityPosture.passwordHashing).toContain('PBKDF2 with SHA-256')

    expect(status.stats.totalAuditLogs).toBe(42)
    expect(status.stats.activeSessions).toBe(3)
    expect(status.stats.softDeletedPendingPurge).toBe(5)
  })
})
