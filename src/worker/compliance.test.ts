import { describe, expect, it } from 'vitest'
import { getComplianceStatus } from './compliance'
import type { Env } from './db'

describe('Enterprise Compliance & GRC Engine', () => {
  it('computes correct framework readiness and security posture', async () => {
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

    expect(status.overallScore).toBeGreaterThanOrEqual(95)
    expect(status.frameworks.length).toBe(5)
    expect(status.frameworks.map((f) => f.id)).toContain('soc2')
    expect(status.frameworks.map((f) => f.id)).toContain('gdpr')
    expect(status.frameworks.map((f) => f.id)).toContain('ccpa')
    expect(status.frameworks.map((f) => f.id)).toContain('iso27001')
    expect(status.frameworks.map((f) => f.id)).toContain('hipaa')

    expect(status.securityPosture.tenantIsolation).toContain('Strict server-side org_id binding')
    expect(status.securityPosture.atRestEncryption).toContain('AES-256-GCM')
    expect(status.securityPosture.inTransitEncryption).toContain('TLS 1.3')
    expect(status.securityPosture.passwordHashing).toContain('PBKDF2-SHA256')

    expect(status.stats.totalAuditLogs).toBe(42)
    expect(status.stats.activeSessions).toBe(3)
    expect(status.stats.softDeletedPendingPurge).toBe(5)
  })
})
