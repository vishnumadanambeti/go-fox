import { describe, expect, it } from 'vitest'
import app, { scheduled } from './index'
import { hashPassword, sha256 } from './auth'

type Row = Record<string, unknown>

async function makeSecurityMockEnv() {
  const forms: Row[] = [
    {
      id: 'form-a',
      org_id: 'org-a',
      slug: 'contact',
      name: 'Org A Contact',
      fields: JSON.stringify([{ key: 'email', label: 'Email', type: 'email', required: true }]),
      success_message: 'Thanks from A',
      consent_text: null,
      mapping: 'lead',
      status: 'published',
      submission_count: 0,
      deleted_at: null,
    },
    {
      id: 'form-b',
      org_id: 'org-b',
      slug: 'contact',
      name: 'Org B Contact',
      fields: JSON.stringify([{ key: 'email', label: 'Email', type: 'email', required: true }]),
      success_message: 'Thanks from B',
      consent_text: null,
      mapping: 'lead',
      status: 'published',
      submission_count: 0,
      deleted_at: null,
    },
  ]

  const pages: Row[] = [
    {
      id: 'page-a',
      org_id: 'org-a',
      slug: 'promo',
      name: 'Org A Promo',
      blocks: '[]',
      html: null,
      css: null,
      css_custom: null,
      seo_title: null,
      seo_description: null,
      form_id: 'form-a',
      views: 0,
      status: 'published',
      deleted_at: null,
    },
    {
      id: 'page-b',
      org_id: 'org-b',
      slug: 'promo',
      name: 'Org B Promo',
      blocks: '[]',
      html: null,
      css: null,
      css_custom: null,
      seo_title: null,
      seo_description: null,
      form_id: 'form-b',
      views: 0,
      status: 'published',
      deleted_at: null,
    },
  ]

  const campaigns: Row[] = [
    { id: 'campaign-a', org_id: 'org-a', status: 'sent', sent_count: 4, opened: 2, deleted_at: null },
    { id: 'campaign-a-draft', org_id: 'org-a', status: 'draft', sent_count: 3, opened: 1, deleted_at: null },
    { id: 'campaign-a-trash', org_id: 'org-a', status: 'sent', sent_count: 100, opened: 80, deleted_at: '2026-01-01' },
    { id: 'campaign-b', org_id: 'org-b', status: 'sent', sent_count: 99, opened: 90, deleted_at: null },
  ]
  const campaignRecipients: Row[] = [
    { id: 'recipient-1', org_id: 'org-a', campaign_id: 'campaign-a', contact_name: 'Alice A', email: 'alice.a@example.com', status: 'delivered', delivered_at: '2026-06-01T10:00:00Z', opened_at: null, clicked_at: null, created_at: '2026-06-01T10:00:00Z' },
    { id: 'recipient-2', org_id: 'org-a', campaign_id: 'campaign-a', contact_name: 'Alice B', email: 'alice.b@example.com', status: 'opened', delivered_at: '2026-06-02T10:00:00Z', opened_at: '2026-06-02T11:00:00Z', clicked_at: null, created_at: '2026-06-02T10:00:00Z' },
    { id: 'recipient-3', org_id: 'org-a', campaign_id: 'campaign-a', contact_name: 'Bob A', email: 'bob@example.com', status: 'failed', delivered_at: null, opened_at: null, clicked_at: null, created_at: '2026-06-03T10:00:00Z' },
    { id: 'recipient-4', org_id: 'org-b', campaign_id: 'campaign-a', contact_name: 'Alice B', email: 'other-org@example.com', status: 'opened', delivered_at: '2026-06-04T10:00:00Z', opened_at: '2026-06-04T11:00:00Z', clicked_at: null, created_at: '2026-06-04T10:00:00Z' },
  ]

  const filteredCampaignRecipients = (sql: string, bound: unknown[]) => {
    let rows = campaignRecipients.filter((row) => row.org_id === bound[0] && row.campaign_id === bound[1])
    if (sql.includes("status IN ('delivered', 'opened', 'clicked')")) {
      rows = rows.filter((row) => ['delivered', 'opened', 'clicked'].includes(String(row.status)) || Boolean(row.delivered_at))
    } else if (sql.includes('opened_at IS NOT NULL')) {
      rows = rows.filter((row) => Boolean(row.opened_at) || ['opened', 'clicked'].includes(String(row.status)))
    } else if (sql.includes('clicked_at IS NOT NULL')) {
      rows = rows.filter((row) => Boolean(row.clicked_at) || row.status === 'clicked')
    } else if (sql.includes("status = 'failed'")) {
      rows = rows.filter((row) => row.status === 'failed')
    }
    if (sql.includes('LOWER(COALESCE(contact_name')) {
      const query = String(bound[2] ?? '').replaceAll('%', '').toLowerCase()
      rows = rows.filter((row) => String(row.contact_name).toLowerCase().includes(query) || String(row.email).toLowerCase().includes(query))
    }
    return rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  }

  const insertedLeads: Row[] = []
  const insertedSubmissions: Row[] = []
  const insertedCallWrites: Array<{ sql: string; values: unknown[] }> = []
  const subscriptionWrites: string[] = []
  const rateLimits = new Map<string, { count: number; reset_at: number }>()

  const users: Row[] = [
    {
      id: 'u-owner',
      org_id: 'org-a',
      email: 'owner@orga.test',
      name: 'Org A Owner',
      role: 'owner',
      status: 'active',
      title: 'Owner',
      phone: null,
      avatar_hue: 1,
      avatar_url: null,
      photo_url: null,
      theme: 'gofox',
      locale: 'en',
      timezone: 'UTC',
      org_name: 'Org A',
      currency: 'USD',
      org_timezone: 'UTC',
    },
    {
      id: 'u-platform',
      org_id: 'org-platform',
      email: 'super@gofox.dev',
      name: 'Platform Admin',
      role: 'platform_admin',
      status: 'active',
      title: 'Super Admin',
      phone: null,
      avatar_hue: 2,
      avatar_url: null,
      photo_url: null,
      theme: 'gofox',
      locale: 'en',
      timezone: 'UTC',
      org_name: 'Platform',
      currency: 'USD',
      org_timezone: 'UTC',
    },
  ]

  const sessions = new Map<string, string>()
  let rateLimitStorageUnavailable = false
  let platformAdminPromotions = 0
  const ownerSalt = '00112233445566778899aabbccddeeff'
  users[0].salt = ownerSalt
  users[0].password_hash = await hashPassword('tenant-password', ownerSalt)

  const DB = {
    exec: async () => ({ count: 0, duration: 0 }),
    batch: async (statements: Array<{ run: () => Promise<unknown> }>) =>
      Promise.all(statements.map((statement) => statement.run())),
    prepare: (sql: string) => {
      let bound: unknown[] = []
      const stmt = {
        bind: (...args: unknown[]) => {
          bound = args
          return stmt
        },
        run: async () => {
          if (sql.startsWith('INSERT INTO calls')) insertedCallWrites.push({ sql, values: [...bound] })
          if (/INSERT INTO subscriptions|UPDATE orgs\s+SET status|INSERT INTO invoices|INSERT INTO payments/i.test(sql)) {
            subscriptionWrites.push(sql)
          }
          if (sql.includes('INSERT OR IGNORE INTO platform_admins')) {
            platformAdminPromotions += 1
          } else if (sql.includes('UPDATE forms SET submission_count')) {
            const [updatedAt, id, orgId] = bound
            const f = forms.find((x) => x.id === id && x.org_id === orgId)
            if (f) {
              f.submission_count = Number(f.submission_count) + 1
              f.updated_at = updatedAt
            }
          } else if (sql.includes('UPDATE landing_pages SET views')) {
            const [id, orgId] = bound
            const p = pages.find((x) => x.id === id && x.org_id === orgId)
            if (p) p.views = Number(p.views) + 1
          } else if (sql.startsWith('INSERT INTO leads')) {
            insertedLeads.push({ org_id: bound[1], email: bound[4] })
          } else if (sql.startsWith('INSERT INTO form_submissions')) {
            insertedSubmissions.push({ org_id: bound[1], form_id: bound[2] })
          }
          return { success: true, meta: { changes: 1 } }
        },
        first: async <T>() => {
          if (sql.includes('FROM platform_admins WHERE lower(email)')) return null as T
          if (sql.includes("FROM platform_plans WHERE slug = 'launch'")) {
            return { id: 'plan-launch', monthly_price: 0, annual_price: 0 } as T
          }
          if (sql.includes("FROM users WHERE lower(email) = ? AND role IN ('owner', 'admin')")) {
            return users[0] as T
          }
          if (sql.includes('FROM orgs LIMIT 1')) {
            return { id: 'org-a' } as T
          }
          if (sql.includes('FROM sessions s') && sql.includes('token_hash')) {
            const hash = String(bound[0])
            const uid = sessions.get(hash)
            const u = users.find((x) => x.id === uid)
            return (u ?? null) as T
          }
          if (sql.includes('INSERT INTO rate_limits')) {
            if (rateLimitStorageUnavailable) throw new Error('simulated D1 outage')
            const key = String(bound[0])
            const nextReset = Number(bound[1])
            const now = Number(bound[2])
            const cur = rateLimits.get(key)
            if (!cur || cur.reset_at < now) {
              rateLimits.set(key, { count: 1, reset_at: nextReset })
              return { count: 1 } as T
            }
            cur.count += 1
            return { count: cur.count } as T
          }
          if (sql.includes('SELECT COUNT(*) AS total_campaigns')) {
            const orgId = String(bound[0])
            const owned = campaigns.filter((row) => row.org_id === orgId && !row.deleted_at)
            return {
              total_campaigns: owned.length,
              total_attempted: owned.reduce((sum, row) => sum + Number(row.sent_count), 0),
              total_opened: owned.reduce((sum, row) => sum + Number(row.opened), 0),
              total_completed: owned.filter((row) => ['sent', 'completed'].includes(String(row.status))).length,
            } as T
          }
          if (sql.includes('SELECT id FROM campaigns WHERE id = ? AND org_id = ?')) {
            const [id, orgId] = bound
            return (campaigns.find((row) => row.id === id && row.org_id === orgId && !row.deleted_at) ?? null) as T
          }
          if (sql.includes('SELECT COUNT(*) AS n FROM campaign_recipients WHERE')) {
            return { n: filteredCampaignRecipients(sql, bound).length } as T
          }
          if (sql.includes('FROM forms WHERE org_id = ? AND slug = ?')) {
            const [orgId, slug] = bound
            return (forms.find((f) => f.org_id === orgId && f.slug === slug && f.status === 'published') ?? null) as T
          }
          if (sql.includes('FROM forms WHERE id = ? AND org_id = ?')) {
            const [id, orgId] = bound
            return (forms.find((f) => f.id === id && f.org_id === orgId && f.status === 'published') ?? null) as T
          }
          if (sql.includes('FROM landing_pages WHERE org_id = ? AND slug = ?')) {
            const [orgId, slug] = bound
            return (pages.find((p) => p.org_id === orgId && p.slug === slug && p.status === 'published') ?? null) as T
          }
          if (sql.includes('FROM orgs') && sql.includes('COUNT(*)')) {
            return { cnt: 2 } as T
          }
          return null as T
        },
        all: async <T>() => {
          if (sql.includes('FROM campaign_recipients WHERE')) {
            const rows = filteredCampaignRecipients(sql, bound)
            const limit = Number(bound[bound.length - 2] ?? rows.length)
            const offset = Number(bound[bound.length - 1] ?? 0)
            return { results: rows.slice(offset, offset + limit) as T[] }
          }
          if (sql.includes('FROM forms WHERE slug = ?')) {
            const [slug] = bound
            return { results: forms.filter((f) => f.slug === slug && f.status === 'published') as T[] }
          }
          if (sql.includes('FROM landing_pages WHERE slug = ?')) {
            const [slug] = bound
            return { results: pages.filter((p) => p.slug === slug && p.status === 'published') as T[] }
          }
          return { results: [] as T[] }
        },
      }
      return stmt
    },
  }

  return {
    env: { DB, ASSETS: { fetch: async () => new Response('ok') } } as any,
    forms,
    pages,
    insertedLeads,
    insertedSubmissions,
    insertedCallWrites,
    subscriptionWrites,
    get platformAdminPromotions() { return platformAdminPromotions },
    setRateLimitStorageUnavailable(value: boolean) { rateLimitStorageUnavailable = value },
    addSession: async (userId: string) => {
      const token = `tok_${userId}`
      sessions.set(await sha256(token), userId)
      return token
    },
  }
}

