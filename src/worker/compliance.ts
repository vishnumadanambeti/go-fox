import type { Env } from './db'
import { nowIso, uid } from './db'
import { audit } from './entities'

export interface ComplianceControl {
  id: string
  name: string
  status: 'available' | 'measured' | 'review_required'
  value: string
  description: string
  category: 'security' | 'privacy' | 'operations'
}

export interface ComplianceStatus {
  controls: ComplianceControl[]
  securityPosture: {
    atRestEncryption: string
    inTransitEncryption: string
    passwordHashing: string
    tenantIsolation: string
    csrfProtection: string
    securityHeaders: string
  }
  stats: {
    totalAuditLogs: number
    activeSessions: number
    softDeletedPendingPurge: number
    lastDsarExecution: string | null
    lastRetentionPurge: string | null
  }
}

/** Returns organization-scoped operational evidence. This is not a regulatory assessment. */
export async function getComplianceStatus(
  env: Env,
  orgId: string,
): Promise<ComplianceStatus> {
  const [auditCount, sessionCount, softDeleteCount, lastErasure, lastPurge] =
    await Promise.all([
      env.DB.prepare('SELECT COUNT(*) AS c FROM audit_logs WHERE org_id = ?')
        .bind(orgId)
        .first<{ c: number }>()
        .then((r) => r?.c ?? 0),
      env.DB.prepare(
        "SELECT COUNT(*) AS c FROM sessions WHERE org_id = ? AND expires_at > datetime('now')",
      )
        .bind(orgId)
        .first<{ c: number }>()
        .then((r) => r?.c ?? 0),
      env.DB.prepare(
        `SELECT (
          (SELECT COUNT(*) FROM contacts WHERE org_id = ? AND deleted_at IS NOT NULL) +
          (SELECT COUNT(*) FROM companies WHERE org_id = ? AND deleted_at IS NOT NULL) +
          (SELECT COUNT(*) FROM deals WHERE org_id = ? AND deleted_at IS NOT NULL) +
          (SELECT COUNT(*) FROM tickets WHERE org_id = ? AND deleted_at IS NOT NULL) +
          (SELECT COUNT(*) FROM tasks WHERE org_id = ? AND deleted_at IS NOT NULL)
        ) AS total`,
      )
        .bind(orgId, orgId, orgId, orgId, orgId)
        .first<{ total: number }>()
        .then((r) => r?.total ?? 0),
      env.DB.prepare(
        "SELECT created_at FROM audit_logs WHERE org_id = ? AND action = 'compliance.dsar.erasure' ORDER BY created_at DESC LIMIT 1",
      )
        .bind(orgId)
        .first<{ created_at: string }>(),
      env.DB.prepare(
        "SELECT created_at FROM audit_logs WHERE org_id = ? AND action = 'compliance.retention.purge' ORDER BY created_at DESC LIMIT 1",
      )
        .bind(orgId)
        .first<{ created_at: string }>(),
    ])

  const controls: ComplianceControl[] = [
    {
      id: 'audit-events',
      name: 'Audit events',
      status: 'measured',
      value: auditCount.toLocaleString(),
      description: 'Events currently recorded for this organization. The count does not establish tamper resistance.',
      category: 'operations',
    },
    {
      id: 'active-sessions',
      name: 'Unexpired sessions',
      status: 'measured',
      value: sessionCount.toLocaleString(),
      description: 'Session rows for this organization with an expiry later than the database clock.',
      category: 'security',
    },
    {
      id: 'deleted-records',
      name: 'Soft-deleted records',
      status: 'measured',
      value: softDeleteCount.toLocaleString(),
      description: 'Records marked deleted in the selected CRM tables and still present for review or purge.',
      category: 'privacy',
    },
    {
      id: 'data-export',
      name: 'Customer data export',
      status: 'available',
      value: 'Available',
      description: 'Prepare an organization-scoped export. Review the result and applicable request requirements before sharing it.',
      category: 'privacy',
    },
    {
      id: 'external-assessment',
      name: 'External framework assessment',
      status: 'review_required',
      value: 'Not assessed here',
      description: 'GoFox does not represent a certification, independent audit, or legal compliance determination.',
      category: 'privacy',
    },
  ]

  return {
    controls,
    securityPosture: {
      atRestEncryption: 'Provider-managed; verify current D1 and account configuration.',
      inTransitEncryption: 'Depends on deployment and custom-domain settings; no external scan result is stored here.',
      passwordHashing: 'PBKDF2 with SHA-256 and 100,000 iterations in the current Worker implementation.',
      tenantIsolation: 'This status endpoint and export queries are organization-scoped; other routes are not evaluated here.',
      csrfProtection: 'Same-origin and session-cookie controls exist in the Worker; no external assessment is recorded here.',
      securityHeaders: 'Review configured Worker headers; no external scanner grade is stored here.',
    },
    stats: {
      totalAuditLogs: auditCount,
      activeSessions: sessionCount,
      softDeletedPendingPurge: softDeleteCount,
      lastDsarExecution: lastErasure?.created_at ?? null,
      lastRetentionPurge: lastPurge?.created_at ?? null,
    },
  }
}

