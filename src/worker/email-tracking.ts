import type { Env } from './db'
import { uid, nowIso } from './db'

export const TRANSPARENT_GIF = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00,
  0x00, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x21, 0xf9, 0x04, 0x01, 0x00,
  0x00, 0x00, 0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00,
  0x00, 0x02, 0x02, 0x44, 0x01, 0x00, 0x3b,
])

export interface TrackingReqInfo {
  ip?: string
  userAgent?: string
}

/**
 * Checks whether user agent indicates an automated crawler, link preview bot, or privacy proxy
 */
export function isBotUserAgent(userAgent?: string): boolean {
  if (!userAgent) return false
  const ua = userAgent.toLowerCase()
  return (
    ua.includes('bot') ||
    ua.includes('spider') ||
    ua.includes('crawler') ||
    ua.includes('facebookexternalhit') ||
    ua.includes('slackbot') ||
    ua.includes('twitterbot') ||
    ua.includes('whatsapp') ||
    ua.includes('preview') ||
    ua.includes('googleimageproxy') ||
    ua.includes('applemailprivacy')
  )
}

/**
 * Validates target destination URL to prevent open redirect vulnerabilities
 */
export function validateRedirectUrl(urlStr: string): string {
  if (!urlStr) return '/'
  const trimmed = urlStr.trim()
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed
    }
  } catch {
    // Relative URL within origin
    if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
      return trimmed
    }
  }
  return '/'
}

/**
 * Handles Open Tracking Pixel
 * Records tracking event, updates recipient opened_at and campaign opens count
 */
