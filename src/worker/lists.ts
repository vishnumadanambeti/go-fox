import type { Env } from './db'

export type SmartListOperator =
  | 'is'
  | 'is_not'
  | 'contains'
  | 'does_not_contain'
  | 'starts_with'
  | 'ends_with'
  | 'is_empty'
  | 'is_not_empty'
  | 'gt'
  | 'lt'
  | 'before'
  | 'after'
  | 'between'
  | 'in'
  | 'not_in'

export type SmartListCondition = {
  field: string
  operator: SmartListOperator
  value: string
  valueTo?: string
}

export type SmartListGroup = {
  matchType: 'ALL' | 'ANY'
  conditions: SmartListCondition[]
}

export type SmartListCriteria = {
  matchType: 'ALL' | 'ANY'
  conditions?: SmartListCondition[]
  groups?: SmartListGroup[]
}

export type ListContact = {
  id: string
  first_name: string
  last_name: string | null
  email: string | null
  phone?: string | null
  company_name?: string | null
  city?: string | null
  country?: string | null
  source?: string | null
  email_opt_out: number
  status: string
  membership_id: string | null
}

type FieldDef = { sql: string; kind: 'text' | 'number' | 'date' }

const FIELD_DEFS: Record<string, FieldDef> = {
  // Canonical keys + legacy PascalCase keys for backward compatibility
  first_name: { sql: "LOWER(COALESCE(c.first_name, ''))", kind: 'text' },
  'First Name': { sql: "LOWER(COALESCE(c.first_name, ''))", kind: 'text' },
  last_name: { sql: "LOWER(COALESCE(c.last_name, ''))", kind: 'text' },
  'Last Name': { sql: "LOWER(COALESCE(c.last_name, ''))", kind: 'text' },
  full_name: { sql: "LOWER(TRIM(COALESCE(c.first_name, '') || ' ' || COALESCE(c.last_name, '')))", kind: 'text' },
  'Full Name': { sql: "LOWER(TRIM(COALESCE(c.first_name, '') || ' ' || COALESCE(c.last_name, '')))", kind: 'text' },
  Name: { sql: "LOWER(TRIM(COALESCE(c.first_name, '') || ' ' || COALESCE(c.last_name, '')))", kind: 'text' },
  email: { sql: "LOWER(COALESCE(c.email, ''))", kind: 'text' },
  Email: { sql: "LOWER(COALESCE(c.email, ''))", kind: 'text' },
  phone: { sql: "LOWER(COALESCE(c.phone, ''))", kind: 'text' },
  Phone: { sql: "LOWER(COALESCE(c.phone, ''))", kind: 'text' },
  company: { sql: "LOWER(COALESCE(co.name, ''))", kind: 'text' },
  Company: { sql: "LOWER(COALESCE(co.name, ''))", kind: 'text' },
  job_title: { sql: "LOWER(COALESCE(c.job_title, ''))", kind: 'text' },
  'Job Title': { sql: "LOWER(COALESCE(c.job_title, ''))", kind: 'text' },
  owner: { sql: "LOWER(COALESCE(u.name, ''))", kind: 'text' },
  Owner: { sql: "LOWER(COALESCE(u.name, ''))", kind: 'text' },
  country: { sql: "LOWER(COALESCE(c.country, ''))", kind: 'text' },
  Country: { sql: "LOWER(COALESCE(c.country, ''))", kind: 'text' },
  state: { sql: "LOWER(COALESCE(c.state, ''))", kind: 'text' },
  State: { sql: "LOWER(COALESCE(c.state, ''))", kind: 'text' },
  city: { sql: "LOWER(COALESCE(c.city, ''))", kind: 'text' },
  City: { sql: "LOWER(COALESCE(c.city, ''))", kind: 'text' },
  lead_source: { sql: "LOWER(COALESCE(c.source, ''))", kind: 'text' },
  'Lead Source': { sql: "LOWER(COALESCE(c.source, ''))", kind: 'text' },
  status: { sql: "LOWER(COALESCE(c.status, ''))", kind: 'text' },
  'Contact Status': { sql: "LOWER(COALESCE(c.status, ''))", kind: 'text' },
  Status: { sql: "LOWER(COALESCE(c.status, ''))", kind: 'text' },
  tags: { sql: "LOWER(COALESCE(c.tags, ''))", kind: 'text' },
  Tags: { sql: "LOWER(COALESCE(c.tags, ''))", kind: 'text' },
  score: { sql: 'COALESCE(c.score, 0)', kind: 'number' },
  Score: { sql: 'COALESCE(c.score, 0)', kind: 'number' },
  created_at: { sql: 'date(c.created_at)', kind: 'date' },
  'Created Date': { sql: 'date(c.created_at)', kind: 'date' },
  updated_at: { sql: 'date(c.updated_at)', kind: 'date' },
  'Updated Date': { sql: 'date(c.updated_at)', kind: 'date' },
  last_activity_at: { sql: 'date(COALESCE(c.last_activity_at, c.updated_at))', kind: 'date' },
  'Last Activity Date': { sql: 'date(COALESCE(c.last_activity_at, c.updated_at))', kind: 'date' },
}

