import type { Env } from './db'

type Row = Record<string, unknown>

async function all(env: Env, sql: string, ...binds: unknown[]): Promise<Row[]> {
  const { results } = await env.DB.prepare(sql).bind(...binds).all<Row>()
  return results
}

async function one(env: Env, sql: string, ...binds: unknown[]): Promise<Row> {
  return (await env.DB.prepare(sql).bind(...binds).first<Row>()) ?? {}
}

export type AnalyticsPeriodPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | '90d'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'last_quarter'
  | 'this_year'
  | 'last_year'
  | 'custom'

export interface AnalyticsDateRange {
  preset: string
  label: string
  startIso: string
  endIso: string
  prevStartIso: string
  prevEndIso: string
  durationDays: number
}

function num(val: unknown, fallback = 0): number {
  if (val === null || val === undefined) return fallback
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

export function computeAnalyticsDateRange(
  preset: string = '30d',
  fromStr?: string,
  toStr?: string,
): AnalyticsDateRange {
  const now = new Date()
  let start: Date
  let end: Date = new Date(now)
  let label = 'Last 30 Days'

  // Custom date handling
  if (fromStr && toStr) {
    const s = new Date(fromStr)
    const e = new Date(toStr)
    if (!isNaN(s.getTime()) && !isNaN(e.getTime())) {
      start = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate(), 0, 0, 0, 0))
      end = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate(), 23, 59, 59, 999))
      label = `${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}`
      const durationMs = Math.max(86400000, end.getTime() - start.getTime())
      const prevEnd = new Date(start.getTime() - 1)
      const prevStart = new Date(prevEnd.getTime() - durationMs)
      return {
        preset: 'custom',
        label,
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        prevStartIso: prevStart.toISOString(),
        prevEndIso: prevEnd.toISOString(),
        durationDays: Math.max(1, Math.round(durationMs / 86400000)),
      }
    }
  }

  const clean = preset.toLowerCase().replace(/[- ]/g, '_')

  switch (clean) {
    case 'today': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0))
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999))
      label = 'Today'
      break
    }
    case 'yesterday': {
      const y = new Date(now)
      y.setUTCDate(y.getUTCDate() - 1)
      start = new Date(Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), y.getUTCDate(), 0, 0, 0, 0))
      end = new Date(Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), y.getUTCDate(), 23, 59, 59, 999))
      label = 'Yesterday'
      break
    }
    case '7d':
    case 'last_7_days': {
      start = new Date(now.getTime() - 7 * 86400000)
      label = 'Last 7 Days'
      break
    }
    case '90d':
    case 'last_90_days': {
      start = new Date(now.getTime() - 90 * 86400000)
      label = 'Last 90 Days'
      break
    }
    case 'this_week': {
      const day = now.getUTCDay()
      const diff = (day + 6) % 7 // Monday as start of week
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff, 0, 0, 0, 0))
      label = 'This Week'
      break
    }
    case 'last_week': {
      const day = now.getUTCDay()
      const diff = (day + 6) % 7
      const lastMon = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff - 7, 0, 0, 0, 0))
      const lastSun = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff - 1, 23, 59, 59, 999))
      start = lastMon
      end = lastSun
      label = 'Last Week'
      break
    }
    case 'this_month': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0))
      label = 'This Month'
      break
    }
    case 'last_month': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0))
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999))
      label = 'Last Month'
      break
    }
    case 'this_quarter':
    case 'quarter': {
      const qMonth = Math.floor(now.getUTCMonth() / 3) * 3
      start = new Date(Date.UTC(now.getUTCFullYear(), qMonth, 1, 0, 0, 0, 0))
      label = 'This Quarter'
      break
    }
    case 'last_quarter': {
      const currentQMonth = Math.floor(now.getUTCMonth() / 3) * 3
      start = new Date(Date.UTC(now.getUTCFullYear(), currentQMonth - 3, 1, 0, 0, 0, 0))
      end = new Date(Date.UTC(now.getUTCFullYear(), currentQMonth, 0, 23, 59, 59, 999))
      label = 'Last Quarter'
      break
    }
    case 'this_year':
    case 'ytd': {
      start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0))
      label = 'This Year (YTD)'
      break
    }
    case 'last_year': {
      start = new Date(Date.UTC(now.getUTCFullYear() - 1, 0, 1, 0, 0, 0, 0))
      end = new Date(Date.UTC(now.getUTCFullYear() - 1, 11, 31, 23, 59, 59, 999))
      label = 'Last Year'
      break
    }
    case '30d':
    case 'last_30_days':
    default: {
      start = new Date(now.getTime() - 30 * 86400000)
      label = 'Last 30 Days'
      break
    }
  }

  const durationMs = Math.max(86400000, end.getTime() - start.getTime())
  const prevEnd = new Date(start.getTime() - 1)
  const prevStart = new Date(prevEnd.getTime() - durationMs)

  return {
    preset,
    label,
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    prevStartIso: prevStart.toISOString(),
    prevEndIso: prevEnd.toISOString(),
    durationDays: Math.max(1, Math.round(durationMs / 86400000)),
  }
}