describe('Security & Tenant Isolation (BUG-001, SEC-02, SEC-05)', () => {
  it('activates free All-in-One Launch without creating payment records', async () => {
    const ctx = await makeSecurityMockEnv()
    const ownerTok = await ctx.addSession('u-owner')
    const response = await app.request('/api/subscriptions/activate', {
      method: 'POST',
      headers: {
        cookie: `gofox_session=${ownerTok}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ family: 'all-in-one', tier: 'launch', frequency: 'yearly', userCount: 5 }),
    }, ctx.env)

    expect(response.status).toBe(200)
    expect((await response.json() as { planId: string }).planId).toBe('plan-launch')
    expect(ctx.subscriptionWrites.some((sql) => sql.includes('INSERT INTO subscriptions'))).toBe(true)
    expect(ctx.subscriptionWrites.some((sql) => sql.includes('UPDATE orgs'))).toBe(true)
    expect(ctx.subscriptionWrites.some((sql) => /INSERT INTO (invoices|payments)/i.test(sql))).toBe(false)
  })

  it('does not create a paid subscription or payment without provider confirmation', async () => {
    const ctx = await makeSecurityMockEnv()
    const ownerTok = await ctx.addSession('u-owner')
    const response = await app.request('/api/subscriptions/activate', {
      method: 'POST',
      headers: {
        cookie: `gofox_session=${ownerTok}`,
        'content-type': 'application/json',
      },
      // A zero client amount must not turn a paid plan into a free activation.
      body: JSON.stringify({ family: 'all-in-one', tier: 'prime', frequency: 'monthly', userCount: 2, amount: 0 }),
    }, ctx.env)

    expect(response.status).toBe(503)
    expect((await response.json() as { error: { code: string } }).error.code).toBe('PAYMENT_PROVIDER_NOT_CONFIGURED')
    expect(ctx.subscriptionWrites).toEqual([])
  })

  it('BUG-001: isolates public form reads/submissions by org_id and rejects ambiguous unscoped slugs', async () => {
    const ctx = await makeSecurityMockEnv()

    // Unscoped slug shared by two orgs must fail with 409 AMBIGUOUS_SLUG
    const ambigRes = await app.request('/api/public/forms/contact', {}, ctx.env)
    expect(ambigRes.status).toBe(409)

    // Scoped Org A & Org B reads succeed independently
    const getA = await app.request('/api/public/forms/org-a/contact', {}, ctx.env)
    expect(getA.status).toBe(200)
    const bodyA = (await getA.json()) as { form: { name: string } }
    expect(bodyA.form.name).toBe('Org A Contact')

    const getB = await app.request('/api/public/forms/org-b/contact', {}, ctx.env)
    expect(getB.status).toBe(200)
    const bodyB = (await getB.json()) as { form: { name: string } }
    expect(bodyB.form.name).toBe('Org B Contact')

    // Submit to Org B only updates Org B counters and records
    const subB = await app.request(
      '/api/public/forms/org-b/contact/submit',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'lead@clientb.com', first_name: 'Bob' }),
      },
      ctx.env,
    )
    expect(subB.status).toBe(201)
    expect(ctx.forms[0].submission_count).toBe(0)
    expect(ctx.forms[1].submission_count).toBe(1)
    expect(ctx.insertedLeads.every((l) => l.org_id === 'org-b')).toBe(true)
    expect(ctx.insertedSubmissions.every((s) => s.org_id === 'org-b')).toBe(true)
  })

  it('BUG-001: isolates public landing pages by org_id and rejects ambiguous unscoped slugs', async () => {
    const ctx = await makeSecurityMockEnv()

    const ambigPage = await app.request('/api/public/pages/promo', {}, ctx.env)
    expect(ambigPage.status).toBe(409)

    const pageA = await app.request('/api/public/pages/org-a/promo', {}, ctx.env)
    expect(pageA.status).toBe(200)
    const dataA = (await pageA.json()) as { page: { name: string }; form: { org_id: string } }
    expect(dataA.page.name).toBe('Org A Promo')
    expect(dataA.form.org_id).toBe('org-a')
    expect(ctx.pages[0].views).toBe(1)
    expect(ctx.pages[1].views).toBe(0)
  })

  it('SEC-02: blocks unauthenticated users and tenant owners from /api/platform/*, allowing only platform_admin', async () => {
    const ctx = await makeSecurityMockEnv()
    const ownerTok = await ctx.addSession('u-owner')
    const platTok = await ctx.addSession('u-platform')

    const unauth = await app.request('/api/platform/organizations', {}, ctx.env)
    expect(unauth.status).toBe(401)

    const ownerAttempt = await app.request(
      '/api/platform/organizations',
      { headers: { cookie: `gofox_session=${ownerTok}` } },
      ctx.env,
    )
    expect(ownerAttempt.status).toBe(403)

    const ownerLogin = await app.request('/api/platform/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'owner@orga.test', password: 'tenant-password' }),
    }, ctx.env)
    expect(ownerLogin.status).toBe(401)
    expect(ctx.platformAdminPromotions).toBe(0)

    const platAttempt = await app.request(
      '/api/platform/organizations',
      { headers: { cookie: `gofox_session=${platTok}` } },
      ctx.env,
    )
    expect(platAttempt.status).toBe(200)
  })

  it('scopes campaign aggregates and recipient search/pagination to the signed-in organization', async () => {
    const ctx = await makeSecurityMockEnv()
    const ownerTok = await ctx.addSession('u-owner')
    const headers = { cookie: `gofox_session=${ownerTok}` }

    const anonymous = await app.request('/api/campaigns/summary', {}, ctx.env)
    expect(anonymous.status).toBe(401)

    const summaryResponse = await app.request('/api/campaigns/summary', { headers }, ctx.env)
    expect(summaryResponse.status).toBe(200)
    expect(await summaryResponse.json()).toEqual({
      total_campaigns: 2,
      total_attempted: 7,
      total_opened: 3,
      total_completed: 1,
    })

    const recipientsResponse = await app.request(
      '/api/campaigns/campaign-a/recipients?status=accepted&q=alice&page=2&limit=1',
      { headers },
      ctx.env,
    )
    expect(recipientsResponse.status).toBe(200)
    expect(await recipientsResponse.json()).toEqual({
      data: [expect.objectContaining({ id: 'recipient-1', email: 'alice.a@example.com' })],
      total: 2,
      page: 2,
      limit: 1,
    })
  })

  it('validates and persists a manual call log under the signed-in organization and owner', async () => {
    const ctx = await makeSecurityMockEnv()
    const ownerTok = await ctx.addSession('u-owner')
    const headers = {
      cookie: `gofox_session=${ownerTok}`,
      'content-type': 'application/json',
    }

    const invalid = await app.request('/api/resources/calls', {
      method: 'POST',
      headers,
      body: JSON.stringify({ direction: 'outbound' }),
    }, ctx.env)
    expect(invalid.status).toBe(422)

    const created = await app.request('/api/resources/calls', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        number: '+14155550123',
        direction: 'outbound',
        started_at: '2026-12-16T10:30:00.000Z',
        duration: 75,
        outcome: 'Connected',
        notes: 'Follow up next week',
      }),
    }, ctx.env)

    expect(created.status).toBe(201)
    const payload = await created.json() as { record: Row }
    expect(payload.record).toMatchObject({
      org_id: 'org-a',
      owner_id: 'u-owner',
      number: '+14155550123',
      direction: 'outbound',
      started_at: '2026-12-16T10:30:00.000Z',
      duration: 75,
      outcome: 'Connected',
      notes: 'Follow up next week',
    })
    expect(ctx.insertedCallWrites).toHaveLength(1)
    expect(ctx.insertedCallWrites[0].sql).toContain('INSERT INTO calls')
  })

  it('SEC-05: enforces durable D1 rate limiting on public form submissions', async () => {
    const ctx = await makeSecurityMockEnv()
    for (let i = 0; i < 12; i++) {
      const ok = await app.request(
        '/api/public/forms/org-a/contact/submit',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' },
          body: JSON.stringify({ email: `u${i}@example.com` }),
        },
        ctx.env,
      )
      expect(ok.status).toBe(201)
    }
    const blocked = await app.request(
      '/api/public/forms/org-a/contact/submit',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' },
        body: JSON.stringify({ email: 'u13@example.com' }),
      },
      ctx.env,
    )
    expect(blocked.status).toBe(429)
  })

  it('SEC-05: fails closed with 503 if durable rate-limit storage is unavailable', async () => {
    const ctx = await makeSecurityMockEnv()
    ctx.setRateLimitStorageUnavailable(true)
    const response = await app.request(
      '/api/public/forms/org-a/contact/submit',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'lead@example.com' }),
      },
      ctx.env,
    )
    expect(response.status).toBe(503)
    expect(ctx.insertedLeads).toHaveLength(0)
  })

  it('runs scheduled workflow ticks for each active organization and prunes expired rate limits', async () => {
    const tickedOrganizations: string[] = []
    let prunedRateLimits = false
    const DB = {
      prepare: (sql: string) => {
        let bound: unknown[] = []
        const statement = {
          bind: (...args: unknown[]) => { bound = args; return statement },
          all: async <T>() => {
            if (sql.includes('SELECT id FROM orgs WHERE status')) {
              return { results: [{ id: 'org-a' }, { id: 'org-b' }] as T[] }
            }
            if (sql.includes('FROM workflow_runs WHERE org_id')) tickedOrganizations.push(String(bound[0]))
            return { results: [] as T[] }
          },
          first: async <T>() => null as T,
          run: async () => {
            if (sql.includes('DELETE FROM rate_limits')) prunedRateLimits = true
            return { success: true, meta: { changes: 0 } }
          },
        }
        return statement
      },
    }
    let scheduledWork: Promise<void> | undefined
    scheduled(
      { scheduledTime: Date.now(), cron: '* * * * *', noRetry() {} },
      { DB } as never,
      { waitUntil(promise: Promise<void>) { scheduledWork = promise } } as never,
    )
    await scheduledWork
    expect(tickedOrganizations).toEqual(['org-a', 'org-b'])
    expect(prunedRateLimits).toBe(true)
  })
})
