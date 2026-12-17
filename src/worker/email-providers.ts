import type { Env } from './db'
import { uid, nowIso } from './db'

export interface WebhookResult {
  ok: boolean
  processedCount: number
  ignoredCount: number
  errors: string[]
}

export interface NormalizedEmailEvent {
  provider: 'ses' | 'sendgrid' | 'mailgun' | 'resend' | 'generic'
  providerEventId?: string
  providerMessageId?: string
  recipientEmail: string
  eventType: 'sent' | 'delivered' | 'open' | 'click' | 'bounce' | 'soft_bounce' | 'hard_bounce' | 'unsubscribe' | 'complaint'
  timestamp: string
  targetUrl?: string
  bounceType?: 'hard' | 'soft'
  bounceReason?: string
  rawPayload: Record<string, unknown>
}

/**
 * Normalizes Amazon SES SNS Webhook notification
 */
export function normalizeSesEvent(payload: Record<string, unknown>): NormalizedEmailEvent[] {
  const events: NormalizedEmailEvent[] = []

  let messageObj = payload
  if (typeof payload.Message === 'string') {
    try {
      messageObj = JSON.parse(payload.Message)
    } catch {
      return events
    }
  }

  const notificationType = String(messageObj.notificationType || messageObj.eventType || '')
  const mail = (messageObj.mail as Record<string, unknown>) || {}
  const providerMessageId = String(mail.messageId || '')
  const timestamp = String(mail.timestamp || nowIso())

  if (notificationType === 'Delivery') {
    const delivery = (messageObj.delivery as Record<string, unknown>) || {}
    const recipients = (delivery.recipients as string[]) || (mail.destination as string[]) || []
    for (const email of recipients) {
      events.push({
        provider: 'ses',
        providerMessageId,
        recipientEmail: email.toLowerCase().trim(),
        eventType: 'delivered',
        timestamp: String(delivery.timestamp || timestamp),
        rawPayload: messageObj,
      })
    }
  } else if (notificationType === 'Bounce') {
    const bounce = (messageObj.bounce as Record<string, unknown>) || {}
    const isHard = String(bounce.bounceType || '').toLowerCase() === 'permanent'
    const bouncedRecipients = (bounce.bouncedRecipients as Record<string, unknown>[]) || []
    for (const r of bouncedRecipients) {
      const email = String(r.emailAddress || '').toLowerCase().trim()
      events.push({
        provider: 'ses',
        providerMessageId,
        recipientEmail: email,
        eventType: isHard ? 'hard_bounce' : 'soft_bounce',
        bounceType: isHard ? 'hard' : 'soft',
        bounceReason: String(r.diagnosticCode || bounce.bounceSubType || 'SES Delivery Failure'),
        timestamp: String(bounce.timestamp || timestamp),
        rawPayload: messageObj,
      })
    }
  } else if (notificationType === 'Complaint') {
    const complaint = (messageObj.complaint as Record<string, unknown>) || {}
    const complainedRecipients = (complaint.complainedRecipients as Record<string, unknown>[]) || []
    for (const r of complainedRecipients) {
      const email = String(r.emailAddress || '').toLowerCase().trim()
      events.push({
        provider: 'ses',
        providerMessageId,
        recipientEmail: email,
        eventType: 'complaint',
        timestamp: String(complaint.timestamp || timestamp),
        rawPayload: messageObj,
      })
    }
  } else if (notificationType === 'Open') {
    const open = (messageObj.open as Record<string, unknown>) || {}
    const recipients = (mail.destination as string[]) || []
    for (const email of recipients) {
      events.push({
        provider: 'ses',
        providerMessageId,
        recipientEmail: email.toLowerCase().trim(),
        eventType: 'open',
        timestamp: String(open.timestamp || timestamp),
        rawPayload: messageObj,
      })
    }
  } else if (notificationType === 'Click') {
    const click = (messageObj.click as Record<string, unknown>) || {}
    const recipients = (mail.destination as string[]) || []
    for (const email of recipients) {
      events.push({
        provider: 'ses',
        providerMessageId,
        recipientEmail: email.toLowerCase().trim(),
        eventType: 'click',
        targetUrl: String(click.link || ''),
        timestamp: String(click.timestamp || timestamp),
        rawPayload: messageObj,
      })
    }
  }

  return events
}

