import type { EntityDef } from './entities'

export type FilterCondition = {
  field: string
  operator: string
  value?: any
  value2?: any
}

export type FilterGroup = {
  logic?: 'AND' | 'OR'
  conditions?: FilterCondition[]
  groups?: FilterGroup[]
}

/**
 * Enterprise Filter AST to Parameterized SQL Compiler
 * Safely validates all field names against the entity whitelist and binds parameters safely.
 */
export function compileAdvancedFilter(
  def: EntityDef,
  rawFilter: string | FilterGroup | null | undefined,
  tableAlias?: string,
): { sql: string; binds: unknown[] } {
  if (!rawFilter) return { sql: '', binds: [] }

  let group: FilterGroup
  if (typeof rawFilter === 'string') {
    try {
      group = JSON.parse(rawFilter) as FilterGroup
    } catch {
      return { sql: '', binds: [] }
    }
  } else {
    group = rawFilter
  }

  // Whitelist all valid columns for this entity to prevent SQL injection
  const allowedCols = new Set<string>([
    ...(def.filters ?? []),
    ...(def.fields ?? []).map((f) => f.key),
    ...(def.list ?? []),
    'id',
    'created_at',
    'updated_at',
    'status',
    'score',
    'source',
    'city',
    'state',
    'country',
    'tags',
    'email_opt_out',
    'company_id',
    'owner_id',
    'first_name',
    'last_name',
    'email',
    'phone',
    'designation',
  ])

  const binds: unknown[] = []

  function compileGroup(g: FilterGroup): string {
    const logic = g.logic === 'OR' ? ' OR ' : ' AND '
    const parts: string[] = []

    // Compile conditions in this group
    if (Array.isArray(g.conditions)) {
      for (const cond of g.conditions) {
        if (!cond || !cond.field || !allowedCols.has(cond.field)) continue
        const col = tableAlias ? `${tableAlias}.${cond.field}` : cond.field
        const op = String(cond.operator || 'is').toLowerCase()
        const val = cond.value

        switch (op) {
          case 'is':
          case 'equals':
            if (val === null || val === undefined || val === '') {
              parts.push(`(${col} IS NULL OR ${col} = '')`)
            } else {
              parts.push(`${col} = ?`)
              binds.push(val)
            }
            break

          case 'is_not':
          case 'not_equals':
            if (val === null || val === undefined || val === '') {
              parts.push(`(${col} IS NOT NULL AND ${col} != '')`)
            } else {
              parts.push(`(${col} != ? OR ${col} IS NULL)`)
              binds.push(val)
            }
            break

          case 'contains':
            parts.push(`${col} LIKE ?`)
            binds.push(`%${val ?? ''}%`)
            break

          case 'does_not_contain':
            parts.push(`(${col} NOT LIKE ? OR ${col} IS NULL)`)
            binds.push(`%${val ?? ''}%`)
            break

          case 'starts_with':
            parts.push(`${col} LIKE ?`)
            binds.push(`${val ?? ''}%`)
            break

          case 'ends_with':
            parts.push(`${col} LIKE ?`)
            binds.push(`%${val ?? ''}`)
            break

          case 'is_empty':
            parts.push(`(${col} IS NULL OR ${col} = '')`)
            break

          case 'is_not_empty':
            parts.push(`(${col} IS NOT NULL AND ${col} != '')`)
            break

          case 'greater_than':
            parts.push(`${col} > ?`)
            binds.push(Number(val) || 0)
            break

          case 'less_than':
            parts.push(`${col} < ?`)
            binds.push(Number(val) || 0)
            break

          case 'greater_than_or_equal':
            parts.push(`${col} >= ?`)
            binds.push(Number(val) || 0)
            break

          case 'less_than_or_equal':
            parts.push(`${col} <= ?`)
            binds.push(Number(val) || 0)
            break

          case 'between': {
            const v1 = Number(val) || 0
            const v2 = Number(cond.value2) || 0
            parts.push(`(${col} >= ? AND ${col} <= ?)`)
            binds.push(Math.min(v1, v2), Math.max(v1, v2))
            break
          }

          case 'today':
            parts.push(`date(${col}) = date('now')`)
            break

          case 'yesterday':
            parts.push(`date(${col}) = date('now', '-1 day')`)
            break

          case 'last_7_days':
            parts.push(`${col} >= datetime('now', '-7 day')`)
            break

          case 'last_30_days':
            parts.push(`${col} >= datetime('now', '-30 day')`)
            break

          case 'this_month':
            parts.push(`strftime('%Y-%m', ${col}) = strftime('%Y-%m', 'now')`)
            break

          case 'before':
            parts.push(`${col} < ?`)
            binds.push(String(val))
            break

          case 'after':
            parts.push(`${col} > ?`)
            binds.push(String(val))
            break

          case 'is_any_of': {
            const items = Array.isArray(val)
              ? val.filter(Boolean)
              : String(val ?? '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            if (items.length > 0) {
              const qMarks = items.map(() => '?').join(', ')
              parts.push(`${col} IN (${qMarks})`)
              binds.push(...items)
            }
            break
          }

          case 'is_none_of': {
            const items = Array.isArray(val)
              ? val.filter(Boolean)
              : String(val ?? '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            if (items.length > 0) {
              const qMarks = items.map(() => '?').join(', ')
              parts.push(`(${col} NOT IN (${qMarks}) OR ${col} IS NULL)`)
              binds.push(...items)
            }
            break
          }

          case 'is_true':
            parts.push(`(${col} = 1 OR ${col} = '1' OR ${col} = 'true')`)
            break

          case 'is_false':
            parts.push(`(${col} = 0 OR ${col} = '0' OR ${col} = 'false' OR ${col} IS NULL)`)
            break

          default:
            parts.push(`${col} = ?`)
            binds.push(val)
            break
        }
      }
    }

    // Recursively compile nested groups
    if (Array.isArray(g.groups)) {
      for (const sub of g.groups) {
        const subSql = compileGroup(sub)
        if (subSql) parts.push(subSql)
      }
    }

    if (!parts.length) return ''
    return parts.length === 1 ? parts[0] : `(${parts.join(logic)})`
  }

  const finalSql = compileGroup(group)
  return { sql: finalSql, binds }
}