const OPERATORS = new Set<SmartListOperator>([
  'is',
  'is_not',
  'contains',
  'does_not_contain',
  'starts_with',
  'ends_with',
  'is_empty',
  'is_not_empty',
  'gt',
  'lt',
  'before',
  'after',
  'between',
  'in',
  'not_in',
])

const UNARY_OPERATORS = new Set<SmartListOperator>(['is_empty', 'is_not_empty'])

function parseCondition(rawCondition: unknown): SmartListCondition | null {
  if (!rawCondition || typeof rawCondition !== 'object') return null
  const condition = rawCondition as Record<string, unknown>
  const field = condition.field
  const operator = condition.operator
  const text = typeof condition.value === 'string' ? condition.value.trim() : String(condition.value ?? '').trim()
  const valueTo = typeof condition.valueTo === 'string' ? condition.valueTo.trim() : undefined
  if (
    typeof field !== 'string' ||
    !Object.prototype.hasOwnProperty.call(FIELD_DEFS, field) ||
    typeof operator !== 'string' ||
    !OPERATORS.has(operator as SmartListOperator)
  ) {
    return null
  }
  const op = operator as SmartListOperator
  if (!UNARY_OPERATORS.has(op) && !text) return null
  if (op === 'between' && !valueTo) return null
  return { field, operator: op, value: text, valueTo }
}

export function parseSmartListCriteria(raw: unknown): SmartListCriteria | null {
  let value = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value) as unknown
    } catch {
      return null
    }
  }
  if (!value || typeof value !== 'object') return null

  const criteria = value as { matchType?: unknown; conditions?: unknown; groups?: unknown }
  if (criteria.matchType !== 'ALL' && criteria.matchType !== 'ANY') return null

  // Support nested condition groups
  if (Array.isArray(criteria.groups) && criteria.groups.length > 0) {
    const groups: SmartListGroup[] = []
    for (const rawGroup of criteria.groups) {
      if (!rawGroup || typeof rawGroup !== 'object') return null
      const g = rawGroup as { matchType?: unknown; conditions?: unknown }
      if (g.matchType !== 'ALL' && g.matchType !== 'ANY') return null
      if (!Array.isArray(g.conditions) || g.conditions.length === 0) return null
      const conds: SmartListCondition[] = []
      for (const c of g.conditions) {
        const parsed = parseCondition(c)
        if (!parsed) return null
        conds.push(parsed)
      }
      groups.push({ matchType: g.matchType, conditions: conds })
    }
    return { matchType: criteria.matchType, groups }
  }

  // Flat conditions (backward compatible)
  if (!Array.isArray(criteria.conditions) || criteria.conditions.length === 0) return null
  const conditions: SmartListCondition[] = []
  for (const rawCondition of criteria.conditions) {
    const parsed = parseCondition(rawCondition)
    if (!parsed) return null
    conditions.push(parsed)
  }
  return { matchType: criteria.matchType, conditions }
}