/** Collects the supported organization-scoped customer data fields for review. */
export async function exportDsarData(
  env: Env,
  orgId: string,
  actorId: string,
  email: string,
) {
  const normalizedEmail = email.toLowerCase().trim()
  const now = nowIso()
  const requestId = uid()

  const [contacts, leads, tickets, activities] = await Promise.all([
    env.DB.prepare(
      'SELECT id, first_name, last_name, email, phone, designation, department, city, country, tags, created_at, updated_at FROM contacts WHERE org_id = ? AND email = ?',
    )
      .bind(orgId, normalizedEmail)
      .all<Record<string, unknown>>(),
    env.DB.prepare(
      'SELECT id, first_name, last_name, email, phone, company_name, source, status, created_at, updated_at FROM leads WHERE org_id = ? AND email = ?',
    )
      .bind(orgId, normalizedEmail)
      .all<Record<string, unknown>>(),
    env.DB.prepare(
      `SELECT t.id, t.subject, t.status, t.priority, t.channel, t.category, t.created_at, t.resolved_at
       FROM tickets t
       LEFT JOIN contacts c ON c.id = t.contact_id
       WHERE t.org_id = ? AND (c.email = ? OR t.description LIKE ?)`,
    )
      .bind(orgId, normalizedEmail, `%${normalizedEmail}%`)
      .all<Record<string, unknown>>(),
    env.DB.prepare(
      'SELECT id, type, summary, created_at FROM activities WHERE org_id = ? AND summary LIKE ?',
    )
      .bind(orgId, `%${normalizedEmail}%`)
      .all<Record<string, unknown>>(),
  ])

  const archive = {
    exportType: 'GoFox customer data export',
    requestId,
    exportedAt: now,
    subjectEmail: normalizedEmail,
    organizationId: orgId,
    scope: ['matching contacts', 'matching leads', 'related ticket metadata', 'matching activity summaries'],
    reviewNote: 'This export covers only the listed data categories. Review its scope before using it to answer a legal request.',
    recordsSummary: {
      contactsFound: contacts.results?.length ?? 0,
      leadsFound: leads.results?.length ?? 0,
      ticketsFound: tickets.results?.length ?? 0,
      activitiesFound: activities.results?.length ?? 0,
    },
    personalData: {
      contacts: contacts.results ?? [],
      leads: leads.results ?? [],
      tickets: tickets.results ?? [],
      activities: activities.results ?? [],
    },
  }

  await audit(
    env,
    orgId,
    actorId,
    'compliance.dsar.export',
    'dsar_archive',
    requestId,
    null,
    { summary: archive.recordsSummary, timestamp: now },
  )

  return archive
}