export async function handleOpenTracking(
  env: Env,
  trackingIdentifier: string,
  reqInfo: TrackingReqInfo = {},
): Promise<Response> {
  const now = nowIso()
  const isBot = isBotUserAgent(reqInfo.userAgent) ? 1 : 0

  try {
    // Find recipient by tracking_id or id
    const recipient = await env.DB.prepare(
      `SELECT r.id, r.org_id, r.campaign_id, r.contact_id, r.email, r.status, r.opened_at, r.open_count
       FROM campaign_recipients r
       WHERE r.tracking_id = ? OR r.id = ? LIMIT 1`,
    )
      .bind(trackingIdentifier, trackingIdentifier)
      .first<{
        id: string
        org_id: string
        campaign_id: string
        contact_id: string | null
        email: string
        status: string
        opened_at: string | null
        open_count: number | null
      }>()

    if (recipient) {
      const isFirstOpen = !recipient.opened_at && recipient.status !== 'opened' && recipient.status !== 'clicked'
      const newOpenCount = Number(recipient.open_count || 0) + 1

      // Insert audit tracking event
      await env.DB.prepare(
        `INSERT INTO email_tracking_events (
           id, org_id, campaign_id, recipient_id, contact_id, event_type,
           tracking_id, ip_address, user_agent, is_bot, event_timestamp, created_at
         ) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          uid(),
          recipient.org_id,
          recipient.campaign_id,
          recipient.id,
          recipient.contact_id,
          trackingIdentifier,
          reqInfo.ip || null,
          reqInfo.userAgent || null,
          isBot,
          now,
          now,
        )
        .run()

      // Update recipient record
      await env.DB.prepare(
        `UPDATE campaign_recipients
         SET status = CASE WHEN status = 'clicked' THEN 'clicked' ELSE 'opened' END,
             opened_at = COALESCE(opened_at, ?),
             open_count = ?
         WHERE id = ?`,
      )
        .bind(now, newOpenCount, recipient.id)
        .run()

      // If unique opener, increment campaign opens
      if (isFirstOpen && recipient.campaign_id) {
        await env.DB.prepare(
          `UPDATE campaigns SET opened = opened + 1, updated_at = ? WHERE id = ? AND org_id = ?`,
        )
          .bind(now, recipient.campaign_id, recipient.org_id)
          .run()
      }
    }
  } catch (err) {
    console.error('Error handling open tracking:', err)
  }

  return new Response(TRANSPARENT_GIF, {
    status: 200,
    headers: {
      'content-type': 'image/gif',
      'cache-control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      'pragma': 'no-cache',
      'expires': '0',
    },
  })
}

/**
 * Handles Click Tracking Redirect
 * Validates destination URL, records tracking event and link statistics, updates recipient clicked_at and campaign clicked count
 */
export async function handleClickTracking(
  env: Env,
  trackingIdentifier: string,
  fallbackTargetUrl?: string,
  reqInfo: TrackingReqInfo = {},
): Promise<{ redirectUrl: string }> {
  const now = nowIso()
  const isBot = isBotUserAgent(reqInfo.userAgent) ? 1 : 0
  let targetUrl = validateRedirectUrl(fallbackTargetUrl || '/')

  try {
    // 1. Try finding in email_tracking_links
    const linkRow = await env.DB.prepare(
      `SELECT l.id, l.org_id, l.campaign_id, l.recipient_id, l.original_url, l.click_count, l.unique_clickers
       FROM email_tracking_links l WHERE l.tracking_id = ? OR l.id = ? LIMIT 1`,
    )
      .bind(trackingIdentifier, trackingIdentifier)
      .first<{
        id: string
        org_id: string
        campaign_id: string | null
        recipient_id: string | null
        original_url: string
        click_count: number
        unique_clickers: number
      }>()

    let orgId = linkRow?.org_id
    let campaignId = linkRow?.campaign_id
    let recipientId = linkRow?.recipient_id

    if (linkRow?.original_url) {
      targetUrl = validateRedirectUrl(linkRow.original_url)
    }

    // 2. If not found in linkRow, try finding in campaign_recipients
    if (!recipientId) {
      const recipient = await env.DB.prepare(
        `SELECT r.id, r.org_id, r.campaign_id, r.contact_id, r.clicked_at, r.click_count
         FROM campaign_recipients r WHERE r.tracking_id = ? OR r.id = ? LIMIT 1`,
      )
        .bind(trackingIdentifier, trackingIdentifier)
        .first<{
          id: string
          org_id: string
          campaign_id: string
          contact_id: string | null
          clicked_at: string | null
          click_count: number | null
        }>()

      if (recipient) {
        orgId = recipient.org_id
        campaignId = recipient.campaign_id
        recipientId = recipient.id
      }
    }

    if (recipientId && orgId) {
      const recipient = await env.DB.prepare(
        `SELECT id, contact_id, clicked_at, click_count FROM campaign_recipients WHERE id = ?`,
      )
        .bind(recipientId)
        .first<{ id: string; contact_id: string | null; clicked_at: string | null; click_count: number | null }>()

      const isFirstClick = !recipient?.clicked_at
      const newClickCount = Number(recipient?.click_count || 0) + 1

      // Insert audit tracking event
      await env.DB.prepare(
        `INSERT INTO email_tracking_events (
           id, org_id, campaign_id, recipient_id, contact_id, event_type,
           tracking_id, link_id, target_url, ip_address, user_agent, is_bot, event_timestamp, created_at
         ) VALUES (?, ?, ?, ?, ?, 'click', ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          uid(),
          orgId,
          campaignId || null,
          recipientId,
          recipient?.contact_id || null,
          trackingIdentifier,
          linkRow?.id || null,
          targetUrl,
          reqInfo.ip || null,
          reqInfo.userAgent || null,
          isBot,
          now,
          now,
        )
        .run()

      // Update recipient record
      await env.DB.prepare(
        `UPDATE campaign_recipients
         SET status = 'clicked',
             clicked_at = COALESCE(clicked_at, ?),
             opened_at = COALESCE(opened_at, ?),
             click_count = ?
         WHERE id = ?`,
      )
        .bind(now, now, newClickCount, recipientId)
        .run()

      // Update link record if present
      if (linkRow?.id) {
        await env.DB.prepare(
          `UPDATE email_tracking_links
           SET click_count = click_count + 1,
               unique_clickers = unique_clickers + ?,
               org_id = ?
           WHERE id = ?`,
        )
          .bind(isFirstClick ? 1 : 0, orgId, linkRow.id)
          .run()
      }

      // If unique clicker and campaignId present, increment campaign clicked count
      if (isFirstClick && campaignId) {
        await env.DB.prepare(
          `UPDATE campaigns SET clicked = clicked + 1, updated_at = ? WHERE id = ? AND org_id = ?`,
        )
          .bind(now, campaignId, orgId)
          .run()
      }
    }
  } catch (err) {
    console.error('Error handling click tracking:', err)
  }

  return { redirectUrl: targetUrl }
}

/**
 * Handles Unsubscribe Request
 * Enforces organization-level suppression, updates contact opt-out, logs event
 */
export async function handleUnsubscribe(
  env: Env,
  trackingIdentifier: string,
  reason?: string,
): Promise<{ ok: boolean; email?: string; message: string }> {
  const now = nowIso()

  try {
    const recipient = await env.DB.prepare(
      `SELECT r.id, r.org_id, r.campaign_id, r.contact_id, r.email
       FROM campaign_recipients r WHERE r.tracking_id = ? OR r.id = ? LIMIT 1`,
    )
      .bind(trackingIdentifier, trackingIdentifier)
      .first<{
        id: string
        org_id: string
        campaign_id: string
        contact_id: string | null
        email: string
      }>()

    if (!recipient) {
      return { ok: false, message: 'Invalid or expired unsubscribe link.' }
    }

    const email = recipient.email.toLowerCase().trim()

    // 1. Insert into email_unsubscribes suppression list
    await env.DB.prepare(
      `INSERT INTO email_unsubscribes (id, org_id, contact_id, email_address, campaign_id, reason, source, unsubscribed_at)
       VALUES (?, ?, ?, ?, ?, ?, 'link', ?)
       ON CONFLICT(org_id, email_address) DO UPDATE SET unsubscribed_at = excluded.unsubscribed_at, reason = excluded.reason`,
    )
      .bind(uid(), recipient.org_id, recipient.contact_id, email, recipient.campaign_id, reason || 'Unsubscribed via email link', now)
      .run()

    // 2. Set contact email_opt_out = 1
    if (recipient.contact_id) {
      await env.DB.prepare(
        `UPDATE contacts SET email_opt_out = 1, updated_at = ? WHERE id = ? AND org_id = ?`,
      )
        .bind(now, recipient.contact_id, recipient.org_id)
        .run()
    } else {
      await env.DB.prepare(
        `UPDATE contacts SET email_opt_out = 1, updated_at = ? WHERE LOWER(email) = ? AND org_id = ?`,
      )
        .bind(now, email, recipient.org_id)
        .run()
    }

    // 3. Update campaign recipient record
    await env.DB.prepare(
      `UPDATE campaign_recipients SET unsubscribed_at = ? WHERE id = ?`,
    )
      .bind(now, recipient.id)
      .run()

    // 4. Increment campaign unsubscribed count
    if (recipient.campaign_id) {
      await env.DB.prepare(
        `UPDATE campaigns SET unsubscribed = unsubscribed + 1, updated_at = ? WHERE id = ? AND org_id = ?`,
      )
        .bind(now, recipient.campaign_id, recipient.org_id)
        .run()
    }

    // 5. Log tracking event
    await env.DB.prepare(
      `INSERT INTO email_tracking_events (
         id, org_id, campaign_id, recipient_id, contact_id, event_type,
         tracking_id, event_timestamp, created_at
       ) VALUES (?, ?, ?, ?, ?, 'unsubscribe', ?, ?, ?)`,
    )
      .bind(uid(), recipient.org_id, recipient.campaign_id, recipient.id, recipient.contact_id, trackingIdentifier, now, now)
      .run()

    return { ok: true, email, message: `Successfully unsubscribed ${email} from future marketing communications.` }
  } catch (err: any) {
    console.error('Error handling unsubscribe:', err)
    return { ok: false, message: err?.message || 'Could not process unsubscribe.' }
  }
}