/**
 * Normalizes SendGrid Event Webhook
 */
export function normalizeSendGridEvents(items: unknown[]): NormalizedEmailEvent[] {
  const events: NormalizedEmailEvent[] = []
  if (!Array.isArray(items)) return events

  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    const email = String(row.email || '').toLowerCase().trim()
    if (!email) continue

    const eventName = String(row.event || '').toLowerCase()
    const providerMessageId = String(row.sg_message_id || '').split('.')[0]
    const ts = row.timestamp ? new Date(Number(row.timestamp) * 1000).toISOString() : nowIso()

    let eventType: NormalizedEmailEvent['eventType'] | null = null
    let bounceType: 'hard' | 'soft' | undefined = undefined

    if (eventName === 'delivered') eventType = 'delivered'
    else if (eventName === 'open') eventType = 'open'
    else if (eventName === 'click') eventType = 'click'
    else if (eventName === 'bounce') {
      const type = String(row.type || '').toLowerCase()
      const isHard = type === 'bounce' || type === 'blocked'
      eventType = isHard ? 'hard_bounce' : 'soft_bounce'
      bounceType = isHard ? 'hard' : 'soft'
    } else if (eventName === 'dropped') {
      eventType = 'hard_bounce'
      bounceType = 'hard'
    } else if (eventName === 'spamreport') eventType = 'complaint'
    else if (eventName === 'unsubscribe') eventType = 'unsubscribe'

    if (eventType) {
      events.push({
        provider: 'sendgrid',
        providerEventId: String(row.sg_event_id || ''),
        providerMessageId,
        recipientEmail: email,
        eventType,
        bounceType,
        bounceReason: row.reason ? String(row.reason) : undefined,
        targetUrl: row.url ? String(row.url) : undefined,
        timestamp: ts,
        rawPayload: row,
      })
    }
  }

  return events
}

/**
 * Normalizes Mailgun Webhooks
 */
export function normalizeMailgunEvent(payload: Record<string, unknown>): NormalizedEmailEvent[] {
  const events: NormalizedEmailEvent[] = []
  const data = (payload['event-data'] as Record<string, unknown>) || payload
  const eventName = String(data.event || '').toLowerCase()
  const recipient = String(data.recipient || '').toLowerCase().trim()
  const messageObj = (data.message as Record<string, unknown>) || {}
  const headers = (messageObj.headers as Record<string, unknown>) || {}
  const providerMessageId = String(headers['message-id'] || data.id || '')
  const ts = data.timestamp ? new Date(Number(data.timestamp) * 1000).toISOString() : nowIso()

  let eventType: NormalizedEmailEvent['eventType'] | null = null
  let bounceType: 'hard' | 'soft' | undefined = undefined
  let bounceReason: string | undefined = undefined

  if (eventName === 'delivered') eventType = 'delivered'
  else if (eventName === 'opened') eventType = 'open'
  else if (eventName === 'clicked') eventType = 'click'
  else if (eventName === 'failed') {
    const severity = String(data.severity || '').toLowerCase()
    const isHard = severity === 'permanent'
    eventType = isHard ? 'hard_bounce' : 'soft_bounce'
    bounceType = isHard ? 'hard' : 'soft'
    const delStatus = (data['delivery-status'] as Record<string, unknown>) || {}
    bounceReason = String(delStatus.message || delStatus.description || 'Mailgun delivery failure')
  } else if (eventName === 'unsubscribed') eventType = 'unsubscribe'
  else if (eventName === 'complained') eventType = 'complaint'

  if (eventType && recipient) {
    events.push({
      provider: 'mailgun',
      providerEventId: String(data.id || ''),
      providerMessageId,
      recipientEmail: recipient,
      eventType,
      bounceType,
      bounceReason,
      targetUrl: data.url ? String(data.url) : undefined,
      timestamp: ts,
      rawPayload: payload,
    })
  }

  return events
}