function compileCondition({ field, operator, value, valueTo }: SmartListCondition): { sql: string; binds: (string | number)[] } {
  const def = FIELD_DEFS[field]
  const col = def.sql
  const binds: (string | number)[] = []

  const normVal = (v: string): string | number => {
    if (def.kind === 'number') {
      const n = Number(v)
      return Number.isFinite(n) ? n : 0
    }
    if (def.kind === 'date') {
      if (/^last_(\d+)_days$/i.test(v)) {
        const days = Number(v.match(/^last_(\d+)_days$/i)?.[1] ?? 30)
        return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
      }
      return v.slice(0, 10)
    }
    return v.toLowerCase()
  }

  switch (operator) {
    case 'is':
      binds.push(normVal(value))
      return { sql: def.kind === 'text' ? `${col} = LOWER(?)` : `${col} = ?`, binds }
    case 'is_not':
      binds.push(normVal(value))
      return { sql: def.kind === 'text' ? `${col} != LOWER(?)` : `${col} != ?`, binds }
    case 'contains':
      binds.push(value.toLowerCase())
      return { sql: `INSTR(${col}, LOWER(?)) > 0`, binds }
    case 'does_not_contain':
      binds.push(value.toLowerCase())
      return { sql: `INSTR(${col}, LOWER(?)) = 0`, binds }
    case 'starts_with':
      binds.push(value.toLowerCase(), value.toLowerCase())
      return { sql: `SUBSTR(${col}, 1, LENGTH(?)) = LOWER(?)`, binds }
    case 'ends_with':
      binds.push(value.toLowerCase(), value.toLowerCase())
      return { sql: `SUBSTR(${col}, -LENGTH(?)) = LOWER(?)`, binds }
    case 'is_empty':
      return { sql: `(${col} IS NULL OR TRIM(CAST(${col} AS TEXT)) = '')`, binds }
    case 'is_not_empty':
      return { sql: `(${col} IS NOT NULL AND TRIM(CAST(${col} AS TEXT)) != '')`, binds }
    case 'gt':
    case 'after':
      binds.push(normVal(value))
      return { sql: `${col} > ?`, binds }
    case 'lt':
    case 'before':
      binds.push(normVal(value))
      return { sql: `${col} < ?`, binds }
    case 'between':
      binds.push(normVal(value), normVal(valueTo || value))
      return { sql: `${col} BETWEEN ? AND ?`, binds }
    case 'in': {
      const items = value.split(',').map((s) => normVal(s.trim())).filter((s) => s !== '')
      if (!items.length) return { sql: '1=0', binds }
      binds.push(...items)
      return { sql: `${col} IN (${items.map(() => '?').join(', ')})`, binds }
    }
    case 'not_in': {
      const items = value.split(',').map((s) => normVal(s.trim())).filter((s) => s !== '')
      if (!items.length) return { sql: '1=1', binds }
      binds.push(...items)
      return { sql: `${col} NOT IN (${items.map(() => '?').join(', ')})`, binds }
    }
  }
}

function smartListPredicate(criteria: SmartListCriteria): { sql: string; binds: (string | number)[] } {
  const binds: (string | number)[] = []
  if (criteria.groups?.length) {
    const groupSqls = criteria.groups.map((g) => {
      const exprs = g.conditions.map((cond) => {
        const compiled = compileCondition(cond)
        binds.push(...compiled.binds)
        return compiled.sql
      })
      return `(${exprs.join(g.matchType === 'ALL' ? ' AND ' : ' OR ')})`
    })
    return { sql: groupSqls.join(criteria.matchType === 'ALL' ? ' AND ' : ' OR '), binds }
  }

  const exprs = (criteria.conditions ?? []).map((cond) => {
    const compiled = compileCondition(cond)
    binds.push(...compiled.binds)
    return compiled.sql
  })
  return { sql: exprs.join(criteria.matchType === 'ALL' ? ' AND ' : ' OR '), binds }
}

export function buildSmartListFilter(raw: unknown): { sql: string; binds: (string | number)[] } | null {
  const criteria = parseSmartListCriteria(raw)
  return criteria ? smartListPredicate(criteria) : null
}

