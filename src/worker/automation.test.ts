import { describe, expect, it } from 'vitest'
import type { Env } from './db'
import { sendCampaign } from './automation'

function makeCampaignEnv(channel: string, gmailConnected = false, overrides: Record<string, unknown> = {}) {
  const writes: string[] = []
  const campaign = { id: 'campaign-1', name: 'Campaign', subject: 'Hello', content: '<p>Content</p>', channel, status: 'draft', deleted_at: null, ...overrides }
  const DB = {
    prepare(sql: string) {
      const statement = {
        bind() { return statement },
        async first<T>() {
          if (sql.includes('SELECT * FROM campaigns')) return campaign as T
          if (sql.includes("provider = 'gmail'")) return (gmailConnected ? { status: 'connected' } : null) as T
          return null as T
        },
        async run() {
          writes.push(sql)
          return { success: true }
        },
        async all<T>() { return { results: [] as T[] } },
      }
      return statement
    },
  }
  return { env: { DB } as unknown as Env, writes }
}

describe('campaign provider readiness', () => {
  it('keeps campaigns unchanged when Gmail is not connected', async () => {
    const ctx = makeCampaignEnv('email')

    const result = await sendCampaign(ctx.env, 'org-1', 'campaign-1', 'user-1')

    expect(result).toMatchObject({ ok: false, code: 'PROVIDER_NOT_CONNECTED' })
    expect(result.message).toContain('No messages were sent')
    expect(ctx.writes).toEqual([])
  })

  it('does not mark unsupported SMS or WhatsApp campaigns as sent', async () => {
    for (const channel of ['sms', 'whatsapp']) {
      const ctx = makeCampaignEnv(channel, true)
      const result = await sendCampaign(ctx.env, 'org-1', 'campaign-1', 'user-1')

      expect(result).toMatchObject({ ok: false, code: 'PROVIDER_NOT_CONFIGURED' })
      expect(result.message).toContain('No messages were sent')
      expect(ctx.writes).toEqual([])
    }
  })

  it('blocks retries after any send attempt', async () => {
    const ctx = makeCampaignEnv('email', true, { status: 'draft', sent_count: 3, sent_at: '2026-01-01T00:00:00.000Z' })

    const result = await sendCampaign(ctx.env, 'org-1', 'campaign-1', 'user-1')

    expect(result).toMatchObject({ ok: false, code: 'CONFLICT' })
    expect(result.message).toContain('already been sent')
    expect(ctx.writes).toEqual([])
  })

  it('rejects invalid Reply-To before reading audience or sending', async () => {
    const ctx = makeCampaignEnv('email', true, { reply_to: 'not-an-email' })

    const result = await sendCampaign(ctx.env, 'org-1', 'campaign-1', 'user-1')

    expect(result).toMatchObject({ ok: false, code: 'INVALID_REPLY_TO' })
    expect(ctx.writes).toEqual([])
  })
})
