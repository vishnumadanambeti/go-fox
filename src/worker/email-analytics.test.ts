import { describe, expect, it } from 'vitest'
import {
  computeEmailAnalyticsOverview,
  computeCampaignEmailAnalytics,
  getContactEmailActivity,
} from './email-analytics'
import {
  isBotUserAgent,
  validateRedirectUrl,
  handleOpenTracking,
  handleClickTracking,
  handleUnsubscribe,
} from './email-tracking'
import {
  normalizeSesEvent,
  normalizeSendGridEvents,
  normalizeMailgunEvent,
  normalizeResendEvent,
  processProviderWebhook,
} from './email-providers'
import type { Env } from './db'

describe('Email Analytics — Mathematical Accuracy & Benchmark Fixtures', () => {
  it('correctly calculates Delivery Rate, Open Rate, CTR, and Bounce Rate matching QA benchmark fixtures', async () => {
    // Benchmark QA test fixture values:
    // Sent = 100, Delivered = 90, Unique Opens = 45, Total Opens = 70, Unique Clickers = 18, Total Clicks = 30, Bounced = 10
    const mockDb = {
      prepare: (sql: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => {
            if (sql.includes('total_attempted')) {
              return {
                total_attempted: 100,
                total_sent: 100,
                failed_sending: 0,
                total_delivered: 90,
                pending_deliveries: 0,
                unique_opens: 45,
                unique_clickers: 18,
                total_bounced: 10,
                hard_bounces: 6,
                soft_bounces: 4,
                unsubscribed_count: 2,
              } as T
            }
            if (sql.includes('prevStartIso') || (sql.includes('campaign_recipients r') && !sql.includes('total_attempted'))) {
              return {
                total_sent: 80,
                total_delivered: 75,
                unique_opens: 30,
                unique_clickers: 10,
                total_bounced: 5,
              } as T
            }
            if (sql.includes('total_opens')) {
              return {
                total_opens: 70,
                bot_opens: 5,
                total_clicks: 30,
                bot_clicks: 2,
                spam_complaints: 0,
              } as T
            }
            if (sql.includes('processing_emails')) {
              return {
                queued_campaigns: 0,
                processing_emails: 0,
              } as T
            }
            return {} as T
          },
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => ({ meta: { changes: 1 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const analytics = await computeEmailAnalyticsOverview(mockEnv, 'org_test_123', '30d')

    // 1. Sent Card Verification
    expect(analytics.cards.sent.total_sent).toBe(100)
    expect(analytics.cards.sent.total_attempted).toBe(100)

    // 2. Delivered Rate: (90 / 100) * 100 = 90%
    expect(analytics.cards.delivered.total_delivered).toBe(90)
    expect(analytics.cards.delivered.delivered_rate).toBe(90)

    // 3. Open Rate: (Unique Opens / Delivered) * 100 = (45 / 90) * 100 = 50%
    expect(analytics.cards.opened.unique_opens).toBe(45)
    expect(analytics.cards.opened.total_opens).toBe(70)
    expect(analytics.cards.opened.repeat_opens).toBe(25) // 70 - 45 = 25
    expect(analytics.cards.opened.open_rate).toBe(50)

    // 4. CTR (Click-Through Rate): (Unique Clickers / Delivered) * 100 = (18 / 90) * 100 = 20%
    expect(analytics.cards.clicked.unique_clickers).toBe(18)
    expect(analytics.cards.clicked.total_clicks).toBe(30)
    expect(analytics.cards.clicked.click_through_rate).toBe(20)

    // 5. Bounce Rate: (Bounced / Sent) * 100 = (10 / 100) * 100 = 10%
    expect(analytics.cards.bounced.total_bounced).toBe(10)
    expect(analytics.cards.bounced.hard_bounces).toBe(6)
    expect(analytics.cards.bounced.soft_bounces).toBe(4)
    expect(analytics.cards.bounced.bounce_rate).toBe(10)
  })

  it('safely handles zero records without dividing by zero or producing NaN', async () => {
    const mockDb = {
      prepare: () => ({
        bind: () => ({
          first: async <T>() => ({} as T),
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => ({ meta: { changes: 0 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const analytics = await computeEmailAnalyticsOverview(mockEnv, 'org_empty', '30d')

    expect(analytics.cards.sent.total_sent).toBe(0)
    expect(analytics.cards.delivered.delivered_rate).toBe(0)
    expect(analytics.cards.opened.open_rate).toBe(0)
    expect(analytics.cards.clicked.click_through_rate).toBe(0)
    expect(analytics.cards.bounced.bounce_rate).toBe(0)
    expect(Number.isNaN(analytics.cards.delivered.delivered_rate)).toBe(false)
  })
})

describe('Email Tracking Engine — Security & Validation', () => {
  it('validates destination redirect URLs and prevents open redirect attacks', () => {
    // Valid external and internal links
    expect(validateRedirectUrl('https://example.com/pricing')).toBe('https://example.com/pricing')
    expect(validateRedirectUrl('http://test.org/demo')).toBe('http://test.org/demo')
    expect(validateRedirectUrl('/products')).toBe('/products')

    // Open redirect & XSS exploits must safely fallback to '/'
    expect(validateRedirectUrl('javascript:alert(1)')).toBe('/')
    expect(validateRedirectUrl('data:text/html,<script>alert(1)</script>')).toBe('/')
    expect(validateRedirectUrl('//evil.com/phish')).toBe('/')
    expect(validateRedirectUrl('\\evil.com')).toBe('/')
    expect(validateRedirectUrl('')).toBe('/')
  })

  it('identifies bot crawlers and privacy proxies accurately', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; GoogleImageProxy)')).toBe(true)
    expect(isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 AppleMailPrivacy')).toBe(true)
    expect(isBotUserAgent('Twitterbot/1.0')).toBe(true)
    expect(isBotUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36')).toBe(false)
  })

  it('handles open tracking pixel deduplication', async () => {
    let updateRecipientStatus = ''
    let campaignOpensIncremented = false

    const mockDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          first: async <T>() => {
            if (sql.includes('SELECT r.id, r.org_id')) {
              return {
                id: 'rec_1',
                org_id: 'org_1',
                campaign_id: 'camp_1',
                contact_id: 'contact_1',
                email: 'user@example.com',
                status: 'delivered',
                opened_at: null,
                open_count: 0,
              } as T
            }
            return null as T
          },
          run: async () => {
            if (sql.includes('UPDATE campaign_recipients')) {
              updateRecipientStatus = 'opened'
            }
            if (sql.includes('UPDATE campaigns SET opened = opened + 1')) {
              campaignOpensIncremented = true
            }
            return { meta: { changes: 1 } }
          },
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const res = await handleOpenTracking(mockEnv, 'rec_1', { userAgent: 'Chrome' })

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/gif')
    expect(updateRecipientStatus).toBe('opened')
    expect(campaignOpensIncremented).toBe(true)
  })

  it('enforces organization-level unsubscribe and contact suppression', async () => {
    let suppressedEmail = ''
    let contactOptOutUpdated = false

    const mockDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          first: async <T>() => {
            if (sql.includes('SELECT r.id, r.org_id')) {
              return {
                id: 'rec_unsub',
                org_id: 'org_1',
                campaign_id: 'camp_1',
                contact_id: 'contact_99',
                email: 'unsubscribe.me@example.com',
              } as T
            }
            return null as T
          },
          run: async () => {
            if (sql.includes('INSERT INTO email_unsubscribes')) {
              suppressedEmail = String(args[3])
            }
            if (sql.includes('UPDATE contacts SET email_opt_out = 1')) {
              contactOptOutUpdated = true
            }
            return { meta: { changes: 1 } }
          },
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const result = await handleUnsubscribe(mockEnv, 'rec_unsub', 'User requested opt-out')

    expect(result.ok).toBe(true)
    expect(suppressedEmail).toBe('unsubscribe.me@example.com')
    expect(contactOptOutUpdated).toBe(true)
  })
})

describe('Multi-Provider Webhook Ingestion & Normalization', () => {
  it('normalizes Amazon SES Delivery and Bounce notifications', () => {
    const sesDelivery = {
      notificationType: 'Delivery',
      mail: {
        messageId: 'ses-msg-12345',
        destination: ['buyer@enterprise.com'],
        timestamp: '2026-11-25T10:00:00Z',
      },
      delivery: {
        recipients: ['buyer@enterprise.com'],
        timestamp: '2026-11-25T10:00:02Z',
      },
    }

    const events = normalizeSesEvent(sesDelivery)
    expect(events.length).toBe(1)
    expect(events[0].provider).toBe('ses')
    expect(events[0].eventType).toBe('delivered')
    expect(events[0].recipientEmail).toBe('buyer@enterprise.com')
    expect(events[0].providerMessageId).toBe('ses-msg-12345')

    const sesBounce = {
      notificationType: 'Bounce',
      mail: { messageId: 'ses-msg-bounce', timestamp: '2026-11-25T10:05:00Z' },
      bounce: {
        bounceType: 'Permanent',
        bounceSubType: 'General',
        bouncedRecipients: [{ emailAddress: 'bad-email@invalid.org', diagnosticCode: '550 5.1.1 User unknown' }],
        timestamp: '2026-11-25T10:05:01Z',
      },
    }

    const bounceEvents = normalizeSesEvent(sesBounce)
    expect(bounceEvents.length).toBe(1)
    expect(bounceEvents[0].eventType).toBe('hard_bounce')
    expect(bounceEvents[0].bounceType).toBe('hard')
    expect(bounceEvents[0].recipientEmail).toBe('bad-email@invalid.org')
  })

  it('normalizes SendGrid event webhook batches', () => {
    const sendgridBatch = [
      {
        event: 'delivered',
        email: 'sg.lead@test.com',
        sg_message_id: 'sg_msg_101.filter0',
        timestamp: 1764064800,
      },
      {
        event: 'click',
        email: 'sg.lead@test.com',
        url: 'https://gofox.io/pricing',
        sg_message_id: 'sg_msg_101.filter0',
        timestamp: 1764064900,
      },
      {
        event: 'bounce',
        type: 'blocked',
        email: 'blocked@test.com',
        reason: '550 Policy rejection',
        sg_message_id: 'sg_msg_102.filter0',
        timestamp: 1764064950,
      },
    ]

    const events = normalizeSendGridEvents(sendgridBatch)
    expect(events.length).toBe(3)
    expect(events[0].eventType).toBe('delivered')
    expect(events[1].eventType).toBe('click')
    expect(events[1].targetUrl).toBe('https://gofox.io/pricing')
    expect(events[2].eventType).toBe('hard_bounce')
  })

  it('normalizes Mailgun and Resend webhooks', () => {
    const mailgunPayload = {
      'event-data': {
        event: 'failed',
        severity: 'permanent',
        recipient: 'mg.invalid@test.com',
        message: { headers: { 'message-id': 'mg_msg_777' } },
        timestamp: 1764065000,
        'delivery-status': { message: '550 Mailbox not found' },
      },
    }
    const mgEvents = normalizeMailgunEvent(mailgunPayload)
    expect(mgEvents.length).toBe(1)
    expect(mgEvents[0].provider).toBe('mailgun')
    expect(mgEvents[0].eventType).toBe('hard_bounce')
    expect(mgEvents[0].recipientEmail).toBe('mg.invalid@test.com')

    const resendPayload = {
      type: 'email.delivered',
      data: {
        email_id: 'resend_msg_888',
        to: ['client@resend.dev'],
        created_at: '2026-11-25T11:00:00Z',
      },
    }
    const resendEvents = normalizeResendEvent(resendPayload)
    expect(resendEvents.length).toBe(1)
    expect(resendEvents[0].provider).toBe('resend')
    expect(resendEvents[0].eventType).toBe('delivered')
    expect(resendEvents[0].recipientEmail).toBe('client@resend.dev')
  })

  it('processes webhook and updates recipient status and suppresses hard bounces', async () => {
    let insertedTrackingEvent = false
    let insertedUnsubscribe = false

    const mockDb = {
      prepare: (sql: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => {
            if (sql.includes('SELECT r.id, r.org_id')) {
              return {
                id: 'rec_wh_1',
                org_id: 'org_1',
                campaign_id: 'camp_1',
                contact_id: 'contact_1',
                email: 'bounced.prospect@target.com',
                status: 'sent',
                delivered_at: null,
                opened_at: null,
                clicked_at: null,
              } as T
            }
            return null as T
          },
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => {
            if (sql.includes('INSERT INTO email_tracking_events')) {
              insertedTrackingEvent = true
            }
            if (sql.includes('INSERT INTO email_unsubscribes')) {
              insertedUnsubscribe = true
            }
            return { meta: { changes: 1 } }
          },
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const sesHardBounce = {
      notificationType: 'Bounce',
      mail: { messageId: 'ses-wh-bounce-99', timestamp: '2026-11-25T12:00:00Z' },
      bounce: {
        bounceType: 'Permanent',
        bouncedRecipients: [{ emailAddress: 'bounced.prospect@target.com', diagnosticCode: '550 Recipient rejected' }],
      },
    }

    const result = await processProviderWebhook(mockEnv, 'ses', sesHardBounce)
    expect(result.ok).toBe(true)
    expect(result.processedCount).toBe(1)
    expect(insertedTrackingEvent).toBe(true)
    expect(insertedUnsubscribe).toBe(true)
  })
})

describe('Contact 360 & Campaign Analytics Integration', () => {
  it('computes campaign-level analytics with open rate, CTR and bounce rate', async () => {
    const mockDb = {
      prepare: (sql: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => {
            if (sql.includes('SELECT * FROM campaigns')) {
              return {
                id: 'camp_1',
                name: 'Enterprise Product Launch',
                subject: 'Introducing GoFox 2.0',
                status: 'sent',
                channel: 'email',
                created_at: '2026-11-25T00:00:00Z',
                sent_at: '2026-11-25T01:00:00Z',
              } as T
            }
            if (sql.includes('COUNT(*) AS audience_size')) {
              return {
                audience_size: 500,
                sent: 490,
                delivered: 480,
                unique_opens: 240,
                unique_clickers: 96,
                bounced: 10,
                hard_bounces: 8,
                soft_bounces: 2,
                failed: 10,
                unsubscribed: 4,
              } as T
            }
            return {} as T
          },
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => ({ meta: { changes: 0 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const campAnalytics = await computeCampaignEmailAnalytics(mockEnv, 'org_1', 'camp_1')

    expect(campAnalytics).not.toBeNull()
    expect(campAnalytics?.campaign.sent).toBe(490)
    expect(campAnalytics?.campaign.delivered).toBe(480)
    expect(campAnalytics?.campaign.delivery_rate).toBe(98) // (480 / 490) * 100 = 97.95 -> 98%
    expect(campAnalytics?.campaign.open_rate).toBe(50) // (240 / 480) * 100 = 50%
    expect(campAnalytics?.campaign.click_rate).toBe(20) // (96 / 480) * 100 = 20%
    expect(campAnalytics?.campaign.ctor).toBe(40) // (96 / 240) * 100 = 40%
    expect(campAnalytics?.campaign.bounced).toBe(10)
  })

  it('retrieves contact 360 email activity and suppression status', async () => {
    const mockDb = {
      prepare: (sql: string) => ({
        bind: (..._args: unknown[]) => ({
          first: async <T>() => {
            if (sql.includes('SELECT id, email, first_name, last_name, email_opt_out FROM contacts')) {
              return {
                id: 'contact_42',
                email: 'elena@vanguard.example.com',
                first_name: 'Elena',
                last_name: 'Rostova',
                email_opt_out: 0,
              } as T
            }
            if (sql.includes('COUNT(*) AS campaigns_received')) {
              return {
                campaigns_received: 8,
                delivered: 8,
                opens: 14,
                clicks: 5,
                bounces: 0,
                last_opened_at: '2026-11-25T14:30:00Z',
                last_clicked_at: '2026-11-25T14:35:00Z',
              } as T
            }
            return {} as T
          },
          all: async <T>() => ({ results: [] as T[] }),
          run: async () => ({ meta: { changes: 0 } }),
        }),
      }),
    }

    const mockEnv = { DB: mockDb } as unknown as Env
    const contactActivity = await getContactEmailActivity(mockEnv, 'org_1', 'contact_42')

    expect(contactActivity.contactId).toBe('contact_42')
    expect(contactActivity.email).toBe('elena@vanguard.example.com')
    expect(contactActivity.isOptedOut).toBe(false)
    expect(contactActivity.stats.campaignsReceived).toBe(8)
    expect(contactActivity.stats.delivered).toBe(8)
    expect(contactActivity.stats.opens).toBe(14)
    expect(contactActivity.stats.clicks).toBe(5)
    expect(contactActivity.stats.lastOpenedAt).toBe('2026-11-25T14:30:00Z')
  })
})
