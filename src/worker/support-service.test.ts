import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CHAT_CONFIG,
  getLiveChatConfig,
  saveLiveChatConfig,
  testAiSupportQuery,
} from './support-service'
import type { Env } from './db'

describe('Enterprise Live Chat Configuration & Support Engine', () => {
  it('loads default chat configuration with signature GoFox Orange branding', async () => {
    const mockDb = {
      prepare: (query: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => null as T,
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => ({ meta: { changes: 0 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const config = await getLiveChatConfig(mockEnv, 'org-123')

    expect(config.brandColor).toBe('#F97316')
    expect(config.widgetName).toBe('GoFox Support')
    expect(config.enableAiBot).toBe(true)
    expect(config.detectFrustration).toBe(true)
    expect(config.enableHumanHandoff).toBe(true)
    expect(config.confidenceThreshold).toBe(75)
    expect(config.maxAiResponses).toBe(3)
    expect(config.inactivityNudge).toBe(5)
    expect(config.inactivityClose).toBe(15)
  })

  it('saves and merges updated live chat configuration', async () => {
    let savedJson = ''
    const mockDb = {
      prepare: (query: string) => ({
        bind: (...args: unknown[]) => {
          if (query.includes('INSERT INTO live_chat_configs')) {
            savedJson = String(args[1])
          }
          return {
            first: async <T>() => null as T,
            all: async <T>() => ({ results: [] as T[] }),
            run: async () => ({ meta: { changes: 1 } }),
          }
        },
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const updated = await saveLiveChatConfig(mockEnv, 'org-123', 'user-1', {
      brandColor: '#2563EB',
      confidenceThreshold: 85,
      allowedDomains: ['gofox.dev', 'client.com'],
    })

    expect(updated.brandColor).toBe('#2563EB')
    expect(updated.confidenceThreshold).toBe(85)
    expect(updated.allowedDomains).toContain('client.com')
    expect(savedJson).toContain('client.com')
  })

  it('evaluates queries in the AI Testing Playground with confidence thresholds', async () => {
    const mockDb = {
      prepare: (query: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => null as T,
          all: async <T>() => ({
            results: [{ id: 'kb-1', title: 'Export Contacts Guide', body: 'Go to Contacts and click Export CSV.' }] as T[],
          }),
          run: async () => ({ meta: { changes: 0 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const result = await testAiSupportQuery(mockEnv, 'org-123', 'How do I export contacts to CSV?')

    expect(result.query).toBe('How do I export contacts to CSV?')
    expect(result.confidence).toBeGreaterThanOrEqual(70)
    expect(result.knowledgeReferences.length).toBe(1)
    expect(result.knowledgeReferences[0].title).toBe('Export Contacts Guide')
    expect(result.reply).toBeDefined()
  })
})
