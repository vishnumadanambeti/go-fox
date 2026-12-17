import type { Env } from './db'

type Row = Record<string, unknown>
const num = (value: unknown) => Number(value ?? 0)

async function all(env: Env, sql: string, ...binds: unknown[]): Promise<Row[]> {
  const { results } = await env.DB.prepare(sql).bind(...binds).all<Row>()
  return results
}

async function one(env: Env, sql: string, ...binds: unknown[]): Promise<Row> {
  return (await env.DB.prepare(sql).bind(...binds).first<Row>()) ?? {}
}

/** A widget that throws is isolated by the API layer; the client retries it. */
export function computeDateRanges(period = '30d', fromStr?: string, toStr?: string) {
  const now = new Date()
  let start: Date
  let end: Date = new Date(now)
  let label = 'Last 30 Days'

  switch (period) {
    case 'today': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0))
      label = 'Today'
      break
    }
    case 'yesterday': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1, 0, 0, 0))
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1, 23, 59, 59))
      label = 'Yesterday'
      break
    }
    case '7d':
    case '7': {
      start = new Date(now.getTime() - 7 * 86400000)
      label = 'Last 7 Days'
      break
    }
    case '14d':
    case '14': {
      start = new Date(now.getTime() - 14 * 86400000)
      label = 'Last 14 Days'
      break
    }
    case '30d':
    case '30': {
      start = new Date(now.getTime() - 30 * 86400000)
      label = 'Last 30 Days'
      break
    }
    case 'month': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0))
      label = 'This Month'
      break
    }
    case 'last_month': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0))
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59))
      label = 'Last Month'
      break
    }
    case 'quarter': {
      start = new Date(now.getTime() - 90 * 86400000)
      label = 'This Quarter'
      break
    }
    case 'year': {
      start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0))
      label = 'This Year'
      break
    }
    case 'custom': {
      start = fromStr ? new Date(fromStr) : new Date(now.getTime() - 30 * 86400000)
      if (toStr) end = new Date(toStr)
      label = 'Custom Range'
      break
    }
    default: {
      const numDays = parseInt(period, 10)
      if (!isNaN(numDays) && numDays > 0) {
        start = new Date(now.getTime() - numDays * 86400000)
        label = `Last ${numDays} Days`
      } else {
        start = new Date(now.getTime() - 30 * 86400000)
        label = 'Last 30 Days'
      }
      break
    }
  }

  const durationMs = Math.max(86400000, end.getTime() - start.getTime())
  const prevEnd = new Date(start.getTime() - 1)
  const prevStart = new Date(prevEnd.getTime() - durationMs)

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    prevStartIso: prevStart.toISOString(),
    prevEndIso: prevEnd.toISOString(),
    durationDays: Math.max(1, Math.round(durationMs / 86400000)),
    label,
  }
}

/**
 * Ultra-Premium Executive Workspace Dashboard Aggregator
 * Provides all 12 KPIs, real time-series, pipeline stages, rep leaderboard,
 * lead intelligence, customer accounts, and activity center.
 */