/** Anonymizes supported contact, lead, and live-chat profile fields for one organization. */
export async function eraseSubjectData(
  env: Env,
  orgId: string,
  actorId: string,
  email: string,
  reason = 'Customer data erasure request',
) {
  const normalizedEmail = email.toLowerCase().trim()
  const now = nowIso()
  const requestId = uid()
  const anonymizedToken = `erased-${requestId.slice(0, 8)}@anonymized.internal`

  // Anonymize supported contact profile fields. Use only columns present in the CRM schema.
  const contactRes = await env.DB.prepare(
    `UPDATE contacts
     SET first_name = '[Anonymized]',
         last_name = 'Subject',
         designation = NULL,
         email = ?,
         email_opt_out = 1,
         phone = NULL,
         address = NULL,
         city = NULL,
         state = NULL,
         postal_code = NULL,
         country = NULL,
         linkedin = NULL,
         twitter = NULL,
         tags = 'customer-data-anonymized',
         photo_url = NULL,
         avatar_url = NULL,
         description = NULL,
         deleted_at = ?,
         updated_at = ?
     WHERE org_id = ? AND lower(email) = ?`,
  )
    .bind(anonymizedToken, now, now, orgId, normalizedEmail)
    .run()

  // Anonymize supported lead profile fields.
  const leadRes = await env.DB.prepare(
    `UPDATE leads
     SET first_name = '[Anonymized]',
         last_name = 'Subject',
         email = ?,
         phone = NULL,
         job_title = NULL,
         address = NULL,
         website = NULL,
         description = NULL,
         birthday = NULL,
         photo_url = NULL,
         avatar_url = NULL,
         opt_out = 1,
         deleted_at = ?,
         updated_at = ?
     WHERE org_id = ? AND lower(email) = ?`,
  )
    .bind(anonymizedToken, now, now, orgId, normalizedEmail)
    .run()

  // Replace the visitor identity where it matches the supplied organization and email.
  const chatRes = await env.DB.prepare(
    `UPDATE live_chat_sessions
     SET visitor_name = '[Anonymized visitor]',
         visitor_email = ?,
         contact_id = NULL,
         updated_at = ?
     WHERE org_id = ? AND lower(visitor_email) = ?`,
  )
    .bind(anonymizedToken, now, orgId, normalizedEmail)
    .run()

  const recordsAnonymized = {
    contacts: Number(contactRes.meta?.changes ?? 0),
    leads: Number(leadRes.meta?.changes ?? 0),
    liveChatSessions: Number(chatRes.meta?.changes ?? 0),
  }
  const totalAnonymized = Object.values(recordsAnonymized).reduce((sum, count) => sum + count, 0)

  // The audit event stores counts and the request reason, not the subject email.
  await audit(
    env,
    orgId,
    actorId,
    'compliance.dsar.erasure',
    'privacy_subject',
    requestId,
    null,
    {
      action: 'Supported customer profile fields anonymized',
      recordsAnonymized,
      reason,
      timestamp: now,
    },
  )

  return {
    ok: true,
    requestId,
    recordsAnonymized,
    recordsAffected: totalAnonymized,
    executedAt: now,
  }
}

/**
 * Enforces Enterprise Data Retention Schedules
 * Hard-deletes soft-deleted records older than retention threshold (e.g. 90 days).
 */
export async function purgeRetentionRecords(
  env: Env,
  orgId: string,
  actorId: string,
  retentionDays = 90,
) {
  const safeDays = Math.max(7, Math.min(730, retentionDays))
  const cutoff = `-${safeDays} day`
  const now = nowIso()

  const tables = [
    'contacts',
    'companies',
    'deals',
    'tickets',
    'tasks',
    'leads',
    'activities',
  ]
  let totalPurged = 0

  for (const table of tables) {
    try {
      const res = await env.DB.prepare(
        `DELETE FROM ${table} WHERE org_id = ? AND deleted_at IS NOT NULL AND deleted_at < datetime('now', ?)`,
      )
        .bind(orgId, cutoff)
        .run()
      totalPurged += Number(res.meta?.changes ?? 0)
    } catch {
      // Table might not have softDelete column
    }
  }

  await audit(
    env,
    orgId,
    actorId,
    'compliance.retention.purge',
    'retention_policy',
    orgId,
    null,
    {
      retentionDays: safeDays,
      recordsPurged: totalPurged,
      executedAt: now,
    },
  )

  return {
    ok: true,
    retentionDays: safeDays,
    recordsPurged: totalPurged,
    executedAt: now,
  }
}