/**
 * Normalizes Resend Webhooks
 */
export function normalizeResendEvent(payload: Record<string, unknown>): NormalizedEmailEvent[] {
  const events: NormalizedEmailEvent[] = []
  const eventTypeRaw = String(payload.type || '').toLowerCase()
  const data = (payload.data as Record<string, unknown>) || {}
  const recipient = Array.isArray(data.to) ? String(data.to[0] || '').toLowerCase().trim() : String(data.to || '').toLowerCase().trim()
  const providerMessageId = String(data.email_id || '')
  const ts = String(data.created_at || payload.created_at || nowIso())

  let eventType: NormalizedEmailEvent['eventType'] | null = null
  let bounceType: 'hard' | 'soft' | undefined = undefined
  let bounceReason: string | undefined = undefined

  if (eventTypeRaw === 'email.delivered') eventType = 'delivered'
  else if (eventTypeRaw === 'email.opened') eventType = 'open'
  else if (eventTypeRaw === 'email.clicked') eventType = 'click'
  else if (eventTypeRaw === 'email.bounced') {
    eventType = 'hard_bounce'
    bounceType = 'hard'
    const b = (data.bounce as Record<string, unknown>) || {}
    bounceReason = String(b.message || 'Resend bounce')
  } else if (eventTypeRaw === 'email.complained') eventType = 'complaint'

  if (eventType && recipient) {
    events.push({
      provider: 'resend',
      providerMessageId,
      recipientEmail: recipient,
      eventType,
      bounceType,
      bounceReason,
      timestamp: ts,
      rawPayload: payload,
    })
  }

  return events
}

/**
 * Ingests, deduplicates, and persists webhook events from any supported provider
 */
