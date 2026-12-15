import type { Env } from './db'
import { computeDateRanges } from './dashboards'

type Row = Record<string, unknown>
const num = (v: unknown): number => Number(v ?? 0)

async function all(env: Env, sql: string, ...binds: unknown[]): Promise<Row[]> {
  const { results } = await env.DB.prepare(sql).bind(...binds).all<Row>()
  return results
}

async function one(env: Env, sql: string, ...binds: unknown[]): Promise<Row> {
  return (await env.DB.prepare(sql).bind(...binds).first<Row>()) ?? {}
}

/**
 * Calculates percentage change between current and previous period.
 * Returns null if previous period had 0 data, avoiding misleading 0% growth.
 */
function calculateChange(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 1000) / 10
}

/**
 * Executive Email Analytics Overview Aggregator
 * Computes all 5 Primary Analytics Cards, 10 Visualizations, and Campaign Rankings
 */
export async function computeEmailAnalyticsOverview(
  env: Env,
  orgId: string,
  period = '30d',
  fromStr?: string,
  toStr?: string,
) {
  const range = computeDateRanges(period, fromStr, toStr)

  const [
    // 1. Current period raw recipient aggregates
    currentRecipients,
    // 2. Previous period raw recipient aggregates (for percentage change)
    prevRecipients,
    // 3. Raw events aggregates (total opens, total clicks, bot opens)
    eventStats,
    // 4. Daily time-series breakdown
    dailySeries,
    // 5. Hourly engagement breakdown (0-23)
    hourlySeries,
    // 6. Top clicked links
    topLinks,
    // 7. Campaign performance comparison table
    campaignRows,
    // 8. Top bounce reasons
    bounceReasons,
    // 9. Processing / queued campaigns count
    processingCounts,
  ] = await Promise.all([
    one(
      env,
      `SELECT
         COUNT(*) AS total_attempted,
         COALESCE(SUM(CASE WHEN r.status != 'failed' THEN 1 ELSE 0 END), 0) AS total_sent,
         COALESCE(SUM(CASE WHEN r.status = 'failed' THEN 1 ELSE 0 END), 0) AS failed_sending,
         COALESCE(SUM(CASE WHEN r.delivered_at IS NOT NULL OR r.status IN ('delivered','opened','clicked') THEN 1 ELSE 0 END), 0) AS total_delivered,
         COALESCE(SUM(CASE WHEN r.status = 'sent' AND r.delivered_at IS NULL THEN 1 ELSE 0 END), 0) AS pending_deliveries,
         COALESCE(SUM(CASE WHEN r.opened_at IS NOT NULL OR r.status IN ('opened','clicked') THEN 1 ELSE 0 END), 0) AS unique_opens,
         COALESCE(SUM(CASE WHEN r.clicked_at IS NOT NULL OR r.status = 'clicked' THEN 1 ELSE 0 END), 0) AS unique_clickers,
         COALESCE(SUM(CASE WHEN r.status = 'bounced' OR r.bounce_type IS NOT NULL THEN 1 ELSE 0 END), 0) AS total_bounced,
         COALESCE(SUM(CASE WHEN r.bounce_type = 'hard' THEN 1 ELSE 0 END), 0) AS hard_bounces,
         COALESCE(SUM(CASE WHEN r.bounce_type = 'soft' THEN 1 ELSE 0 END), 0) AS soft_bounces,
         COALESCE(SUM(CASE WHEN r.unsubscribed_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS unsubscribed_count
       FROM campaign_recipients r
       WHERE r.org_id = ? AND r.created_at >= ? AND r.created_at <= ?`,
      orgId, range.startIso, range.endIso,
    ),
    one(
      env,
      `SELECT
         COALESCE(SUM(CASE WHEN r.status != 'failed' THEN 1 ELSE 0 END), 0) AS total_sent,
         COALESCE(SUM(CASE WHEN r.delivered_at IS NOT NULL OR r.status IN ('delivered','opened','clicked') THEN 1 ELSE 0 END), 0) AS total_delivered,
         COALESCE(SUM(CASE WHEN r.opened_at IS NOT NULL OR r.status IN ('opened','clicked') THEN 1 ELSE 0 END), 0) AS unique_opens,
         COALESCE(SUM(CASE WHEN r.clicked_at IS NOT NULL OR r.status = 'clicked' THEN 1 ELSE 0 END), 0) AS unique_clickers,
         COALESCE(SUM(CASE WHEN r.status = 'bounced' OR r.bounce_type IS NOT NULL THEN 1 ELSE 0 END), 0) AS total_bounced
       FROM campaign_recipients r
       WHERE r.org_id = ? AND r.created_at >= ? AND r.created_at <= ?`,
      orgId, range.prevStartIso, range.prevEndIso,
    ),
    one(
      env,
      `SELECT
         COALESCE(SUM(CASE WHEN event_type = 'open' THEN 1 ELSE 0 END), 0) AS total_opens,
         COALESCE(SUM(CASE WHEN event_type = 'open' AND is_bot = 1 THEN 1 ELSE 0 END), 0) AS bot_opens,
         COALESCE(SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END), 0) AS total_clicks,
         COALESCE(SUM(CASE WHEN event_type = 'click' AND is_bot = 1 THEN 1 ELSE 0 END), 0) AS bot_clicks,
         COALESCE(SUM(CASE WHEN event_type = 'complaint' THEN 1 ELSE 0 END), 0) AS spam_complaints
       FROM email_tracking_events
       WHERE org_id = ? AND event_timestamp >= ? AND event_timestamp <= ?`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT
         date(r.created_at) AS day,
         COALESCE(SUM(CASE WHEN r.status != 'failed' THEN 1 ELSE 0 END), 0) AS sent,
         COALESCE(SUM(CASE WHEN r.delivered_at IS NOT NULL OR r.status IN ('delivered','opened','clicked') THEN 1 ELSE 0 END), 0) AS delivered,
         COALESCE(SUM(CASE WHEN r.opened_at IS NOT NULL OR r.status IN ('opened','clicked') THEN 1 ELSE 0 END), 0) AS opens,
         COALESCE(SUM(CASE WHEN r.clicked_at IS NOT NULL OR r.status = 'clicked' THEN 1 ELSE 0 END), 0) AS clicks,
         COALESCE(SUM(CASE WHEN r.status = 'bounced' OR r.bounce_type IS NOT NULL THEN 1 ELSE 0 END), 0) AS bounces
       FROM campaign_recipients r
       WHERE r.org_id = ? AND r.created_at >= ? AND r.created_at <= ?
       GROUP BY day ORDER BY day`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT
         CAST(strftime('%H', event_timestamp) AS INTEGER) AS hour,
         COALESCE(SUM(CASE WHEN event_type = 'open' THEN 1 ELSE 0 END), 0) AS opens,
         COALESCE(SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END), 0) AS clicks
       FROM email_tracking_events
       WHERE org_id = ? AND event_timestamp >= ? AND event_timestamp <= ?
       GROUP BY hour ORDER BY hour`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT
         l.id,
         l.original_url,
         COALESCE(SUM(l.click_count), 0) AS click_count,
         COALESCE(SUM(l.unique_clickers), 0) AS unique_clickers,
         c.name AS campaign_name
       FROM email_tracking_links l
       LEFT JOIN campaigns c ON c.id = l.campaign_id
       WHERE l.org_id = ?
       GROUP BY l.original_url
       ORDER BY click_count DESC LIMIT 10`,
      orgId,
    ),
    all(
      env,
      `SELECT
         c.id,
         c.name,
         c.subject,
         c.status,
         c.channel,
         c.created_at,
         c.sent_at,
         c.audience_count,
         c.sent_count,
         c.delivered,
         c.opened,
         c.clicked,
         c.bounced,
         c.unsubscribed,
         c.failed_count
       FROM campaigns c
       WHERE c.org_id = ? AND c.deleted_at IS NULL AND c.created_at >= ? AND c.created_at <= ?
       ORDER BY c.created_at DESC LIMIT 25`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT
         COALESCE(NULLIF(bounce_reason, ''), 'General mailbox rejection') AS reason,
         COUNT(*) AS count
       FROM email_tracking_events
       WHERE org_id = ? AND event_type IN ('bounce', 'hard_bounce', 'soft_bounce')
         AND event_timestamp >= ? AND event_timestamp <= ?
       GROUP BY reason ORDER BY count DESC LIMIT 5`,
      orgId, range.startIso, range.endIso,
    ),
    one(
      env,
      `SELECT
         COUNT(*) AS queued_campaigns,
         COALESCE(SUM(audience_count), 0) AS processing_emails
       FROM campaigns
       WHERE org_id = ? AND status IN ('scheduled', 'sending') AND deleted_at IS NULL`,
      orgId,
    ),
  ])

  // --- 1. Sent emails calculations
  const totalAttempted = num(currentRecipients.total_attempted)
  const totalSent = num(currentRecipients.total_sent)
  const failedSending = num(currentRecipients.failed_sending)
  const processingEmails = num(processingCounts.processing_emails)
  const prevSent = num(prevRecipients.total_sent)
  const sentChangePct = calculateChange(totalSent, prevSent)

  // --- 2. Delivered emails calculations
  const totalDelivered = num(currentRecipients.total_delivered)
  const deliveryRate = totalSent > 0 ? Math.round((totalDelivered / totalSent) * 1000) / 10 : 0
  const pendingDeliveries = num(currentRecipients.pending_deliveries)
  const prevDelivered = num(prevRecipients.total_delivered)
  const deliveredChangePct = calculateChange(totalDelivered, prevDelivered)

  // --- 3. Opened emails calculations
  const rawTotalOpens = num(eventStats.total_opens)
  const uniqueOpens = num(currentRecipients.unique_opens)
  const totalOpens = Math.max(rawTotalOpens, uniqueOpens)
  const repeatOpens = Math.max(0, totalOpens - uniqueOpens)
  const openRate = totalDelivered > 0 ? Math.round((uniqueOpens / totalDelivered) * 1000) / 10 : 0
  const prevOpens = num(prevRecipients.unique_opens)
  const opensChangePct = calculateChange(uniqueOpens, prevOpens)
  const botOpens = num(eventStats.bot_opens)

  // --- 4. Clicked emails calculations
  const rawTotalClicks = num(eventStats.total_clicks)
  const uniqueClickers = num(currentRecipients.unique_clickers)
  const totalClicks = Math.max(rawTotalClicks, uniqueClickers)
  const clickThroughRate = totalDelivered > 0 ? Math.round((uniqueClickers / totalDelivered) * 1000) / 10 : 0
  const clickToOpenRate = uniqueOpens > 0 ? Math.round((uniqueClickers / uniqueOpens) * 1000) / 10 : 0
  const prevClicks = num(prevRecipients.unique_clickers)
  const clicksChangePct = calculateChange(uniqueClickers, prevClicks)

  // --- 5. Bounced emails calculations
  const totalBounced = num(currentRecipients.total_bounced)
  const hardBounces = num(currentRecipients.hard_bounces)
  const softBounces = Math.max(0, totalBounced - hardBounces)
  const bounceRate = totalSent > 0 ? Math.round((totalBounced / totalSent) * 1000) / 10 : 0
  const prevBounced = num(prevRecipients.total_bounced)
  const bouncedChangePct = calculateChange(totalBounced, prevBounced)
  const spamComplaints = num(eventStats.spam_complaints)
  const unsubscribedCount = num(currentRecipients.unsubscribed_count)

  // --- Build Daily Activity Series with missing dates filled in
  const windowDays = Math.min(90, range.durationDays)
  const dailyMap = new Map(dailySeries.map((row) => [String(row.day), row]))
  const chartTimeline = Array.from({ length: windowDays }, (_, index) => {
    const d = new Date(range.startIso)
    d.setUTCDate(d.getUTCDate() + index)
    const key = d.toISOString().slice(0, 10)
    const row = dailyMap.get(key)
    const daySent = num(row?.sent)
    const dayDelivered = num(row?.delivered)
    const dayOpens = num(row?.opens)
    const dayClicks = num(row?.clicks)
    const dayBounces = num(row?.bounces)
    return {
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sent: daySent,
      delivered: dayDelivered,
      opens: dayOpens,
      clicks: dayClicks,
      bounces: dayBounces,
      openRate: dayDelivered > 0 ? Math.round((dayOpens / dayDelivered) * 1000) / 10 : 0,
      clickRate: dayDelivered > 0 ? Math.round((dayClicks / dayDelivered) * 1000) / 10 : 0,
    }
  })

  // --- Build 24-hour heatmap (hours 0-23)
  const hourlyMap = new Map(hourlySeries.map((r) => [num(r.hour), r]))
  const hourlyDistribution = Array.from({ length: 24 }, (_, h) => {
    const row = hourlyMap.get(h)
    return {
      hour: h,
      label: `${h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`}`,
      opens: num(row?.opens),
      clicks: num(row?.clicks),
    }
  })

  // --- Campaign Ranking & Comparisons
  const campaignsList = campaignRows.map((c) => {
    const cSent = num(c.sent_count)
    const cDelivered = num(c.delivered) || (c.status === 'sent' ? cSent : 0)
    const cOpened = num(c.opened)
    const cClicked = num(c.clicked)
    const cBounced = num(c.bounced)
    const cUnsub = num(c.unsubscribed)
    const cOpenRate = cDelivered > 0 ? Math.round((cOpened / cDelivered) * 1000) / 10 : 0
    const cClickRate = cDelivered > 0 ? Math.round((cClicked / cDelivered) * 1000) / 10 : 0
    const cBounceRate = cSent > 0 ? Math.round((cBounced / cSent) * 1000) / 10 : 0
    return {
      id: String(c.id),
      name: String(c.name),
      subject: String(c.subject || ''),
      status: String(c.status),
      channel: String(c.channel),
      created_at: String(c.created_at),
      sent_at: c.sent_at ? String(c.sent_at) : null,
      audience_count: num(c.audience_count),
      sent: cSent,
      delivered: cDelivered,
      opened: cOpened,
      clicked: cClicked,
      bounced: cBounced,
      unsubscribed: cUnsub,
      open_rate: cOpenRate,
      click_rate: cClickRate,
      bounce_rate: cBounceRate,
    }
  })

  return {
    periodInfo: {
      period,
      label: range.label,
      startIso: range.startIso,
      endIso: range.endIso,
      prevStartIso: range.prevStartIso,
      prevEndIso: range.prevEndIso,
      durationDays: range.durationDays,
    },
    // The 5 Primary Cards
    cards: {
      sent: {
        total_sent: totalSent,
        total_attempted: totalAttempted,
        failed_sending: failedSending,
        processing: processingEmails,
        change_pct: sentChangePct,
        prev_sent: prevSent,
      },
      delivered: {
        total_delivered: totalDelivered,
        delivered_rate: deliveryRate,
        pending_confirmations: pendingDeliveries,
        delivery_failures: totalBounced + failedSending,
        change_pct: deliveredChangePct,
        prev_delivered: prevDelivered,
      },
      opened: {
        total_opens: totalOpens,
        unique_opens: uniqueOpens,
        repeat_opens: repeatOpens,
        open_rate: openRate,
        bot_opens: botOpens,
        change_pct: opensChangePct,
        prev_opens: prevOpens,
      },
      clicked: {
        total_clicks: totalClicks,
        unique_clickers: uniqueClickers,
        total_link_clicks: totalClicks,
        click_through_rate: clickThroughRate,
        click_to_open_rate: clickToOpenRate,
        change_pct: clicksChangePct,
        prev_clicks: prevClicks,
      },
      bounced: {
        total_bounced: totalBounced,
        hard_bounces: hardBounces,
        soft_bounces: softBounces,
        bounce_rate: bounceRate,
        spam_complaints: spamComplaints,
        unsubscribed: unsubscribedCount,
        change_pct: bouncedChangePct,
        prev_bounced: prevBounced,
      },
    },
    // Visualizations / Chart Datasets
    charts: {
      timeline: chartTimeline,
      hourlyEngagement: hourlyDistribution,
      bounceDistribution: [
        { label: 'Hard Bounces', value: hardBounces, color: '#E5484D' },
        { label: 'Soft Bounces', value: softBounces, color: '#F5A623' },
        { label: 'Spam Complaints', value: spamComplaints, color: '#805AD5' },
      ],
      topLinks: topLinks.map((l) => ({
        id: String(l.id),
        url: String(l.original_url),
        clicks: num(l.click_count),
        unique_clickers: num(l.unique_clickers),
        campaign_name: l.campaign_name ? String(l.campaign_name) : 'All Campaigns',
      })),
      bounceReasons: bounceReasons.map((b) => ({
        reason: String(b.reason),
        count: num(b.count),
      })),
    },
    campaigns: campaignsList,
    lastRefreshedAt: new Date().toISOString(),
  }
}

/**
 * Computes deep campaign-level analytics for an individual campaign
 */
export async function computeCampaignEmailAnalytics(env: Env, orgId: string, campaignId: string) {
  const [campaign, recipientsStats, recipientsList, trackingEvents, links] = await Promise.all([
    one(
      env,
      `SELECT * FROM campaigns WHERE id = ? AND org_id = ?`,
      campaignId, orgId,
    ),
    one(
      env,
      `SELECT
         COUNT(*) AS audience_size,
         COALESCE(SUM(CASE WHEN status != 'failed' THEN 1 ELSE 0 END), 0) AS sent,
         COALESCE(SUM(CASE WHEN delivered_at IS NOT NULL OR status IN ('delivered','opened','clicked') THEN 1 ELSE 0 END), 0) AS delivered,
         COALESCE(SUM(CASE WHEN opened_at IS NOT NULL OR status IN ('opened','clicked') THEN 1 ELSE 0 END), 0) AS unique_opens,
         COALESCE(SUM(CASE WHEN clicked_at IS NOT NULL OR status = 'clicked' THEN 1 ELSE 0 END), 0) AS unique_clickers,
         COALESCE(SUM(CASE WHEN status = 'bounced' OR bounce_type IS NOT NULL THEN 1 ELSE 0 END), 0) AS bounced,
         COALESCE(SUM(CASE WHEN bounce_type = 'hard' THEN 1 ELSE 0 END), 0) AS hard_bounces,
         COALESCE(SUM(CASE WHEN bounce_type = 'soft' THEN 1 ELSE 0 END), 0) AS soft_bounces,
         COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) AS failed,
         COALESCE(SUM(CASE WHEN unsubscribed_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS unsubscribed
       FROM campaign_recipients
       WHERE campaign_id = ? AND org_id = ?`,
      campaignId, orgId,
    ),
    all(
      env,
      `SELECT r.id, r.contact_id, r.contact_name, r.email, r.status, r.delivered_at, r.opened_at, r.clicked_at,
              r.bounce_type, r.bounce_reason, r.unsubscribed_at, r.open_count, r.click_count
       FROM campaign_recipients r
       WHERE r.campaign_id = ? AND r.org_id = ?
       ORDER BY r.created_at DESC LIMIT 200`,
      campaignId, orgId,
    ),
    all(
      env,
      `SELECT e.id, e.event_type, e.event_timestamp, e.target_url, e.bounce_reason, e.ip_address, r.contact_name, r.email
       FROM email_tracking_events e
       LEFT JOIN campaign_recipients r ON r.id = e.recipient_id
       WHERE e.campaign_id = ? AND e.org_id = ?
       ORDER BY e.event_timestamp DESC LIMIT 50`,
      campaignId, orgId,
    ),
    all(
      env,
      `SELECT id, original_url, click_count, unique_clickers
       FROM email_tracking_links
       WHERE campaign_id = ? AND org_id = ?
       ORDER BY click_count DESC LIMIT 10`,
      campaignId, orgId,
    ),
  ])

  if (!campaign.id) {
    return null
  }

  const sent = num(recipientsStats.sent) || num(campaign.sent_count)
  const delivered = num(recipientsStats.delivered) || (campaign.status === 'sent' ? sent : 0)
  const uniqueOpens = num(recipientsStats.unique_opens) || num(campaign.opened)
  const uniqueClickers = num(recipientsStats.unique_clickers) || num(campaign.clicked)
  const bounced = num(recipientsStats.bounced) || num(campaign.bounced)
  const hardBounces = num(recipientsStats.hard_bounces)
  const softBounces = num(recipientsStats.soft_bounces)
  const failed = num(recipientsStats.failed) || num(campaign.failed_count)
  const unsubscribed = num(recipientsStats.unsubscribed) || num(campaign.unsubscribed)
  const audience = num(recipientsStats.audience_size) || num(campaign.audience_count) || sent

  const deliveryRate = sent > 0 ? Math.round((delivered / sent) * 1000) / 10 : 0
  const openRate = delivered > 0 ? Math.round((uniqueOpens / delivered) * 1000) / 10 : 0
  const clickRate = delivered > 0 ? Math.round((uniqueClickers / delivered) * 1000) / 10 : 0
  const bounceRate = sent > 0 ? Math.round((bounced / sent) * 1000) / 10 : 0
  const ctor = uniqueOpens > 0 ? Math.round((uniqueClickers / uniqueOpens) * 1000) / 10 : 0

  return {
    campaign: {
      id: String(campaign.id),
      name: String(campaign.name),
      subject: String(campaign.subject || ''),
      status: String(campaign.status),
      channel: String(campaign.channel),
      created_at: String(campaign.created_at),
      sent_at: campaign.sent_at ? String(campaign.sent_at) : null,
      audience,
      sent,
      delivered,
      delivery_rate: deliveryRate,
      unique_opens: uniqueOpens,
      open_rate: openRate,
      unique_clickers: uniqueClickers,
      click_rate: clickRate,
      bounced,
      hard_bounces: hardBounces,
      soft_bounces: softBounces,
      bounce_rate: bounceRate,
      unsubscribed,
      failed,
      ctor,
    },
    recipients: recipientsList,
    timeline: trackingEvents,
    links,
  }
}

/**
 * Retrieves comprehensive email engagement history for a single contact (Contact 360)
 */
export async function getContactEmailActivity(env: Env, orgId: string, contactId: string) {
  const contact = await one(
    env,
    `SELECT id, email, first_name, last_name, email_opt_out FROM contacts WHERE id = ? AND org_id = ?`,
    contactId,
    orgId,
  )
  const contactEmail = String(contact?.email || '')

  const [emailStats, campaignsReceived, activityTimeline, unsubscribeRow] = await Promise.all([
    one(
      env,
      `SELECT
         COUNT(*) AS campaigns_received,
         COALESCE(SUM(CASE WHEN delivered_at IS NOT NULL OR status IN ('delivered','opened','clicked') THEN 1 ELSE 0 END), 0) AS delivered,
         COALESCE(SUM(CASE WHEN opened_at IS NOT NULL OR status IN ('opened','clicked') THEN 1 ELSE 0 END), 0) AS opens,
         COALESCE(SUM(CASE WHEN clicked_at IS NOT NULL OR status = 'clicked' THEN 1 ELSE 0 END), 0) AS clicks,
         COALESCE(SUM(CASE WHEN status = 'bounced' THEN 1 ELSE 0 END), 0) AS bounces,
         MAX(opened_at) AS last_opened_at,
         MAX(clicked_at) AS last_clicked_at
       FROM campaign_recipients
       WHERE (contact_id = ? OR email = ?) AND org_id = ?`,
      contactId,
      contactEmail,
      orgId,
    ),
    all(
      env,
      `SELECT r.id, r.campaign_id, c.name AS campaign_name, c.subject, r.status, r.created_at AS sent_at,
              r.delivered_at, r.opened_at, r.clicked_at, r.bounce_type, r.bounce_reason
       FROM campaign_recipients r
       LEFT JOIN campaigns c ON c.id = r.campaign_id
       WHERE (r.contact_id = ? OR r.email = ?) AND r.org_id = ?
       ORDER BY r.created_at DESC LIMIT 20`,
      contactId,
      contactEmail,
      orgId,
    ),
    all(
      env,
      `SELECT e.id, e.event_type, e.event_timestamp, e.target_url, e.bounce_reason, c.name AS campaign_name
       FROM email_tracking_events e
       LEFT JOIN campaigns c ON c.id = e.campaign_id
       WHERE (e.contact_id = ? OR e.recipient_id IN (SELECT id FROM campaign_recipients WHERE contact_id = ? OR email = ?))
         AND e.org_id = ?
       ORDER BY e.event_timestamp DESC LIMIT 30`,
      contactId, contactId, contactEmail,
      orgId,
    ),
    one(
      env,
      `SELECT * FROM email_unsubscribes WHERE (contact_id = ? OR LOWER(email_address) = LOWER(?)) AND org_id = ?`,
      contactId, contactEmail, orgId,
    ),
  ])

  return {
    contactId,
    email: contact?.email || '',
    isOptedOut: Boolean(contact?.email_opt_out) || Boolean(unsubscribeRow?.id),
    unsubscribeReason: unsubscribeRow?.reason || null,
    unsubscribedAt: unsubscribeRow?.unsubscribed_at || null,
    stats: {
      campaignsReceived: num(emailStats.campaigns_received),
      delivered: num(emailStats.delivered),
      opens: num(emailStats.opens),
      clicks: num(emailStats.clicks),
      bounces: num(emailStats.bounces),
      lastOpenedAt: emailStats.last_opened_at,
      lastClickedAt: emailStats.last_clicked_at,
    },
    campaigns: campaignsReceived,
    timeline: activityTimeline,
  }
}