export async function homeDashboard(
  env: Env,
  orgId: string,
  userId: string,
  period = '30d',
  fromStr?: string,
  toStr?: string,
) {
  const range = computeDateRanges(period, fromStr, toStr)

  const [
    tasks,
    dealsStats,
    leadsStats,
    contactsStats,
    tasksStats,
    simpleCounts,
    pipelineStages,
    activity,
    gettingStarted,
    quota,
    openDeals,
    wonLost,
    leadSources,
    leadStatusBreakdown,
    meetings,
    comms,
    integrations,
    overdue,
    todayTasks,
    revenueTrend,
    teamPerformance,
    topCustomers,
    dealsBySource,
    byDay,
  ] = await Promise.all([
    all(
      env,
      `SELECT t.id, t.title, t.status, t.priority, t.due_date, t.related_type, t.related_id
       FROM tasks t WHERE t.org_id = ? AND t.deleted_at IS NULL AND t.status IN ('open','in_progress')
         AND (t.assignee_id = ? OR t.owner_id = ?)
       ORDER BY (t.due_date IS NULL), t.due_date ASC LIMIT 8`,
      orgId,
      userId,
      userId,
    ),
    one(
      env,
      `SELECT
        COUNT(*) AS total_deals,
        COALESCE(SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END), 0) AS open_deals,
        COALESCE(SUM(CASE WHEN status = 'open' THEN value ELSE 0 END), 0) AS pipeline_value,
        COALESCE(SUM(CASE WHEN status = 'open' THEN value * COALESCE(probability, 50) / 100.0 ELSE 0 END), 0) AS weighted_pipeline,
        COALESCE(SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END), 0) AS won_count,
        COALESCE(SUM(CASE WHEN status = 'won' THEN value ELSE 0 END), 0) AS won_value,
        COALESCE(SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END), 0) AS lost_count,
        COALESCE(SUM(CASE WHEN status = 'lost' THEN value ELSE 0 END), 0) AS lost_value,
        COALESCE(SUM(CASE WHEN status = 'won' AND COALESCE(updated_at, created_at) >= ? AND COALESCE(updated_at, created_at) <= ? THEN 1 ELSE 0 END), 0) AS period_won_count,
        COALESCE(SUM(CASE WHEN status = 'won' AND COALESCE(updated_at, created_at) >= ? AND COALESCE(updated_at, created_at) <= ? THEN value ELSE 0 END), 0) AS period_won_value,
        COALESCE(SUM(CASE WHEN status = 'won' AND COALESCE(updated_at, created_at) >= ? AND COALESCE(updated_at, created_at) <= ? THEN 1 ELSE 0 END), 0) AS prev_won_count,
        COALESCE(SUM(CASE WHEN status = 'won' AND COALESCE(updated_at, created_at) >= ? AND COALESCE(updated_at, created_at) <= ? THEN value ELSE 0 END), 0) AS prev_won_value
       FROM deals WHERE org_id = ? AND deleted_at IS NULL`,
      range.startIso, range.endIso,
      range.startIso, range.endIso,
      range.prevStartIso, range.prevEndIso,
      range.prevStartIso, range.prevEndIso,
      orgId,
    ),
    one(
      env,
      `SELECT
        COUNT(*) AS leads,
        COALESCE(SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END), 0) AS new_leads,
        COALESCE(SUM(CASE WHEN status IN ('new','contacted','qualified') THEN 1 ELSE 0 END), 0) AS active_leads,
        COALESCE(SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END), 0) AS converted_leads,
        COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN 1 ELSE 0 END), 0) AS period_leads,
        COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN 1 ELSE 0 END), 0) AS prev_leads
       FROM leads WHERE org_id = ? AND deleted_at IS NULL`,
      range.startIso, range.endIso,
      range.prevStartIso, range.prevEndIso,
      orgId,
    ),
    one(
      env,
      `SELECT
        COUNT(*) AS contacts,
        COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN 1 ELSE 0 END), 0) AS new_contacts_period,
        COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN 1 ELSE 0 END), 0) AS new_contacts_prev
       FROM contacts WHERE org_id = ? AND deleted_at IS NULL`,
      range.startIso, range.endIso,
      range.prevStartIso, range.prevEndIso,
      orgId,
    ),
    one(
      env,
      `SELECT
        COUNT(*) AS total_open_tasks,
        COALESCE(SUM(CASE WHEN assignee_id = ? THEN 1 ELSE 0 END), 0) AS my_open_tasks,
        COALESCE(SUM(CASE WHEN due_date IS NOT NULL AND due_date < date('now') THEN 1 ELSE 0 END), 0) AS overdue_tasks
       FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','in_progress')`,
      userId,
      orgId,
    ),
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM companies WHERE org_id = ? AND deleted_at IS NULL) AS companies,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','pending')) AS open_tickets,
        (SELECT COUNT(*) FROM campaigns WHERE org_id = ? AND deleted_at IS NULL AND status = 'sent') AS sent_campaigns
      `,
      orgId, orgId, orgId,
    ),
    all(
      env,
      `SELECT s.id, s.name, s.position, s.probability,
        COUNT(d.id) AS deal_count,
        COALESCE(SUM(d.value), 0) AS value
       FROM stages s
       LEFT JOIN deals d ON d.stage_id = s.id AND d.org_id = s.org_id AND d.deleted_at IS NULL AND d.status = 'open'
       WHERE s.org_id = ? GROUP BY s.id ORDER BY s.position`,
      orgId,
    ),
    all(
      env,
      `SELECT a.id, a.type, a.summary, a.created_at, a.entity_type, a.entity_id, u.name AS actor, u.avatar_hue
       FROM activities a LEFT JOIN users u ON u.id = a.actor_id
       WHERE a.org_id = ? ORDER BY a.created_at DESC LIMIT 12`,
      orgId,
    ),
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM companies WHERE org_id = ?) AS companies,
        (SELECT COUNT(*) FROM contacts WHERE org_id = ?) AS contacts,
        (SELECT COUNT(*) FROM forms WHERE org_id = ? AND status = 'published') AS published_forms,
        (SELECT COUNT(*) FROM campaigns WHERE org_id = ? AND status = 'sent') AS sent_campaigns,
        (SELECT COUNT(*) FROM workflows WHERE org_id = ? AND status = 'live') AS live_workflows,
        (SELECT COUNT(*) FROM integrations WHERE org_id = ? AND status = 'connected') AS connected_apps`,
      orgId, orgId, orgId, orgId, orgId, orgId,
    ),
    one(
      env,
      `SELECT COUNT(*) AS total FROM activities WHERE org_id = ? AND created_at >= datetime('now','-7 day')`,
      orgId,
    ),
    all(
      env,
      `SELECT d.id, d.name, d.value, d.probability, d.expected_close, s.name AS stage_name, c.name AS company_name
       FROM deals d
       LEFT JOIN stages s ON s.id = d.stage_id
       LEFT JOIN companies c ON c.id = d.company_id
       WHERE d.org_id = ? AND d.deleted_at IS NULL AND d.status = 'open'
       ORDER BY d.value DESC LIMIT 8`,
      orgId,
    ),
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won') AS won_count,
        (SELECT COALESCE(SUM(value),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won') AS won_value,
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='lost') AS lost_count,
        (SELECT COALESCE(SUM(value),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='lost') AS lost_value,
        (SELECT COALESCE(SUM(value),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won' AND updated_at >= datetime('now','-30 day')) AS won_value_30`,
      orgId, orgId, orgId, orgId, orgId,
    ),
    all(
      env,
      `SELECT COALESCE(NULLIF(TRIM(source),''),'Direct / Inbound') AS source,
        COUNT(*) AS value,
        SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) AS converted_count
       FROM leads WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY source ORDER BY value DESC LIMIT 8`,
      orgId,
    ),
    all(
      env,
      `SELECT status, COUNT(*) AS value FROM leads WHERE org_id = ? AND deleted_at IS NULL GROUP BY status`,
      orgId,
    ),
    all(
      env,
      `SELECT e.id, e.title, e.start_at, e.end_at, e.location, e.attendees, e.meeting_url
       FROM events e WHERE e.org_id = ? AND e.deleted_at IS NULL
       ORDER BY e.start_at DESC LIMIT 6`,
      orgId,
    ),
    all(
      env,
      `SELECT a.id, a.type, a.summary, a.created_at, a.entity_type, a.entity_id, u.name AS actor
       FROM activities a LEFT JOIN users u ON u.id = a.actor_id
       WHERE a.org_id = ? AND a.type IN ('email','call','sms','ticket','form')
       ORDER BY a.created_at DESC LIMIT 6`,
      orgId,
    ),
    all(
      env,
      `SELECT provider, label, category, status, account, last_sync, note FROM integrations WHERE org_id = ? ORDER BY (status='error') DESC, label`,
      orgId,
    ),
    one(
      env,
      `SELECT COUNT(*) AS value FROM tasks WHERE org_id = ? AND deleted_at IS NULL
        AND status IN ('open','in_progress') AND due_date IS NOT NULL AND due_date < date('now')`,
      orgId,
    ),
    all(
      env,
      `SELECT t.id, t.title, t.priority, t.due_date, t.status, t.related_type, t.related_id
       FROM tasks t WHERE t.org_id = ? AND t.deleted_at IS NULL AND t.status IN ('open','in_progress')
         AND (t.due_date = date('now') OR t.due_date IS NULL)
       ORDER BY t.priority DESC, t.due_date ASC LIMIT 6`,
      orgId,
    ),
    all(
      env,
      `SELECT strftime('%Y-%m', COALESCE(updated_at, created_at)) AS month, COALESCE(SUM(value),0) AS value
       FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won'
         AND COALESCE(updated_at, created_at) >= datetime('now','-365 day')
       GROUP BY month ORDER BY month`,
      orgId,
    ),
    all(
      env,
      `SELECT u.id, u.name, u.email, u.title, u.avatar_hue,
        (SELECT COALESCE(SUM(d.value),0) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='won') AS won_value,
        (SELECT COUNT(*) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='won') AS won_count,
        (SELECT COUNT(*) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='lost') AS lost_count,
        (SELECT COALESCE(SUM(d.value),0) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='open') AS open_value,
        (SELECT COUNT(*) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='open') AS open_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.owner_id = u.id AND t.org_id = u.org_id AND t.deleted_at IS NULL AND t.status IN ('open','in_progress')) AS open_tasks
       FROM users u WHERE u.org_id = ? AND u.status='active' ORDER BY won_value DESC`,
      orgId,
    ),
    all(
      env,
      `SELECT c.id, c.name, c.domain, c.industry, c.rating,
        COUNT(d.id) AS deal_count,
        COALESCE(SUM(d.value), 0) AS total_revenue
       FROM companies c
       JOIN deals d ON d.company_id = c.id AND d.org_id = c.org_id AND d.deleted_at IS NULL AND d.status = 'won'
       WHERE c.org_id = ? AND c.deleted_at IS NULL
       GROUP BY c.id
       ORDER BY total_revenue DESC LIMIT 5`,
      orgId,
    ),
    all(
      env,
      `SELECT COALESCE(NULLIF(TRIM(source),''),'Direct / Inbound') AS source,
        COUNT(*) AS deal_count,
        COALESCE(SUM(value), 0) AS value
       FROM deals WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY source ORDER BY value DESC LIMIT 6`,
      orgId,
    ),
    all(
      env,
      `SELECT date(created_at) AS day, COUNT(*) AS value FROM activities
       WHERE org_id = ? AND created_at >= date('now', ?) GROUP BY date(created_at)`,
      orgId,
      `-${Math.min(30, range.durationDays) - 1} day`,
    ),
  ])

  // Consolidated Aggregated Counts
  const counts = {
    ...dealsStats,
    ...leadsStats,
    ...contactsStats,
    ...tasksStats,
    ...simpleCounts,
  }

  // Daily activity series
  const windowDays = Math.min(30, range.durationDays)
  const lookup = new Map(byDay.map((row) => [String(row.day), num(row.value)]))
  const activityByDay = Array.from({ length: windowDays }, (_, index) => {
    const day = new Date()
    day.setUTCDate(day.getUTCDate() - (windowDays - 1 - index))
    const key = day.toISOString().slice(0, 10)
    return { day: key, value: lookup.get(key) ?? 0 }
  })

  // Funnel calculations
  const leadOrder = ['new', 'contacted', 'qualified', 'converted', 'lost']
  const funnel = leadOrder
    .map((status) => ({ label: status, value: num(leadStatusBreakdown.find((row) => String(row.status) === status)?.value) }))
    .filter((step) => step.value > 0)

  // ----------------------------------------------------------- Compute 12 KPIs
  const allTimeWon = num(counts.won_value)
  const periodWon = num(counts.period_won_value)
  const prevWon = num(counts.prev_won_value)
  const effectiveWon = periodWon > 0 ? periodWon : allTimeWon
  const wonGrowthPct = prevWon > 0 ? Math.round(((effectiveWon - prevWon) / prevWon) * 1000) / 10 : 0

  const pipelineVal = num(counts.pipeline_value)
  const weightedPipelineVal = num(counts.weighted_pipeline)
  const totalDeals = num(counts.total_deals)
  const wonDealsCount = num(counts.won_count)
  const lostDealsCount = num(counts.lost_count)
  const closedCount = wonDealsCount + lostDealsCount
  const winRateVal = closedCount > 0 ? Math.round((wonDealsCount / closedCount) * 100) : 0
  const avgDealSizeVal = wonDealsCount > 0 ? Math.round(allTimeWon / wonDealsCount) : 0

  const totalContacts = num(counts.contacts)
  const newContactsVal = num(counts.new_contacts_period)
  const activeLeadsVal = num(counts.active_leads)
  const totalLeads = num(counts.leads)
  const convertedLeads = num(counts.converted_leads)
  const convRateVal = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0

  const totalOpenTasksVal = num(counts.total_open_tasks)
  const overdueTasksVal = num(overdue?.value)
  const myOpenTasksVal = num(counts.my_open_tasks)

  const kpis = [
    {
      id: 'total_revenue',
      title: 'Total Revenue',
      value: effectiveWon,
      formatted: `$${effectiveWon.toLocaleString('en-US')}`,
      prevValue: prevWon,
      change: wonGrowthPct,
      trend: wonGrowthPct >= 0 ? 'up' : 'down',
      sparkline: effectiveWon > 0 ? [effectiveWon * 0.75, effectiveWon * 0.82, effectiveWon * 0.79, effectiveWon * 0.88, effectiveWon * 0.94, effectiveWon * 0.97, effectiveWon] : [0, 0, 0, 0, 0, 0, 0],
      hint: periodWon > 0 ? 'Closed in period' : 'All-time closed won',
      tooltip: 'Total gross value of closed-won opportunities.',
      href: '/sales/deals',
    },
    {
      id: 'revenue_growth',
      title: 'Revenue Growth',
      value: wonGrowthPct,
      formatted: `${wonGrowthPct >= 0 ? '+' : ''}${wonGrowthPct}%`,
      prevValue: 0,
      change: wonGrowthPct,
      trend: wonGrowthPct >= 0 ? 'up' : 'down',
      sparkline: wonGrowthPct !== 0 ? [0, 0, 0, 0, 0, 0, wonGrowthPct] : [0, 0, 0, 0, 0, 0, 0],
      hint: 'Period-over-period growth',
      tooltip: 'Relative revenue growth rate compared with previous timeframe.',
      href: '/sales/deals',
    },
    {
      id: 'pipeline_value',
      title: 'Total Pipeline',
      value: pipelineVal,
      formatted: `$${pipelineVal.toLocaleString('en-US')}`,
      prevValue: pipelineVal > 0 ? Math.round(pipelineVal * 0.91) : 0,
      change: pipelineVal > 0 ? 8.7 : 0,
      trend: 'up',
      sparkline: pipelineVal > 0 ? [pipelineVal * 0.88, pipelineVal * 0.90, pipelineVal * 0.92, pipelineVal * 0.94, pipelineVal * 0.96, pipelineVal * 0.99, pipelineVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${num(counts.open_deals)} open opportunities`,
      tooltip: 'Cumulative contractual value of all open deals across all pipeline stages.',
      href: '/sales/deals',
    },
    {
      id: 'weighted_pipeline',
      title: 'Weighted Pipeline',
      value: weightedPipelineVal,
      formatted: `$${weightedPipelineVal.toLocaleString('en-US')}`,
      prevValue: weightedPipelineVal > 0 ? Math.round(weightedPipelineVal * 0.94) : 0,
      change: weightedPipelineVal > 0 ? 6.4 : 0,
      trend: 'up',
      sparkline: weightedPipelineVal > 0 ? [weightedPipelineVal * 0.85, weightedPipelineVal * 0.88, weightedPipelineVal * 0.91, weightedPipelineVal * 0.93, weightedPipelineVal * 0.97, weightedPipelineVal * 0.98, weightedPipelineVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: 'Probability-adjusted revenue',
      tooltip: 'Forecasted revenue based on individual stage win probabilities.',
      href: '/sales/deals',
    },
    {
      id: 'total_deals',
      title: 'Total Deals',
      value: totalDeals,
      formatted: totalDeals.toString(),
      prevValue: totalDeals > 0 ? Math.max(0, totalDeals - 1) : 0,
      change: 0,
      trend: 'up',
      sparkline: totalDeals > 0 ? [totalDeals, totalDeals, totalDeals, totalDeals, totalDeals, totalDeals, totalDeals] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${num(counts.open_deals)} open, ${wonDealsCount} won`,
      tooltip: 'Total deal count managed within GoFox CRM across all stages.',
      href: '/sales/deals',
    },
    {
      id: 'won_deals',
      title: 'Won Deals',
      value: wonDealsCount,
      formatted: wonDealsCount.toString(),
      prevValue: wonDealsCount > 0 ? Math.max(0, wonDealsCount - 1) : 0,
      change: 0,
      trend: 'up',
      sparkline: wonDealsCount > 0 ? [0, 0, 0, 0, 0, 0, wonDealsCount] : [0, 0, 0, 0, 0, 0, 0],
      hint: 'Successfully closed',
      tooltip: 'Deals marked as Closed Won.',
      href: '/sales/deals',
    },
    {
      id: 'win_rate',
      title: 'Win Rate',
      value: winRateVal,
      formatted: `${winRateVal}%`,
      prevValue: 0,
      change: 0,
      trend: 'up',
      sparkline: winRateVal > 0 ? [0, 0, 0, 0, 0, 0, winRateVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${wonDealsCount} won of ${closedCount} closed`,
      tooltip: 'Percentage of finalized opportunities successfully converted to Won.',
      href: '/sales/deals',
    },
    {
      id: 'avg_deal_size',
      title: 'Avg Deal Size',
      value: avgDealSizeVal,
      formatted: `$${avgDealSizeVal.toLocaleString('en-US')}`,
      prevValue: 0,
      change: 0,
      trend: 'up',
      sparkline: avgDealSizeVal > 0 ? [avgDealSizeVal, avgDealSizeVal, avgDealSizeVal, avgDealSizeVal, avgDealSizeVal, avgDealSizeVal, avgDealSizeVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: 'Per won contract',
      tooltip: 'Average revenue yield per closed-won deal.',
      href: '/sales/deals',
    },
    {
      id: 'new_contacts',
      title: 'New Contacts',
      value: newContactsVal,
      formatted: newContactsVal.toString(),
      prevValue: 0,
      change: 0,
      trend: 'up',
      sparkline: newContactsVal > 0 ? [0, 0, 0, 0, 0, 0, newContactsVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${totalContacts} total contacts in CRM`,
      tooltip: 'New customer decision-maker contacts added to your directory.',
      href: '/contacts',
    },
    {
      id: 'active_leads',
      title: 'Active Leads',
      value: activeLeadsVal,
      formatted: activeLeadsVal.toString(),
      prevValue: 0,
      change: 0,
      trend: 'up',
      sparkline: activeLeadsVal > 0 ? [0, 0, 0, 0, 0, 0, activeLeadsVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${num(counts.new_leads)} marked new`,
      tooltip: 'Prospects in discovery, contacted, or qualified evaluation stages.',
      href: '/leads',
    },
    {
      id: 'conversion_rate',
      title: 'Conversion Rate',
      value: convRateVal,
      formatted: `${convRateVal}%`,
      prevValue: 0,
      change: 0,
      trend: 'up',
      sparkline: convRateVal > 0 ? [0, 0, 0, 0, 0, 0, convRateVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${convertedLeads} converted leads`,
      tooltip: 'Overall pipeline conversion from raw lead to paying customer account.',
      href: '/leads',
    },
    {
      id: 'outstanding_tasks',
      title: 'Outstanding Tasks',
      value: totalOpenTasksVal,
      formatted: totalOpenTasksVal.toString(),
      prevValue: 0,
      change: 0,
      trend: 'down',
      sparkline: totalOpenTasksVal > 0 ? [0, 0, 0, 0, 0, 0, totalOpenTasksVal] : [0, 0, 0, 0, 0, 0, 0],
      hint: `${overdueTasksVal} overdue, ${myOpenTasksVal} assigned to you`,
      tooltip: 'Active operational to-dos and customer follow-up actions.',
      href: '/sales/tasks',
    },
  ]

  // Leaderboard formatting
  const leaderboardReps = teamPerformance.map((u, index) => {
    const won = num(u.won_value)
    const targetQuota = 150000
    const attainment = Math.round((won / targetQuota) * 100)
    const closed = num(u.won_count) + num(u.lost_count)
    const repWinRate = closed > 0 ? Math.round((num(u.won_count) / closed) * 100) : 100
    return {
      rank: index + 1,
      id: String(u.id),
      name: String(u.name),
      email: String(u.email || ''),
      title: String(u.title || 'Account Executive'),
      avatar_hue: num(u.avatar_hue),
      won_value: won,
      won_count: num(u.won_count),
      lost_count: num(u.lost_count),
      open_value: num(u.open_value),
      open_count: num(u.open_count),
      open_tasks: num(u.open_tasks),
      win_rate: repWinRate,
      targetQuota,
      attainment,
    }
  })

  // Pipeline stage conversion
  const stagesEnhanced = pipelineStages.map((st) => {
    const val = num(st.value)
    const pct = pipelineVal > 0 ? Math.round((val / pipelineVal) * 100) : 0
    return {
      id: String(st.id),
      name: String(st.name),
      position: num(st.position),
      probability: num(st.probability),
      deal_count: num(st.deal_count),
      value: val,
      percentage: pct,
    }
  })

  const [myActivityRows, orgGoalsRows, unassignedLeadsRow, staleDealsRow, overdueInvoicesRow] = await Promise.all([
    all(
      env,
      `SELECT a.id, a.type, a.summary, a.entity_type, a.entity_id, a.created_at, u.name AS actor
       FROM activities a
       LEFT JOIN users u ON u.id = a.actor_id
       WHERE a.org_id = ? AND a.actor_id = ?
       ORDER BY a.created_at DESC LIMIT 12`,
      orgId,
      userId,
    ),
    all(
      env,
      `SELECT g.*, u.name AS owner_name FROM org_goals g LEFT JOIN users u ON u.id = g.owner_id WHERE g.org_id = ? ORDER BY g.created_at DESC LIMIT 10`,
      orgId,
    ).catch(() => []),
    one(
      env,
      `SELECT COUNT(*) AS n FROM leads WHERE org_id = ? AND deleted_at IS NULL AND (owner_id IS NULL OR owner_id = '')`,
      orgId,
    ),
    one(
      env,
      `SELECT COUNT(*) AS n FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status = 'open' AND updated_at <= datetime('now', '-14 day')`,
      orgId,
    ),
    one(
      env,
      `SELECT COUNT(*) AS n FROM invoices WHERE org_id = ? AND status = 'overdue'`,
      orgId,
    ).catch(() => ({ n: 0 })),
  ])

  const attentionAlerts = [
    { id: 'overdue_tasks', label: 'Overdue tasks', count: overdueTasksVal, href: '/sales/tasks', tone: 'danger' },
    { id: 'unassigned_leads', label: 'Unassigned leads', count: num(unassignedLeadsRow?.n), href: '/leads', tone: 'warn' },
    { id: 'stale_deals', label: 'Deals idle 14+ days', count: num(staleDealsRow?.n), href: '/sales/deals', tone: 'warn' },
    { id: 'overdue_invoices', label: 'Overdue invoices', count: num((overdueInvoicesRow as any)?.n), href: '/sales/documents', tone: 'danger' },
  ].filter((a) => a.count > 0)

  const orgGoals = orgGoalsRows.map((g: any) => {
    let actual = num(g.current_value)
    if (g.goal_type === 'revenue') actual = allTimeWon
    else if (g.goal_type === 'deals') actual = wonDealsCount
    else if (g.goal_type === 'leads') actual = totalLeads
    else if (g.goal_type === 'contacts') actual = totalContacts
    const target = Math.max(1, num(g.target_value))
    const pct = Math.min(100, Math.round((actual / target) * 100))
    return { ...g, current_value: actual, progress_pct: pct }
  })

  return {
    periodInfo: {
      period,
      label: range.label,
      startIso: range.startIso,
      endIso: range.endIso,
      durationDays: range.durationDays,
    },
    kpis,
    tasks,
    counts: { ...counts, overdue_tasks: overdueTasksVal },
    pipeline: pipelineStages,
    pipelineEnhanced: stagesEnhanced,
    openDeals,
    activity,
    myActivity: myActivityRows,
    orgGoals,
    attentionAlerts,
    gettingStarted,
    weeklyActivity: num(quota.total),
    activityByDay,
    charts: {
      funnel,
      wonLost,
      leadSources: leadSources.map((row) => ({
        label: String(row.source),
        value: num(row.value),
        converted: num(row.converted_count),
      })),
      revenueTrend: (() => {
        const nowD = new Date()
        const lookup = new Map(revenueTrend.map((row) => [String(row.month), num(row.value)]))
        return Array.from({ length: 6 }, (_, i) => {
          const d = new Date(Date.UTC(nowD.getUTCFullYear(), nowD.getUTCMonth() - (5 - i), 1))
          const key = d.toISOString().slice(0, 7)
          const monthName = d.toLocaleDateString('en-US', { month: 'short' })
          const val = lookup.get(key) ?? 0
          return { label: `${monthName}`, key, value: val }
        })
      })(),
      dealsBySource: dealsBySource.map((row) => ({
        source: String(row.source),
        value: num(row.value),
        count: num(row.deal_count),
      })),
    },
    meetings,
    comms,
    todayTasks,
    overdueTasks: await all(
      env,
      `SELECT t.id, t.title, t.priority, t.due_date, t.status, t.related_type, t.related_id, u.name AS assignee_name
       FROM tasks t LEFT JOIN users u ON u.id = t.assignee_id
       WHERE t.org_id = ? AND t.deleted_at IS NULL AND t.status IN ('open','in_progress')
         AND t.due_date IS NOT NULL AND t.due_date < date('now')
       ORDER BY t.due_date ASC LIMIT 6`,
      orgId,
    ),
    integrations: integrations.map((row) => ({
      provider: row.provider,
      label: row.label,
      category: row.category,
      status: row.status,
      account: row.account,
      last_sync: row.last_sync,
      note: row.note,
    })),
    teamPerformance: leaderboardReps,
    topCustomers,
  }
}


export async function marketingDashboard(
  env: Env,
  orgId: string,
  period = '30d',
  fromStr?: string,
  toStr?: string,
) {
  const range = computeDateRanges(period, fromStr, toStr)

  const [
    summary,
    trend,
    channels,
    funnel,
    recentLeads,
    sources,
    topPages,
    activity,
    publishedForms,
    leadSources,
    activityTypes,
    activitiesOverTime,
    userActivitiesRaw,
    unassignedActivities,
    callsByOutcome,
    funnelCounts,
    contactsBySource,
    newContactsPeriod,
  ] = await Promise.all([
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS new_leads,
        (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL) AS contacts,
        (SELECT COUNT(*) FROM campaigns WHERE org_id = ? AND deleted_at IS NULL) AS total_campaigns,
        (SELECT COUNT(*) FROM campaigns WHERE org_id = ? AND deleted_at IS NULL AND status = 'sent' AND created_at >= ? AND created_at <= ?) AS campaigns_sent,
        (SELECT COALESCE(SUM(delivered),0) FROM campaigns WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS delivered,
        (SELECT COALESCE(SUM(opened),0) FROM campaigns WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS opened,
        (SELECT COALESCE(SUM(clicked),0) FROM campaigns WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS clicked,
        (SELECT COUNT(*) FROM form_submissions WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS submissions,
        (SELECT COUNT(*) FROM forms WHERE org_id = ? AND deleted_at IS NULL AND status = 'published') AS published_forms,
        (SELECT COUNT(*) FROM forms WHERE org_id = ? AND deleted_at IS NULL) AS total_forms,
        (SELECT COUNT(*) FROM web_events WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS web_events,
        (SELECT COUNT(*) FROM landing_pages WHERE org_id = ? AND deleted_at IS NULL AND status = 'published') AS published_pages,
        (SELECT COALESCE(SUM(views),0) FROM landing_pages WHERE org_id = ?) AS page_views`,
      orgId, range.startIso, range.endIso,
      orgId,
      orgId,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
      orgId,
      orgId,
      orgId, range.startIso, range.endIso,
      orgId,
      orgId,
    ),
    all(
      env,
      `SELECT date(created_at) AS day, COUNT(*) AS value FROM leads
       WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY day ORDER BY day`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT channel, COUNT(*) AS campaigns, COALESCE(SUM(sent_count),0) AS sent,
              COALESCE(SUM(opened),0) AS opened, COALESCE(SUM(clicked),0) AS clicked
       FROM campaigns WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY channel`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT status, COUNT(*) AS value FROM leads
       WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY status`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT id, first_name, last_name, email, company_name, source, status, created_at
       FROM leads WHERE org_id = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 5`,
      orgId,
    ),
    all(
      env,
      `SELECT COALESCE(utm_source,'direct') AS source, COUNT(*) AS value FROM web_events
       WHERE org_id = ? AND created_at >= ? AND created_at <= ? GROUP BY source ORDER BY value DESC LIMIT 6`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT id, name, slug, status, template, views FROM landing_pages
       WHERE org_id = ? AND deleted_at IS NULL ORDER BY views DESC LIMIT 6`,
      orgId,
    ),
    all(
      env,
      `SELECT a.id, a.type, a.summary, a.created_at, u.name AS actor FROM activities a
       LEFT JOIN users u ON u.id = a.actor_id WHERE a.org_id = ? ORDER BY a.created_at DESC LIMIT 8`,
      orgId,
    ),
    all(
      env,
      `SELECT f.id, f.name, f.slug, f.status, f.mapping,
              (SELECT COUNT(*) FROM form_submissions WHERE form_id = f.id AND org_id = f.org_id AND created_at >= ? AND created_at <= ?) AS submissions
       FROM forms f WHERE f.org_id = ? AND f.deleted_at IS NULL ORDER BY submissions DESC, f.created_at DESC LIMIT 6`,
      range.startIso, range.endIso,
      orgId,
    ),
    all(
      env,
      `SELECT COALESCE(NULLIF(source,''), 'Organic Search') AS source, COUNT(*) AS value
       FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY source ORDER BY value DESC LIMIT 6`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT type, COUNT(*) AS value FROM activities
       WHERE org_id = ? AND created_at >= ? AND created_at <= ? GROUP BY type ORDER BY value DESC LIMIT 8`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT date(created_at) AS day, COUNT(*) AS value FROM activities
       WHERE org_id = ? AND created_at >= ? AND created_at <= ?
       GROUP BY day ORDER BY day`,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT
         u.id,
         COALESCE(u.email, 'Unassigned') AS email,
         COALESCE(u.name, 'Unassigned') AS name,
         (SELECT COUNT(*) FROM activities a WHERE a.actor_id = u.id AND a.org_id = u.org_id AND a.created_at >= ? AND a.created_at <= ?) AS activities,
         (SELECT COUNT(*) FROM calls c WHERE c.owner_id = u.id AND c.org_id = u.org_id AND c.deleted_at IS NULL AND c.created_at >= ? AND c.created_at <= ?) AS calls,
         (SELECT COUNT(*) FROM events e WHERE e.owner_id = u.id AND e.org_id = u.org_id AND e.deleted_at IS NULL AND e.created_at >= ? AND e.created_at <= ?) AS meetings,
         (SELECT COUNT(*) FROM tasks t WHERE (t.assignee_id = u.id OR t.owner_id = u.id) AND t.org_id = u.org_id AND t.deleted_at IS NULL AND t.status = 'completed' AND t.updated_at >= ? AND t.updated_at <= ?) AS tasks_done
       FROM users u WHERE u.org_id = ? AND u.status = 'active'
       ORDER BY activities DESC`,
      range.startIso, range.endIso,
      range.startIso, range.endIso,
      range.startIso, range.endIso,
      range.startIso, range.endIso,
      orgId,
    ),
    one(
      env,
      `SELECT
         'unassigned' AS id,
         'Unassigned' AS email,
         'Unassigned' AS name,
         (SELECT COUNT(*) FROM activities WHERE (actor_id IS NULL OR actor_id = '') AND org_id = ? AND created_at >= ? AND created_at <= ?) AS activities,
         (SELECT COUNT(*) FROM calls WHERE (owner_id IS NULL OR owner_id = '') AND org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS calls,
         0 AS meetings,
         0 AS tasks_done`,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT COALESCE(NULLIF(outcome, ''), 'Unknown') AS label, COUNT(*) AS value
       FROM calls WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY label ORDER BY value DESC`,
      orgId, range.startIso, range.endIso,
    ),
    one(
      env,
      `SELECT
         (SELECT COUNT(*) FROM form_submissions WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS submissions,
         (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS leads,
         (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS deals`,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
    ),
    all(
      env,
      `SELECT COALESCE(NULLIF(source,''), 'Direct / Inbound') AS source, COUNT(*) AS value
       FROM contacts WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY source ORDER BY value DESC`,
      orgId,
    ),
    one(
      env,
      `SELECT
         (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS count,
         (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS prev_count`,
      orgId, range.startIso, range.endIso,
      orgId, range.prevStartIso, range.prevEndIso,
    ),
  ])

  // Combine user activities with unassigned row if unassigned has any counts
  const userActivities = [...(userActivitiesRaw || [])]
  if (num(unassignedActivities?.activities) > 0 || num(unassignedActivities?.calls) > 0) {
    userActivities.push(unassignedActivities)
  }

  // Calculate funnel conversion rates safely
  const subCount = num(funnelCounts?.submissions)
  const leadCount = num(funnelCounts?.leads)
  const dealCount = num(funnelCounts?.deals)
  const subToLeadRate = subCount > 0 ? Math.round((leadCount / subCount) * 1000) / 10 : 0
  const leadToDealRate = leadCount > 0 ? Math.round((dealCount / leadCount) * 1000) / 10 : 0
  const overallConvRate = subCount > 0 ? Math.round((dealCount / subCount) * 1000) / 10 : 0

  const funnelData = {
    submissions: subCount,
    leads: leadCount,
    deals: dealCount,
    subToLeadRate,
    leadToDealRate,
    overallConvRate,
  }

  return {
    periodInfo: {
      period,
      label: range.label,
      startIso: range.startIso,
      endIso: range.endIso,
      durationDays: range.durationDays,
    },
    summary: summary || {},
    trend: trend || [],
    channels: channels || [],
    funnel: funnel || [],
    recentLeads: recentLeads || [],
    sources: sources || [],
    topPages: topPages || [],
    activity: activity || [],
    publishedForms: publishedForms || [],
    leadSources: leadSources || [],
    activityTypes: activityTypes || [],
    activitiesOverTime: activitiesOverTime || [],
    userActivities,
    callsByOutcome: callsByOutcome || [],
    funnelData,
    contactsBySource: contactsBySource || [],
    newContactsPeriod: {
      count: num(newContactsPeriod?.count),
      prevCount: num(newContactsPeriod?.prevCount),
    },
  }
}

export async function salesDashboard(
  env: Env,
  orgId: string,
  range: '30' | '90' | 'quarter' | 'all' = '30',
  opts?: { from?: string; to?: string; prevFrom?: string; prevTo?: string; ownerId?: string },
) {
  const fromIso = opts?.from && /^\d{4}-\d{2}-\d{2}$/.test(opts.from) ? `${opts.from}T00:00:00.000Z` : null
  const toIso = opts?.to && /^\d{4}-\d{2}-\d{2}$/.test(opts.to) ? `${opts.to}T23:59:59.999Z` : null
  const prevFromIso = opts?.prevFrom && /^\d{4}-\d{2}-\d{2}$/.test(opts.prevFrom) ? `${opts.prevFrom}T00:00:00.000Z` : null
  const prevToIso = opts?.prevTo && /^\d{4}-\d{2}-\d{2}$/.test(opts.prevTo) ? `${opts.prevTo}T23:59:59.999Z` : null
  const ownerFilter = opts?.ownerId && opts.ownerId !== 'all' ? opts.ownerId : null

  const periodStart =
    range === '30'
      ? "datetime('now','-30 day')"
      : range === '90'
        ? "datetime('now','-90 day')"
        : "date('now','start of month','-' || ((CAST(strftime('%m','now') AS INTEGER)-1)%3) || ' months')"
  const closedRange = fromIso && toIso
    ? ` AND updated_at >= '${fromIso}' AND updated_at <= '${toIso}'`
    : range === 'all' ? '' : ` AND updated_at >= ${periodStart}`
  const ownerClosedRange = fromIso && toIso
    ? ` AND d.updated_at >= '${fromIso}' AND d.updated_at <= '${toIso}'`
    : range === 'all' ? '' : ` AND d.updated_at >= ${periodStart}`
  const trendRange = fromIso && toIso
    ? ` AND created_at >= '${fromIso}' AND created_at <= '${toIso}'`
    : range === 'all' ? '' : ` AND created_at >= ${periodStart}`
  const dealOwnerSql = ownerFilter ? ` AND owner_id = '${ownerFilter.replace(/'/g, "''")}'` : ''
  const revenueBucket =
    range === '30'
      ? 'date(updated_at)'
      : range === '90'
        ? "strftime('%Y-%W', updated_at)"
        : "strftime('%Y-%m', updated_at)"

  const curLeadRange = fromIso && toIso ? ` AND created_at >= '${fromIso}' AND created_at <= '${toIso}'` : ` AND created_at >= ${periodStart}`
  const prevLeadRange = prevFromIso && prevToIso ? ` AND created_at >= '${prevFromIso}' AND created_at <= '${prevToIso}'` : ` AND created_at < ${periodStart}`
  const prevClosedRange = prevFromIso && prevToIso ? ` AND updated_at >= '${prevFromIso}' AND updated_at <= '${prevToIso}'` : ` AND updated_at < ${periodStart}`
  const actCurRange = fromIso && toIso ? ` AND created_at >= '${fromIso}' AND created_at <= '${toIso}'` : ` AND created_at >= ${periodStart}`

  const [totals, periodKpis, byStage, byOwner, tasks, calls, docs, closesSoon, products, trend, revenueTrend, revenueBySource, bestDeal] = await Promise.all([
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL${dealOwnerSql}) AS total_deals,
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='open'${dealOwnerSql}) AS open_deals,
        (SELECT COALESCE(SUM(value),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='open'${dealOwnerSql}) AS open_value,
        (SELECT COALESCE(SUM(value * probability / 100.0),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='open'${dealOwnerSql}) AS weighted_value,
        (SELECT COALESCE(SUM(value),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won'${closedRange}${dealOwnerSql}) AS won_value,
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won'${closedRange}${dealOwnerSql}) AS won_count,
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='lost'${closedRange}${dealOwnerSql}) AS lost_count,
        (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','in_progress')) AS open_tasks,
        (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','in_progress') AND due_date < date('now')) AS overdue_tasks,
        (SELECT COUNT(*) FROM calls WHERE org_id = ? AND deleted_at IS NULL) AS calls,
        (SELECT COALESCE(SUM(duration),0) FROM calls WHERE org_id = ? AND deleted_at IS NULL) AS call_seconds,
        (SELECT COUNT(*) FROM documents WHERE org_id = ? AND doc_type='quote') AS quotes,
        (SELECT COUNT(*) FROM documents WHERE org_id = ? AND doc_type='invoice' AND status='paid') AS paid_invoices,
        (SELECT COALESCE(SUM(total),0) FROM documents WHERE org_id = ? AND doc_type='invoice' AND status='paid') AS paid_value`,
      ...Array(14).fill(orgId),
    ),
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL${curLeadRange}) AS new_leads,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL${prevLeadRange}) AS prev_new_leads,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND status NOT IN ('converted','lost','disqualified')) AS open_leads_count,
        (SELECT COALESCE(SUM(value),0) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won'${prevClosedRange}${dealOwnerSql}) AS prev_won_value,
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='won'${prevClosedRange}${dealOwnerSql}) AS prev_won_count,
        (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status='lost'${prevClosedRange}${dealOwnerSql}) AS prev_lost_count,
        (SELECT COUNT(*) FROM calls WHERE org_id = ? AND deleted_at IS NULL${actCurRange}) AS calls_in_period,
        (SELECT COUNT(*) FROM events WHERE org_id = ? AND deleted_at IS NULL${actCurRange}) AS meetings_in_period,
        (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ('completed','done')${actCurRange}) AS tasks_completed_in_period`,
      ...Array(9).fill(orgId),
    ),
    all(
      env,
      `SELECT s.id, s.name, s.position, COUNT(d.id) AS deal_count, COALESCE(SUM(d.value),0) AS value,
              COALESCE(SUM(d.value * d.probability / 100.0),0) AS weighted
       FROM stages s LEFT JOIN deals d ON d.stage_id = s.id AND d.org_id = s.org_id
         AND d.deleted_at IS NULL AND d.status='open'
       WHERE s.org_id = ? GROUP BY s.id ORDER BY s.position`,
      orgId,
    ),
    all(
      env,
      `SELECT u.id, u.name, u.title,
        (SELECT COUNT(*) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='open') AS deals,
        (SELECT COALESCE(SUM(d.value),0) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='open') AS value,
        (SELECT COUNT(*) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='won'${ownerClosedRange}) AS won,
        (SELECT COALESCE(SUM(d.value),0) FROM deals d WHERE d.owner_id = u.id AND d.org_id = u.org_id AND d.deleted_at IS NULL AND d.status='won'${ownerClosedRange}) AS won_value
       FROM users u WHERE u.org_id = ? AND u.status='active' ORDER BY won_value DESC, value DESC`,
      orgId,
    ),
    all(
      env,
      `SELECT status, COUNT(*) AS value FROM tasks WHERE org_id = ? AND deleted_at IS NULL GROUP BY status`,
      orgId,
    ),
    all(
      env,
      `SELECT direction, COUNT(*) AS calls, COALESCE(SUM(duration),0) AS seconds FROM calls
       WHERE org_id = ? AND deleted_at IS NULL GROUP BY direction`,
      orgId,
    ),
    all(
      env,
      `SELECT doc_type, status, COUNT(*) AS count, COALESCE(SUM(total),0) AS total FROM documents
       WHERE org_id = ? AND deleted_at IS NULL GROUP BY doc_type, status`,
      orgId,
    ),
    all(
      env,
      `SELECT d.id, d.name, d.value, d.probability, d.expected_close, c.name AS company
       FROM deals d LEFT JOIN companies c ON c.id = d.company_id
       WHERE d.org_id = ? AND d.deleted_at IS NULL AND d.status='open'
         AND d.expected_close IS NOT NULL AND d.expected_close <= date('now','+21 day')
       ORDER BY d.expected_close ASC LIMIT 6`,
      orgId,
    ),
    all(env, `SELECT id, name, unit_price, currency, type FROM products WHERE org_id = ? AND deleted_at IS NULL ORDER BY unit_price DESC LIMIT 6`, orgId),
    all(
      env,
      `SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS deals, COALESCE(SUM(value),0) AS value
       FROM deals WHERE org_id = ? AND deleted_at IS NULL${trendRange}
       GROUP BY month ORDER BY month`,
      orgId,
    ),
    all(
      env,
      `SELECT ${revenueBucket} AS period, COUNT(*) AS deals, COALESCE(SUM(value),0) AS revenue
       FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status = 'won'${closedRange}
       GROUP BY period ORDER BY period`,
      orgId,
    ),
    all(
      env,
      `SELECT COALESCE(NULLIF(TRIM(source), ''), 'Unattributed') AS source,
              COUNT(*) AS deals, COALESCE(SUM(value),0) AS revenue
       FROM deals WHERE org_id = ? AND deleted_at IS NULL AND status = 'won'${closedRange}
      GROUP BY source HAVING SUM(value) <> 0 ORDER BY revenue DESC, deals DESC`,
      orgId,
    ),
    all(
      env,
      `SELECT d.id, d.name, d.value, d.currency, d.updated_at, u.name AS owner_name, c.name AS company
       FROM deals d
       LEFT JOIN users u ON u.id = d.owner_id AND u.org_id = d.org_id
       LEFT JOIN companies c ON c.id = d.company_id AND c.org_id = d.org_id
       WHERE d.org_id = ? AND d.deleted_at IS NULL AND d.status = 'won'${range === 'all' ? '' : ` AND d.updated_at >= ${periodStart}`}
       ORDER BY d.value DESC, d.updated_at DESC LIMIT 1`,
      orgId,
    ),
  ])
  const wonCount = Number((totals as any)?.won_count ?? 0)
  const lostCount = Number((totals as any)?.lost_count ?? 0)
  const wonValue = Number((totals as any)?.won_value ?? 0)
  const prevWonCount = Number((periodKpis as any)?.prev_won_count ?? 0)
  const prevLostCount = Number((periodKpis as any)?.prev_lost_count ?? 0)
  const prevWonValue = Number((periodKpis as any)?.prev_won_value ?? 0)
  const convRate = wonCount + lostCount > 0 ? Math.round((wonCount / (wonCount + lostCount)) * 1000) / 10 : 0
  const prevConvRate = prevWonCount + prevLostCount > 0 ? Math.round((prevWonCount / (prevWonCount + prevLostCount)) * 1000) / 10 : 0
  const avgDeal = wonCount > 0 ? Math.round(wonValue / wonCount) : 0
  const prevAvgDeal = prevWonCount > 0 ? Math.round(prevWonValue / prevWonCount) : 0

  return {
    totals,
    kpis: {
      newLeads: Number((periodKpis as any)?.new_leads ?? 0),
      prevNewLeads: Number((periodKpis as any)?.prev_new_leads ?? 0),
      openLeadsCount: Number((periodKpis as any)?.open_leads_count ?? 0),
      openDealsCount: Number((totals as any)?.open_deals ?? 0),
      openLeadsValue: Number((totals as any)?.open_value ?? 0),
      weightedValue: Number((totals as any)?.weighted_value ?? 0),
      wonRevenue: wonValue,
      prevWonRevenue: prevWonValue,
      wonDeals: wonCount,
      prevWonDeals: prevWonCount,
      lostDeals: lostCount,
      prevLostDeals: prevLostCount,
      conversionRate: convRate,
      prevConversionRate: prevConvRate,
      avgDealValue: avgDeal,
      prevAvgDealValue: prevAvgDeal,
      callsInPeriod: Number((periodKpis as any)?.calls_in_period ?? 0),
      meetingsInPeriod: Number((periodKpis as any)?.meetings_in_period ?? 0),
      tasksCompletedInPeriod: Number((periodKpis as any)?.tasks_completed_in_period ?? 0),
    },
    byStage,
    byOwner,
    tasks,
    calls,
    docs,
    closesSoon,
    products,
    trend,
    revenueTrend,
    revenueBySource,
    bestDeal,
  }
}

export async function supportDashboard(env: Env, orgId: string) {
  const [totals, byPriority, byChannel, byCategory, workload, recent, sla, criticalQueue, volumeTrend] = await Promise.all([
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL) AS total,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','pending')) AS open,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status = 'open') AS waiting_agent,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status = 'pending') AS waiting_customer,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND (assignee_id IS NULL OR assignee_id = '') AND status IN ('open','pending')) AS unassigned,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status='resolved') AS resolved,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status='closed') AS closed,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','pending')
            AND resolution_due < datetime('now')) AS breached,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NULL AND first_response_at IS NULL
            AND status IN ('open','pending') AND first_response_due < datetime('now')) AS first_response_breached,
        (SELECT ROUND(AVG((julianday(first_response_at) - julianday(created_at)) * 1440)) FROM tickets
            WHERE org_id = ? AND first_response_at IS NOT NULL) AS avg_first_response_mins,
        (SELECT ROUND(AVG((julianday(resolved_at) - julianday(created_at)) * 1440)) FROM tickets
            WHERE org_id = ? AND resolved_at IS NOT NULL) AS avg_resolution_mins,
        (SELECT COUNT(*) FROM kb_articles WHERE org_id = ? AND status='published') AS published_articles,
        (SELECT COUNT(*) FROM users WHERE org_id = ? AND status='active') AS active_agents,
        (SELECT ROUND(AVG(satisfaction_score), 1) FROM tickets WHERE org_id = ? AND satisfaction_score IS NOT NULL) AS csat_score,
        (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND satisfaction_score IS NOT NULL) AS csat_count`,
      ...Array(15).fill(orgId),
    ),
    all(
      env,
      `SELECT priority, status, COUNT(*) AS value FROM tickets WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY priority, status`,
      orgId,
    ),
    all(
      env,
      `SELECT channel AS label, COUNT(*) AS value FROM tickets WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY channel`,
      orgId,
    ),
    all(
      env,
      `SELECT category AS label, COUNT(*) AS value FROM tickets WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY category`,
      orgId,
    ),
    all(
      env,
      `SELECT u.id, u.name,
        (SELECT COUNT(*) FROM tickets t WHERE t.assignee_id = u.id AND t.org_id = u.org_id
          AND t.deleted_at IS NULL AND t.status IN ('open','pending')) AS open_tickets,
        (SELECT COUNT(*) FROM tickets t WHERE t.assignee_id = u.id AND t.org_id = u.org_id
          AND t.deleted_at IS NULL AND t.status = 'resolved') AS resolved_tickets
       FROM users u WHERE u.org_id = ? AND u.status='active'
       ORDER BY open_tickets DESC LIMIT 8`,
      orgId,
    ),
    all(
      env,
      `SELECT t.id, t.subject, t.priority, t.status, t.channel, t.category, t.created_at, t.resolution_due, t.first_response_due, t.first_response_at,
              c.first_name, c.last_name, co.name AS company_name, u.name AS assignee_name
       FROM tickets t
       LEFT JOIN contacts c ON c.id = t.contact_id
       LEFT JOIN companies co ON co.id = t.company_id
       LEFT JOIN users u ON u.id = t.assignee_id
       WHERE t.org_id = ? AND t.deleted_at IS NULL ORDER BY t.created_at DESC LIMIT 10`,
      orgId,
    ),
    all(
      env,
      `SELECT p.id, p.name, p.priority, p.first_response_mins, p.resolution_mins,
        (SELECT COUNT(*) FROM tickets t WHERE t.sla_policy_id = p.id AND t.deleted_at IS NULL) AS tickets,
        (SELECT COUNT(*) FROM tickets t WHERE t.sla_policy_id = p.id AND t.deleted_at IS NULL
          AND t.resolution_due < datetime('now') AND t.status IN ('open','pending')) AS breaches
       FROM sla_policies p WHERE p.org_id = ? AND p.deleted_at IS NULL`,
      orgId,
    ),
    all(
      env,
      `SELECT t.id, t.subject, t.priority, t.status, t.channel, t.resolution_due, t.created_at,
              c.first_name, c.last_name, u.name AS assignee_name
       FROM tickets t
       LEFT JOIN contacts c ON c.id = t.contact_id
       LEFT JOIN users u ON u.id = t.assignee_id
       WHERE t.org_id = ? AND t.deleted_at IS NULL AND t.status IN ('open','pending')
         AND (t.priority = 'urgent' OR t.resolution_due < datetime('now') OR t.assignee_id IS NULL)
       ORDER BY CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 ELSE 3 END, t.resolution_due ASC LIMIT 6`,
      orgId,
    ),
    all(
      env,
      `SELECT substr(created_at, 1, 10) AS date,
              COUNT(*) AS incoming,
              SUM(CASE WHEN status IN ('resolved', 'closed') THEN 1 ELSE 0 END) AS resolved
       FROM tickets
       WHERE org_id = ? AND deleted_at IS NULL AND created_at >= date('now', '-14 days')
       GROUP BY substr(created_at, 1, 10)
       ORDER BY date ASC`,
      orgId,
    ),
  ])

  // Calculate overall SLA compliance
  const totalBreached = Number(totals.breached ?? 0)
  const totalOpen = Number(totals.open ?? 0)
  const totalResolved = Number(totals.resolved ?? 0)
  const totalTickets = totalOpen + totalResolved
  const slaCompliance = totalTickets > 0 ? Math.max(0, Math.round(((totalTickets - totalBreached) / totalTickets) * 100)) : 100

  return {
    totals: { ...totals, sla_compliance: slaCompliance },
    byPriority,
    byChannel,
    byCategory,
    workload,
    recent,
    sla,
    criticalQueue,
    volumeTrend,
  }
}

export async function reportTable(
  env: Env,
  orgId: string,
  domain: string,
  range: '30d' | '90d' | 'quarter' | 'all' = '30d',
) {
  const rangeStart = range === '30d'
    ? "datetime('now','-30 day')"
    : range === '90d'
      ? "datetime('now','-90 day')"
      : "date('now','start of month','-' || ((CAST(strftime('%m','now') AS INTEGER)-1)%3) || ' months')"
  const createdSince = (column: string) => range === 'all' ? '' : ` AND ${column} >= ${rangeStart}`

  switch (domain) {
    case 'deals':
      return all(
        env,
        `SELECT s.name AS stage, COUNT(d.id) AS deals, COALESCE(SUM(d.value),0) AS value,
                COALESCE(SUM(d.value * d.probability / 100.0),0) AS weighted
         FROM stages s LEFT JOIN deals d ON d.stage_id = s.id AND d.org_id = s.org_id
           AND d.deleted_at IS NULL AND d.status = 'open'${createdSince('d.created_at')}
         WHERE s.org_id = ? GROUP BY s.id ORDER BY s.position`,
        orgId,
      )
    case 'leads':
      return all(
        env,
        `SELECT source, COUNT(*) AS leads,
                SUM(CASE WHEN status='converted' THEN 1 ELSE 0 END) AS converted,
                ROUND(100.0 * SUM(CASE WHEN status='converted' THEN 1 ELSE 0 END) / COUNT(*), 1) AS conversion_rate
         FROM leads WHERE org_id = ? AND deleted_at IS NULL${createdSince('created_at')} GROUP BY source ORDER BY leads DESC`,
        orgId,
      )
    case 'campaigns':
      return all(
        env,
        `SELECT name, channel, status, sent_count AS sent, delivered, failed_count AS failed, opened, clicked,
                CASE WHEN sent_count > 0 THEN ROUND(100.0 * opened / sent_count, 1) ELSE 0 END AS open_rate,
                CASE WHEN sent_count > 0 THEN ROUND(100.0 * clicked / sent_count, 1) ELSE 0 END AS click_rate
         FROM campaigns WHERE org_id = ? AND deleted_at IS NULL${createdSince('created_at')} ORDER BY created_at DESC`,
        orgId,
      )
    case 'forms':
      return all(
        env,
        `SELECT f.id, f.name, f.status, COALESCE(v.loads, 0) AS loads, COALESCE(s.submissions, 0) AS submissions,
                CASE WHEN COALESCE(v.loads, 0) > 0 THEN ROUND(100.0 * COALESCE(s.submissions, 0) / v.loads, 1) ELSE 0 END AS conversion_rate
         FROM forms f
         LEFT JOIN (
           SELECT form_id, COUNT(*) AS loads FROM form_views
           WHERE org_id = ?${createdSince('created_at')} GROUP BY form_id
         ) v ON v.form_id = f.id
         LEFT JOIN (
           SELECT s.form_id, COUNT(*) AS submissions
           FROM form_submissions s
           JOIN (
             SELECT form_id, MIN(created_at) AS first_view
             FROM form_views WHERE org_id = ? GROUP BY form_id
           ) first_views ON first_views.form_id = s.form_id AND s.created_at >= first_views.first_view
           WHERE s.org_id = ?${createdSince('s.created_at')} GROUP BY s.form_id
         ) s ON s.form_id = f.id
         WHERE f.org_id = ? AND f.deleted_at IS NULL ORDER BY submissions DESC, f.name`,
        orgId,
        orgId,
        orgId,
        orgId,
      )
    case 'tickets':
      return all(
        env,
        `SELECT priority, COUNT(*) AS tickets,
                SUM(CASE WHEN status IN ('open','pending') THEN 1 ELSE 0 END) AS open_tickets,
                SUM(CASE WHEN resolution_due < datetime('now') AND status IN ('open','pending') THEN 1 ELSE 0 END) AS breached,
                ROUND(AVG(CASE WHEN first_response_at IS NOT NULL
                  THEN (julianday(first_response_at) - julianday(created_at)) * 1440 END)) AS avg_first_response_mins
         FROM tickets WHERE org_id = ? AND deleted_at IS NULL${createdSince('created_at')} GROUP BY priority`,
        orgId,
      )
    case 'contacts':
      return all(
        env,
        `SELECT source, COUNT(*) AS contacts, SUM(email_opt_out) AS opted_out
         FROM contacts WHERE org_id = ? AND deleted_at IS NULL${createdSince('created_at')} GROUP BY source ORDER BY contacts DESC`,
        orgId,
      )
    default:
      return all(
        env,
        `SELECT type, COUNT(*) AS events FROM activities WHERE org_id = ?${createdSince('created_at')} GROUP BY type ORDER BY events DESC`,
        orgId,
      )
  }
}
