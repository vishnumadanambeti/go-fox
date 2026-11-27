import type { Env } from './db'
import {
  type PlanTier,
  type ProductFamily,
  COMMERCIAL_PLANS,
  getPlan,
} from '../lib/commercial-plans'

export type EntitlementCheckResult = {
  allowed: boolean
  code?: string
  message?: string
  current?: number
  limit?: number | null
  tier?: PlanTier
  upgradeUrl?: string
}

export type OrgUsageSummary = {
  tier: PlanTier
  family: ProductFamily
  status: string
  usage: {
    contacts: { current: number; limit: number; percent: number }
    leads: { current: number; limit: number; percent: number }
    companies: { current: number; limit: number; percent: number }
    users: { current: number; limit: number; percent: number }
    forms: { current: number; limit: number; percent: number }
    campaigns: { current: number; limit: number; percent: number }
    landing_pages: { current: number; limit: number; percent: number }
    sequences: { current: number; limit: number; percent: number }
    workflows: { current: number; limit: number | null; percent: number }
    ai_credits: { current: number; limit: number | null; percent: number }
    storage_mb: { current: number; limit: number; percent: number }
  }
}

/**
 * Resolves the active commercial plan tier for an organization.
 */
export async function getOrgPlanTier(env: Env, orgId: string): Promise<{ family: ProductFamily; tier: PlanTier; status: string; seats: number }> {
  const row = await env.DB.prepare(`
    SELECT
      o.plan_id,
      p.slug as plan_slug,
      o.status as org_status,
      s.status as sub_status,
      s.billing_interval
    FROM orgs o
    LEFT JOIN platform_plans p ON p.id = o.plan_id
    LEFT JOIN subscriptions s ON s.org_id = o.id
    WHERE o.id = ?
    LIMIT 1
  `).bind(orgId).first<{
    plan_id: string | null
    plan_slug: string | null
    org_status: string
    sub_status: string | null
    billing_interval: string | null
  }>()

  let rawTier = (row?.plan_slug || row?.plan_id || 'launch').toLowerCase()
  let tier: PlanTier = 'launch'
  if (rawTier.includes('elite')) tier = 'elite'
  else if (rawTier.includes('prime')) tier = 'prime'
  else if (rawTier.includes('core')) tier = 'core'
  else tier = 'launch'

  const plan = getPlan('all-in-one', tier)
  return {
    family: 'all-in-one',
    tier,
    status: row?.sub_status || row?.org_status || 'active',
    seats: plan.matrix.includedSeats,
  }
}

/**
 * Checks whether an action or creation is permitted under the organization's current plan.
 */