export async function previewSmartListContacts(
  env: Env,
  orgId: string,
  rawCriteria: unknown,
  limit = 50,
  offset = 0,
  search = '',
): Promise<{ data: ListContact[]; total: number } | null> {
  const predicate = buildSmartListFilter(rawCriteria)
  if (!predicate) return null
  const binds: (string | number)[] = [orgId, ...predicate.binds]
  let searchSql = ''
  if (search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`
    searchSql = ` AND (LOWER(COALESCE(c.first_name,'')) LIKE ? OR LOWER(COALESCE(c.last_name,'')) LIKE ? OR LOWER(COALESCE(c.email,'')) LIKE ? OR LOWER(COALESCE(co.name,'')) LIKE ?)`
    binds.push(term, term, term, term)
  }
  const fromAndWhere = `FROM contacts c
    LEFT JOIN companies co ON co.id = c.company_id AND co.org_id = c.org_id
    LEFT JOIN users u ON u.id = c.owner_id AND u.org_id = c.org_id
    WHERE c.org_id = ? AND c.deleted_at IS NULL AND (${predicate.sql})${searchSql}`

  const dataSql = `SELECT c.id, c.first_name, c.last_name, c.email, c.phone, co.name AS company_name, c.city, c.country, c.source, c.email_opt_out, c.status, NULL AS membership_id
    ${fromAndWhere} ORDER BY c.first_name, c.last_name LIMIT ? OFFSET ?`
  const countSql = `SELECT COUNT(*) AS n ${fromAndWhere}`

  const [rows, count] = await Promise.all([
    env.DB.prepare(dataSql).bind(...binds, limit, offset).all<ListContact>(),
    env.DB.prepare(countSql).bind(...binds).first<{ n: number }>(),
  ])
  return { data: rows.results, total: Number(count?.n ?? 0) }
}

export async function getListContacts(
  env: Env,
  orgId: string,
  listId: string,
  limit: number | null,
  offset = 0,
  search = '',
): Promise<{ type: string; data: ListContact[]; total: number } | null> {
  const list = await env.DB.prepare('SELECT type, criteria FROM lists WHERE id = ? AND org_id = ? AND deleted_at IS NULL')
    .bind(listId, orgId)
    .first<{ type: string; criteria: string | null }>()
  if (!list) return null

  const isSmart = list.type === 'dynamic' || list.type === 'smart'
  const binds: (string | number)[] = []
  let fromAndWhere: string
  if (isSmart) {
    const predicate = buildSmartListFilter(list.criteria)
    if (!predicate) return { type: 'dynamic', data: [], total: 0 }
    fromAndWhere = `FROM contacts c
      LEFT JOIN companies co ON co.id = c.company_id AND co.org_id = c.org_id
      LEFT JOIN users u ON u.id = c.owner_id AND u.org_id = c.org_id
      WHERE c.org_id = ? AND c.deleted_at IS NULL AND (${predicate.sql})`
    binds.push(orgId, ...predicate.binds)
  } else {
    fromAndWhere = `FROM list_members m
      JOIN contacts c ON c.id = m.entity_id AND c.org_id = m.org_id
      LEFT JOIN companies co ON co.id = c.company_id AND co.org_id = c.org_id
      WHERE m.org_id = ? AND m.list_id = ? AND m.entity_type = 'contact' AND c.deleted_at IS NULL`
    binds.push(orgId, listId)
  }

  if (search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`
    fromAndWhere += ` AND (LOWER(COALESCE(c.first_name,'')) LIKE ? OR LOWER(COALESCE(c.last_name,'')) LIKE ? OR LOWER(COALESCE(c.email,'')) LIKE ? OR LOWER(COALESCE(co.name,'')) LIKE ?)`
    binds.push(term, term, term, term)
  }

  const limitClause = limit === null ? '' : ` LIMIT ? OFFSET ?`
  const dataSql = isSmart
    ? `SELECT c.id, c.first_name, c.last_name, c.email, c.phone, co.name AS company_name, c.city, c.country, c.source, c.email_opt_out, c.status, NULL AS membership_id ${fromAndWhere} ORDER BY c.first_name, c.last_name${limitClause}`
    : `SELECT c.id, c.first_name, c.last_name, c.email, c.phone, co.name AS company_name, c.city, c.country, c.source, c.email_opt_out, c.status, m.id AS membership_id ${fromAndWhere} ORDER BY c.first_name, c.last_name${limitClause}`
  const countSql = `SELECT COUNT(*) AS n ${fromAndWhere}`

  const [rows, count] = await Promise.all([
    env.DB.prepare(dataSql).bind(...binds, ...(limit === null ? [] : [limit, offset])).all<ListContact>(),
    env.DB.prepare(countSql).bind(...binds).first<{ n: number }>(),
  ])
  return { type: isSmart ? 'dynamic' : 'static', data: rows.results, total: Number(count?.n ?? 0) }
}