/**
 * -----------------------------------------------------------------------------
 * CRM ANALYTICS SERVICE
 * Real-time aggregations for Contacts, Companies, Leads, and Activity Telemetry
 * -----------------------------------------------------------------------------
 */
export async function computeCRMAnalytics(
  env: Env,
  orgId: string,
  period = '30d',
  fromStr?: string,
  toStr?: string,
  ownerId?: string,
) {
  const range = computeAnalyticsDateRange(period, fromStr, toStr)
  const ownerClause = ownerId ? ' AND owner_id = ?' : ''
  const ownerParams = ownerId ? [ownerId] : []

  const [
    kpiCounts,
    prevKpiCounts,
    contactsBySource,
    contactsByStatus,
    contactsByIndustry,
    contactGrowthTrend,
    leadAcquisitionSources,
    leadFunnelStatus,
    companiesBySize,
    companiesByIndustry,
    topCompaniesByValue,
    activityTypeBreakdown,
    activityTrend,
    repActivityLeaderboard,
    leadAgingBreakdown,
  ] = await Promise.all([
    // Current period counts
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL${ownerClause}) AS total_contacts,
        (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}) AS new_contacts,
        (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND status = 'active'${ownerClause}) AS active_contacts,
        (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND status = 'inactive'${ownerClause}) AS inactive_contacts,
        (SELECT COUNT(*) FROM companies WHERE org_id = ? AND deleted_at IS NULL${ownerClause}) AS total_companies,
        (SELECT COUNT(*) FROM companies WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}) AS new_companies,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL${ownerClause}) AS total_leads,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}) AS new_leads,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND status = 'qualified'${ownerClause}) AS qualified_leads,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND status = 'converted'${ownerClause}) AS converted_leads,
        (SELECT COUNT(*) FROM activities WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS total_activities,
        (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status = 'completed' AND updated_at >= ? AND updated_at <= ?) AS completed_tasks,
        (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','in_progress')) AS open_tasks,
        (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NULL AND status IN ('open','in_progress') AND due_date < date('now')) AS overdue_tasks,
        (SELECT COUNT(*) FROM calls WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS total_calls,
        (SELECT COUNT(*) FROM events WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?) AS total_meetings`,
      orgId, ...ownerParams,
      orgId, range.startIso, range.endIso, ...ownerParams,
      orgId, ...ownerParams,
      orgId, ...ownerParams,
      orgId, ...ownerParams,
      orgId, range.startIso, range.endIso, ...ownerParams,
      orgId, ...ownerParams,
      orgId, range.startIso, range.endIso, ...ownerParams,
      orgId, ...ownerParams,
      orgId, ...ownerParams,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
      orgId,
      orgId,
      orgId, range.startIso, range.endIso,
      orgId, range.startIso, range.endIso,
    ),
    // Previous period counts for growth comparison
    one(
      env,
      `SELECT
        (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}) AS prev_contacts,
        (SELECT COUNT(*) FROM companies WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}) AS prev_companies,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}) AS prev_leads,
        (SELECT COUNT(*) FROM leads WHERE org_id = ? AND deleted_at IS NULL AND status = 'converted' AND updated_at >= ? AND updated_at <= ?${ownerClause}) AS prev_converted,
        (SELECT COUNT(*) FROM activities WHERE org_id = ? AND created_at >= ? AND created_at <= ?) AS prev_activities`,
      orgId, range.prevStartIso, range.prevEndIso, ...ownerParams,
      orgId, range.prevStartIso, range.prevEndIso, ...ownerParams,
      orgId, range.prevStartIso, range.prevEndIso, ...ownerParams,
      orgId, range.prevStartIso, range.prevEndIso, ...ownerParams,
      orgId, range.prevStartIso, range.prevEndIso,
    ),
    // Contacts by source
    all(
      env,
      `SELECT COALESCE(NULLIF(source,''), 'Direct / Inbound') AS label, COUNT(*) AS value
       FROM contacts WHERE org_id = ? AND deleted_at IS NULL${ownerClause}
       GROUP BY label ORDER BY value DESC LIMIT 8`,
      orgId, ...ownerParams,
    ),
    // Contacts by status
    all(
      env,
      `SELECT COALESCE(NULLIF(status,''), 'active') AS label, COUNT(*) AS value
       FROM contacts WHERE org_id = ? AND deleted_at IS NULL${ownerClause}
       GROUP BY label ORDER BY value DESC`,
      orgId, ...ownerParams,
    ),
    // Contacts by company industry
    all(
      env,
      `SELECT COALESCE(NULLIF(c.industry,''), 'Unspecified') AS label, COUNT(ct.id) AS value
       FROM contacts ct
       LEFT JOIN companies c ON c.id = ct.company_id AND c.org_id = ct.org_id AND c.deleted_at IS NULL
       WHERE ct.org_id = ? AND ct.deleted_at IS NULL
       GROUP BY label ORDER BY value DESC LIMIT 6`,
      orgId,
    ),
    // Contact acquisition trend (by day)
    all(
      env,
      `SELECT date(created_at) AS day, COUNT(*) AS value
       FROM contacts WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY day ORDER BY day`,
      orgId, range.startIso, range.endIso,
    ),
    // Leads by source
    all(
      env,
      `SELECT COALESCE(NULLIF(source,''), 'Website Form') AS label, COUNT(*) AS value
       FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}
       GROUP BY label ORDER BY value DESC LIMIT 8`,
      orgId, range.startIso, range.endIso, ...ownerParams,
    ),
    // Lead conversion funnel
    all(
      env,
      `SELECT status AS label, COUNT(*) AS value
       FROM leads WHERE org_id = ? AND deleted_at IS NULL AND created_at >= ? AND created_at <= ?${ownerClause}
       GROUP BY status`,
      orgId, range.startIso, range.endIso, ...ownerParams,
    ),
    // Companies by size
    all(
      env,
      `SELECT COALESCE(NULLIF(size,''), '1-10') AS label, COUNT(*) AS value
       FROM companies WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY label ORDER BY value DESC`,
      orgId,
    ),
    // Companies by industry
    all(
      env,
      `SELECT COALESCE(NULLIF(industry,''), 'Technology') AS label, COUNT(*) AS value
       FROM companies WHERE org_id = ? AND deleted_at IS NULL
       GROUP BY label ORDER BY value DESC LIMIT 7`,
      orgId,
    ),
    // Top companies by won deal value
    all(
      env,
      `SELECT c.id, c.name, c.domain, c.industry,
              COUNT(d.id) AS deals_won,
              COALESCE(SUM(d.value), 0) AS total_revenue
       FROM companies c
       JOIN deals d ON d.company_id = c.id AND d.org_id = c.org_id AND d.deleted_at IS NULL AND d.status = 'won'
       WHERE c.org_id = ? AND c.deleted_at IS NULL
       GROUP BY c.id ORDER BY total_revenue DESC LIMIT 5`,
      orgId,
    ),
    // Activity type breakdown
    all(
      env,
      `SELECT type AS label, COUNT(*) AS value
       FROM activities WHERE org_id = ? AND created_at >= ? AND created_at <= ?
       GROUP BY type ORDER BY value DESC LIMIT 8`,
      orgId, range.startIso, range.endIso,
    ),
    // Activity trend over time
    all(
      env,
      `SELECT date(created_at) AS day, COUNT(*) AS value
       FROM activities WHERE org_id = ? AND created_at >= ? AND created_at <= ?
       GROUP BY day ORDER BY day`,
      orgId, range.startIso, range.endIso,
    ),
    // Rep activity leaderboard
    all(
      env,
      `SELECT u.id, u.name, u.email, u.avatar_hue,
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
    // Lead aging breakdown (fresh <= 7d, active 8-30d, stale > 30d)
    all(
      env,
      `SELECT
         CASE
           WHEN (julianday('now') - julianday(created_at)) <= 7 THEN '0-7 Days (Fresh)'
           WHEN (julianday('now') - julianday(created_at)) <= 30 THEN '8-30 Days (Active)'
           ELSE '30+ Days (Stale)'
         END AS label,
         COUNT(*) AS value
       FROM leads WHERE org_id = ? AND deleted_at IS NULL AND status IN ('new', 'contacted')
       GROUP BY label ORDER BY value DESC`,
      orgId,
    ),
  ])

  // Conversion calculations
  const totalLeads = num(kpiCounts?.total_leads)
  const convertedLeads = num(kpiCounts?.converted_leads)
  const leadConvRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0

  const newContacts = num(kpiCounts?.new_contacts)
  const prevContacts = num(prevKpiCounts?.prev_contacts)
  const contactGrowth = prevContacts > 0 ? Math.round(((newContacts - prevContacts) / prevContacts) * 1000) / 10 : 0

  const newLeads = num(kpiCounts?.new_leads)
  const prevLeads = num(prevKpiCounts?.prev_leads)
  const leadGrowth = prevLeads > 0 ? Math.round(((newLeads - prevLeads) / prevLeads) * 1000) / 10 : 0

  const totalActs = num(kpiCounts?.total_activities)
  const prevActs = num(prevKpiCounts?.prev_activities)
  const actGrowth = prevActs > 0 ? Math.round(((totalActs - prevActs) / prevActs) * 1000) / 10 : 0

  return {
    dateRange: range,
    kpis: [
      {
        id: 'total_contacts',
        label: 'Total Contacts',
        value: num(kpiCounts?.total_contacts),
        prevValue: prevContacts,
        change: contactGrowth,
        trend: contactGrowth >= 0 ? 'up' : 'down',
        hint: `${newContacts} added in period`,
        drillDown: '/contacts',
      },
      {
        id: 'total_leads',
        label: 'Total Inbound Leads',
        value: totalLeads,
        prevValue: prevLeads,
        change: leadGrowth,
        trend: leadGrowth >= 0 ? 'up' : 'down',
        hint: `${num(kpiCounts?.qualified_leads)} qualified`,
        drillDown: '/leads',
      },
      {
        id: 'lead_conversion_rate',
        label: 'Lead Conversion Rate',
        value: `${leadConvRate}%`,
        rawValue: leadConvRate,
        prevValue: 0,
        change: 0,
        trend: 'up',
        hint: `${convertedLeads} converted to deals/accounts`,
        drillDown: '/leads?status=converted',
      },
      {
        id: 'total_companies',
        label: 'Active Companies',
        value: num(kpiCounts?.total_companies),
        prevValue: num(prevKpiCounts?.prev_companies),
        change: 0,
        trend: 'up',
        hint: `${num(kpiCounts?.new_companies)} new accounts added`,
        drillDown: '/companies',
      },
      {
        id: 'total_activities',
        label: 'Omnichannel Activities',
        value: totalActs,
        prevValue: prevActs,
        change: actGrowth,
        trend: actGrowth >= 0 ? 'up' : 'down',
        hint: `${num(kpiCounts?.total_calls)} calls · ${num(kpiCounts?.total_meetings)} meetings`,
        drillDown: '/marketing/activities',
      },
      {
        id: 'task_health',
        label: 'Completed Tasks',
        value: num(kpiCounts?.completed_tasks),
        prevValue: 0,
        change: 0,
        trend: 'up',
        hint: `${num(kpiCounts?.overdue_tasks)} overdue tasks`,
        drillDown: '/sales/tasks',
      },
    ],
    charts: {
      contactsBySource,
      contactsByStatus,
      contactsByIndustry,
      contactGrowthTrend,
      leadAcquisitionSources,
      leadFunnelStatus,
      companiesBySize,
      companiesByIndustry,
      topCompaniesByValue,
      activityTypeBreakdown,
      activityTrend,
      leadAgingBreakdown,
    },
    leaderboard: repActivityLeaderboard,
  }
}