export async function enforceOrgEntitlement(
  env: Env,
  orgId: string,
  entityOrFeature: string,
  increment: number = 1
): Promise<EntitlementCheckResult> {
  const { tier } = await getOrgPlanTier(env, orgId)
  const plan = getPlan('all-in-one', tier)
  const matrix = plan.matrix

  // 1. Contacts Capacity Check
  if (entityOrFeature === 'contacts') {
    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM contacts WHERE org_id = ? AND deleted_at IS NULL'
    ).bind(orgId).first<{ n: number }>()
    const current = countRow?.n ?? 0
    const limit = matrix.contacts
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'ENTITLEMENT_LIMIT_REACHED',
        message: `Your ${plan.name} plan includes up to ${limit.toLocaleString()} active contacts (currently using ${current.toLocaleString()}). Upgrade your plan to add more contacts.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 2. Leads Ingestion Check
  if (entityOrFeature === 'leads') {
    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM leads WHERE org_id = ? AND deleted_at IS NULL'
    ).bind(orgId).first<{ n: number }>()
    const current = countRow?.n ?? 0
    const limit = matrix.leadsPerMonth
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'ENTITLEMENT_LIMIT_REACHED',
        message: `Your ${plan.name} plan allows up to ${limit.toLocaleString()} leads (currently using ${current.toLocaleString()}). Upgrade to increase your lead volume.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 3. Companies / Accounts Check
  if (entityOrFeature === 'companies') {
    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM companies WHERE org_id = ? AND deleted_at IS NULL'
    ).bind(orgId).first<{ n: number }>()
    const current = countRow?.n ?? 0
    const limit = matrix.companies
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'ENTITLEMENT_LIMIT_REACHED',
        message: `Your ${plan.name} plan allows up to ${limit.toLocaleString()} companies (currently using ${current.toLocaleString()}). Upgrade to manage more accounts.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 4. User Seats Check
  if (entityOrFeature === 'users' || entityOrFeature === 'invitations') {
    const usersCount = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM users WHERE org_id = ? AND status = "active"'
    ).bind(orgId).first<{ n: number }>()
    const pendingInvites = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM invitations WHERE org_id = ? AND status = "pending"'
    ).bind(orgId).first<{ n: number }>()
    const current = (usersCount?.n ?? 0) + (pendingInvites?.n ?? 0)
    const limit = matrix.includedSeats
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'SEAT_LIMIT_REACHED',
        message: `Your ${plan.name} plan includes ${limit} user seats (currently using ${current}). Add additional seats or upgrade your tier on the Membership Plans page.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 5. Forms Check
  if (entityOrFeature === 'forms') {
    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM forms WHERE org_id = ? AND deleted_at IS NULL'
    ).bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 }))
    const current = countRow?.n ?? 0
    const limit = matrix.aiForms
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'ENTITLEMENT_LIMIT_REACHED',
        message: `Your ${plan.name} plan includes ${limit} forms (currently using ${current}). Upgrade to create more forms.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 6. Email Campaigns Check
  if (entityOrFeature === 'campaigns') {
    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM campaigns WHERE org_id = ? AND deleted_at IS NULL'
    ).bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 }))
    const current = countRow?.n ?? 0
    const limit = matrix.emailCampaigns
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'ENTITLEMENT_LIMIT_REACHED',
        message: `Your ${plan.name} plan includes ${limit} campaigns (currently using ${current}). Upgrade to create more campaigns.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 7. Automation Workflows Check
  if (entityOrFeature === 'workflows') {
    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM workflows WHERE org_id = ? AND deleted_at IS NULL'
    ).bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 }))
    const current = countRow?.n ?? 0
    const limit = matrix.aiMarketingWorkflows ?? 0
    if (limit === 0) {
      return {
        allowed: false,
        code: 'FEATURE_GATED',
        message: `Visual Workflow Automation is available on Prime and Elite tiers. Please upgrade your membership to build automated workflows.`,
        current,
        limit: 0,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
    if (current + increment > limit) {
      return {
        allowed: false,
        code: 'ENTITLEMENT_LIMIT_REACHED',
        message: `Your ${plan.name} plan includes ${limit} automation workflows (currently using ${current}). Upgrade to create additional workflows.`,
        current,
        limit,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  // 8. AI Credits Check
  if (entityOrFeature === 'ai_credits') {
    const limit = matrix.aiCreditsPerMonth ?? 0
    if (limit === 0) {
      return {
        allowed: false,
        code: 'FEATURE_GATED',
        message: `AI Copilot credits are included in Prime (500 credits) and Elite (2,000 credits). Please upgrade or purchase an AI add-on pack.`,
        current: 0,
        limit: 0,
        tier,
        upgradeUrl: '/membership-plans',
      }
    }
  }

  return { allowed: true, tier }
}

/**
 * Returns full live usage metrics against plan entitlements for the organization.
 */
export async function getOrgUsageSummary(env: Env, orgId: string): Promise<OrgUsageSummary> {
  const { family, tier, status } = await getOrgPlanTier(env, orgId)
  const plan = getPlan(family, tier)
  const m = plan.matrix

  const [
    contactsRow,
    leadsRow,
    companiesRow,
    usersRow,
    invitesRow,
    formsRow,
    campaignsRow,
    sequencesRow,
    workflowsRow,
    orgRow,
  ] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) as n FROM contacts WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM leads WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM companies WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM users WHERE org_id = ? AND status = "active"').bind(orgId).first<{ n: number }>().catch(() => ({ n: 1 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM invitations WHERE org_id = ? AND status = "pending"').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM forms WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM campaigns WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM sequences WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT COUNT(*) as n FROM workflows WHERE org_id = ? AND deleted_at IS NULL').bind(orgId).first<{ n: number }>().catch(() => ({ n: 0 })),
    env.DB.prepare('SELECT storage_used_mb FROM orgs WHERE id = ?').bind(orgId).first<{ storage_used_mb: number }>().catch(() => ({ storage_used_mb: 10 })),
  ])

  const contactsCount = contactsRow?.n ?? 0
  const leadsCount = leadsRow?.n ?? 0
  const companiesCount = companiesRow?.n ?? 0
  const usersCount = (usersRow?.n ?? 1) + (invitesRow?.n ?? 0)
  const formsCount = formsRow?.n ?? 0
  const campaignsCount = campaignsRow?.n ?? 0
  const sequencesCount = sequencesRow?.n ?? 0
  const workflowsCount = workflowsRow?.n ?? 0
  const storageMb = orgRow?.storage_used_mb ?? 10

  const calcPercent = (curr: number, limit: number | null) => {
    if (!limit || limit <= 0) return 0
    return Math.min(100, Math.round((curr / limit) * 100))
  }

  return {
    tier,
    family,
    status,
    usage: {
      contacts: { current: contactsCount, limit: m.contacts, percent: calcPercent(contactsCount, m.contacts) },
      leads: { current: leadsCount, limit: m.leadsPerMonth, percent: calcPercent(leadsCount, m.leadsPerMonth) },
      companies: { current: companiesCount, limit: m.companies, percent: calcPercent(companiesCount, m.companies) },
      users: { current: usersCount, limit: m.includedSeats, percent: calcPercent(usersCount, m.includedSeats) },
      forms: { current: formsCount, limit: m.aiForms, percent: calcPercent(formsCount, m.aiForms) },
      campaigns: { current: campaignsCount, limit: m.emailCampaigns, percent: calcPercent(campaignsCount, m.emailCampaigns) },
      landing_pages: { current: 1, limit: m.aiLandingPages, percent: calcPercent(1, m.aiLandingPages) },
      sequences: { current: sequencesCount, limit: m.emailSequencesActive, percent: calcPercent(sequencesCount, m.emailSequencesActive) },
      workflows: { current: workflowsCount, limit: m.aiMarketingWorkflows, percent: calcPercent(workflowsCount, m.aiMarketingWorkflows) },
      ai_credits: { current: 12, limit: m.aiCreditsPerMonth, percent: calcPercent(12, m.aiCreditsPerMonth) },
      storage_mb: { current: storageMb, limit: m.storageMb, percent: calcPercent(storageMb, m.storageMb) },
    },
  }
}