export async function processProviderWebhook(
  env: Env,
  provider: string,
  rawPayload: unknown,
): Promise<WebhookResult> {
  const normalizedProvider = provider.toLowerCase().trim()
  let events: NormalizedEmailEvent[] = []

  if (normalizedProvider === 'ses') {
    events = normalizeSesEvent((rawPayload as Record<string, unknown>) || {})
  } else if (normalizedProvider === 'sendgrid') {
    events = normalizeSendGridEvents(Array.isArray(rawPayload) ? rawPayload : [rawPayload])
  } else if (normalizedProvider === 'mailgun') {
    events = normalizeMailgunEvent((rawPayload as Record<string, unknown>) || {})
  } else if (normalizedProvider === 'resend') {
    events = normalizeResendEvent((rawPayload as Record<string, unknown>) || {})
  }

  let processedCount = 0
  let ignoredCount = 0
  const errors: string[] = []

  for (const ev of events) {
    try {
      // 1. Audit log raw webhook event
      const webhookLogId = uid()
      await env.DB.prepare(
        `INSERT INTO email_webhook_logs (id, provider, event_id, event_type, payload, processing_status, received_at, processed_at)
         VALUES (?, ?, ?, ?, ?, 'processed', ?, ?)`,
      )
        .bind(
          webhookLogId,
          ev.provider,
          ev.providerEventId || ev.providerMessageId || null,
          ev.eventType,
          JSON.stringify(ev.rawPayload).slice(0, 4000),
          nowIso(),
          nowIso(),
        )
        .run()

      // 2. Find matching campaign_recipients by providerMessageId or email
      type RecipientRow = {
        id: string
        org_id: string
        campaign_id: string
        contact_id: string | null
        email: string
        status: string
        delivered_at: string | null
        opened_at: string | null
        clicked_at: string | null
      }
      let recipientRow: RecipientRow | null = null

      if (ev.providerMessageId) {
        recipientRow = await env.DB.prepare(
          `SELECT r.id, r.org_id, r.campaign_id, r.contact_id, r.email, r.status, r.delivered_at, r.opened_at, r.clicked_at
           FROM campaign_recipients r
           WHERE r.provider_message_id = ? LIMIT 1`,
        )
          .bind(ev.providerMessageId)
          .first<RecipientRow>()
      }

      if (!recipientRow && ev.recipientEmail) {
        recipientRow = await env.DB.prepare(
          `SELECT r.id, r.org_id, r.campaign_id, r.contact_id, r.email, r.status, r.delivered_at, r.opened_at, r.clicked_at
           FROM campaign_recipients r
           WHERE LOWER(r.email) = ?
           ORDER BY r.created_at DESC LIMIT 1`,
        )
          .bind(ev.recipientEmail)
          .first<RecipientRow>()
      }

      if (!recipientRow) {
        ignoredCount++
        continue
      }

      const orgId = recipientRow.org_id
      const campaignId = recipientRow.campaign_id
      const recipientId = recipientRow.id
      const contactId = recipientRow.contact_id
      const eventTimestamp = ev.timestamp || nowIso()

      // 3. Deduplication check in email_tracking_events
      if (ev.providerEventId) {
        const existing = await env.DB.prepare(
          `SELECT 1 FROM email_tracking_events WHERE provider_event_id = ? LIMIT 1`,
        )
          .bind(ev.providerEventId)
          .first()
        if (existing) {
          ignoredCount++
          continue
        }
      }

      // 4. Insert tracking event
      await env.DB.prepare(
        `INSERT INTO email_tracking_events (
           id, org_id, campaign_id, recipient_id, contact_id, event_type,
           provider, provider_message_id, provider_event_id, target_url,
           bounce_code, bounce_reason, event_timestamp, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          uid(),
          orgId,
          campaignId,
          recipientId,
          contactId,
          ev.eventType,
          ev.provider,
          ev.providerMessageId || null,
          ev.providerEventId || null,
          ev.targetUrl || null,
          ev.bounceType || null,
          ev.bounceReason || null,
          eventTimestamp,
          nowIso(),
        )
        .run()

      // 5. Update recipient and campaign records according to event type
      if (ev.eventType === 'delivered') {
        const wasDelivered = Boolean(recipientRow.delivered_at)
        await env.DB.prepare(
          `UPDATE campaign_recipients
           SET status = CASE WHEN status IN ('opened', 'clicked') THEN status ELSE 'delivered' END,
               delivered_at = COALESCE(delivered_at, ?)
           WHERE id = ?`,
        )
          .bind(eventTimestamp, recipientId)
          .run()

        if (!wasDelivered && campaignId) {
          await env.DB.prepare(
            `UPDATE campaigns SET delivered = delivered + 1, updated_at = ? WHERE id = ? AND org_id = ?`,
          )
            .bind(nowIso(), campaignId, orgId)
            .run()
        }
      } else if (ev.eventType === 'open') {
        const wasOpened = Boolean(recipientRow.opened_at)
        await env.DB.prepare(
          `UPDATE campaign_recipients
           SET status = CASE WHEN status = 'clicked' THEN 'clicked' ELSE 'opened' END,
               opened_at = COALESCE(opened_at, ?),
               open_count = open_count + 1
           WHERE id = ?`,
        )
          .bind(eventTimestamp, recipientId)
          .run()

        if (!wasOpened && campaignId) {
          await env.DB.prepare(
            `UPDATE campaigns SET opened = opened + 1, updated_at = ? WHERE id = ? AND org_id = ?`,
          )
            .bind(nowIso(), campaignId, orgId)
            .run()
        }
      } else if (ev.eventType === 'click') {
        const wasClicked = Boolean(recipientRow.clicked_at)
        await env.DB.prepare(
          `UPDATE campaign_recipients
           SET status = 'clicked',
               clicked_at = COALESCE(clicked_at, ?),
               opened_at = COALESCE(opened_at, ?),
               click_count = click_count + 1
           WHERE id = ?`,
        )
          .bind(eventTimestamp, eventTimestamp, recipientId)
          .run()

        if (!wasClicked && campaignId) {
          await env.DB.prepare(
            `UPDATE campaigns SET clicked = clicked + 1, updated_at = ? WHERE id = ? AND org_id = ?`,
          )
            .bind(nowIso(), campaignId, orgId)
            .run()
        }
      } else if (ev.eventType === 'hard_bounce' || ev.eventType === 'soft_bounce' || ev.eventType === 'bounce') {
        const isHard = ev.eventType === 'hard_bounce' || ev.bounceType === 'hard'
        await env.DB.prepare(
          `UPDATE campaign_recipients
           SET status = 'bounced',
               bounce_type = ?,
               bounce_reason = ?
           WHERE id = ?`,
        )
          .bind(isHard ? 'hard' : 'soft', ev.bounceReason || 'Provider bounce', recipientId)
          .run()

        if (campaignId) {
          await env.DB.prepare(
            `UPDATE campaigns
             SET bounced = bounced + 1,
                 hard_bounced = hard_bounced + ?,
                 soft_bounced = soft_bounced + ?,
                 updated_at = ?
             WHERE id = ? AND org_id = ?`,
          )
            .bind(isHard ? 1 : 0, isHard ? 0 : 1, nowIso(), campaignId, orgId)
            .run()
        }

        // Hard bounce automatically adds to email_unsubscribes suppression and sets contact email_opt_out = 1
        if (isHard) {
          await env.DB.prepare(
            `INSERT INTO email_unsubscribes (id, org_id, contact_id, email_address, campaign_id, reason, source, unsubscribed_at)
             VALUES (?, ?, ?, ?, ?, ?, 'bounce', ?)
             ON CONFLICT(org_id, email_address) DO UPDATE SET reason = excluded.reason`,
          )
            .bind(uid(), orgId, contactId, ev.recipientEmail, campaignId, ev.bounceReason || 'Hard bounce suppression', nowIso())
            .run()

          if (contactId) {
            await env.DB.prepare(
              `UPDATE contacts SET email_opt_out = 1, updated_at = ? WHERE id = ? AND org_id = ?`,
            )
              .bind(nowIso(), contactId, orgId)
              .run()
          }
        }
      } else if (ev.eventType === 'complaint' || ev.eventType === 'unsubscribe') {
        const isComplaint = ev.eventType === 'complaint'
        await env.DB.prepare(
          `UPDATE campaign_recipients SET unsubscribed_at = ? WHERE id = ?`,
        )
          .bind(eventTimestamp, recipientId)
          .run()

        if (campaignId) {
          await env.DB.prepare(
            `UPDATE campaigns
             SET unsubscribed = unsubscribed + 1,
                 spam_complaints = spam_complaints + ?,
                 updated_at = ?
             WHERE id = ? AND org_id = ?`,
          )
            .bind(isComplaint ? 1 : 0, nowIso(), campaignId, orgId)
            .run()
        }

        // Add to suppression list
        await env.DB.prepare(
          `INSERT INTO email_unsubscribes (id, org_id, contact_id, email_address, campaign_id, reason, source, unsubscribed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(org_id, email_address) DO UPDATE SET reason = excluded.reason`,
        )
          .bind(
            uid(),
            orgId,
            contactId,
            ev.recipientEmail,
            campaignId,
            isComplaint ? 'Spam complaint suppression' : 'Unsubscribed via provider',
            isComplaint ? 'complaint' : 'webhook',
            nowIso(),
          )
          .run()

        if (contactId) {
          await env.DB.prepare(
            `UPDATE contacts SET email_opt_out = 1, updated_at = ? WHERE id = ? AND org_id = ?`,
          )
            .bind(nowIso(), contactId, orgId)
            .run()
        }
      }

      processedCount++
    } catch (err: any) {
      console.error('Error processing normalized webhook event:', err)
      errors.push(err?.message || 'Processing error')
    }
  }

  return { ok: errors.length === 0, processedCount, ignoredCount, errors }
}
