import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Filter, Plus, Trash2, Bookmark, Check, RotateCcw, Layers } from 'lucide-react'
import { Button, cx, Modal } from '../ui'
import { useApp } from '../../lib/app-context'
import { post, del } from '../../lib/api'
import type { FilterGroup, FilterCondition } from '../../worker/filter-engine'

export type FieldDefinition = {
  key: string
  label: string
  category: string
  type: 'text' | 'number' | 'date' | 'select' | 'boolean'
  options?: string[]
}

export const CONTACT_FILTER_FIELDS: FieldDefinition[] = [
  // Basic Information
  { key: 'first_name', label: 'First Name', category: 'Basic Information', type: 'text' },
  { key: 'last_name', label: 'Last Name', category: 'Basic Information', type: 'text' },
  { key: 'email', label: 'Email Address', category: 'Basic Information', type: 'text' },
  { key: 'phone', label: 'Phone Number', category: 'Basic Information', type: 'text' },
  { key: 'designation', label: 'Job Title', category: 'Basic Information', type: 'text' },
  { key: 'company_id', label: 'Company', category: 'Basic Information', type: 'select' },
  { key: 'address', label: 'Address', category: 'Basic Information', type: 'text' },
  { key: 'city', label: 'City', category: 'Basic Information', type: 'text' },
  { key: 'state', label: 'State / Province', category: 'Basic Information', type: 'text' },
  { key: 'country', label: 'Country', category: 'Basic Information', type: 'text' },

  // Organization
  { key: 'owner_id', label: 'Contact Owner', category: 'Contact Organization', type: 'select' },
  { key: 'status', label: 'Status', category: 'Contact Organization', type: 'select', options: ['active', 'lead', 'customer', 'inactive', 'archived'] },
  { key: 'source', label: 'Lead Source', category: 'Contact Organization', type: 'select', options: ['Inbound', 'Referral', 'Website', 'Outbound', 'Cold Outreach', 'Conference', 'Partner'] },
  { key: 'tags', label: 'Tags', category: 'Contact Organization', type: 'text' },

  // Engagement & Metrics
  { key: 'score', label: 'Engagement Score', category: 'Engagement & Metrics', type: 'number' },
  { key: 'email_opt_out', label: 'Email Opt-Out', category: 'Engagement & Metrics', type: 'boolean' },
  { key: 'created_at', label: 'Created Date', category: 'Engagement & Metrics', type: 'date' },
  { key: 'updated_at', label: 'Last Updated Date', category: 'Engagement & Metrics', type: 'date' },
]

export const OPERATORS_BY_TYPE = {
  text: [
    { key: 'contains', label: 'Contains' },
    { key: 'does_not_contain', label: "Doesn't contain" },
    { key: 'is', label: 'Is exactly' },
    { key: 'is_not', label: 'Is not' },
    { key: 'starts_with', label: 'Starts with' },
    { key: 'ends_with', label: 'Ends with' },
    { key: 'is_empty', label: 'Is empty' },
    { key: 'is_not_empty', label: 'Is not empty' },
  ],
  number: [
    { key: 'equals', label: 'Equals (=)' },
    { key: 'not_equals', label: 'Not equals (≠)' },
    { key: 'greater_than', label: 'Greater than (>)' },
    { key: 'less_than', label: 'Less than (<)' },
    { key: 'greater_than_or_equal', label: 'Greater or equal (≥)' },
    { key: 'less_than_or_equal', label: 'Less or equal (≤)' },
    { key: 'between', label: 'Between' },
    { key: 'is_empty', label: 'Is empty' },
    { key: 'is_not_empty', label: 'Is not empty' },
  ],
  date: [
    { key: 'is', label: 'On date' },
    { key: 'before', label: 'Before date' },
    { key: 'after', label: 'After date' },
    { key: 'between', label: 'Between dates' },
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
    { key: 'last_7_days', label: 'In last 7 days' },
    { key: 'last_30_days', label: 'In last 30 days' },
    { key: 'this_month', label: 'This month' },
  ],
  select: [
    { key: 'is', label: 'Is' },
    { key: 'is_not', label: 'Is not' },
    { key: 'is_any_of', label: 'Is any of' },
    { key: 'is_empty', label: 'Is not assigned' },
    { key: 'is_not_empty', label: 'Is assigned' },
  ],
  boolean: [
    { key: 'is_true', label: 'Is True / Yes' },
    { key: 'is_false', label: 'Is False / No' },
  ],
}

export const PRESET_SAVED_VIEWS = [
  { id: 'all', name: 'All Contacts', filter: { logic: 'AND', conditions: [] } as FilterGroup },
  {
    id: 'active_customers',
    name: 'Active Customers',
    filter: {
      logic: 'AND',
      conditions: [{ field: 'status', operator: 'is', value: 'active' }],
    } as FilterGroup,
  },
  {
    id: 'high_score',
    name: 'High Value Leads (Score ≥ 50)',
    filter: {
      logic: 'AND',
      conditions: [{ field: 'score', operator: 'greater_than_or_equal', value: 50 }],
    } as FilterGroup,
  },
  {
    id: 'recent_30d',
    name: 'New Contacts (Last 30 Days)',
    filter: {
      logic: 'AND',
      conditions: [{ field: 'created_at', operator: 'last_30_days' }],
    } as FilterGroup,
  },
]

export function AdvancedFilterDrawer({
  open,
  onClose,
  initialFilter,
  onApply,
}: {
  open: boolean
  onClose: () => void
  initialFilter: FilterGroup | null
  onApply: (filter: FilterGroup | null) => void
}) {
  const { meta, toast } = useApp()
  const [filter, setFilter] = useState<FilterGroup>(
    initialFilter || { logic: 'AND', conditions: [{ field: 'first_name', operator: 'contains', value: '' }] }
  )
  const [savedViews, setSavedViews] = useState<{ id: string; name: string; filter_config: string }[]>([])
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [newViewName, setNewViewName] = useState('')
  const [savingView, setSavingView] = useState(false)

  // Load custom saved views from server
  const loadSavedViews = async () => {
    try {
      const res = await fetch('/api/contacts/saved-views')
      if (res.ok) {
        const json = (await res.json()) as { data?: { id: string; name: string; filter_config: string }[] }
        setSavedViews(json.data ?? [])
      }
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (open) {
      if (initialFilter && (initialFilter.conditions?.length || initialFilter.groups?.length)) {
        setFilter(initialFilter)
      } else {
        setFilter({ logic: 'AND', conditions: [{ field: 'first_name', operator: 'contains', value: '' }] })
      }
      loadSavedViews()
    }
  }, [open, initialFilter])

  const handleApply = () => {
    // Clean empty conditions
    const cleaned = cleanFilterGroup(filter)
    onApply(cleaned)
    onClose()
  }

  const handleReset = () => {
    setFilter({ logic: 'AND', conditions: [] })
    onApply(null)
    onClose()
  }

  const handleSaveView = async () => {
    if (!newViewName.trim()) return
    setSavingView(true)
    try {
      await post('/api/contacts/saved-views', {
        name: newViewName.trim(),
        filter_config: JSON.stringify(cleanFilterGroup(filter) || { logic: 'AND', conditions: [] }),
      })
      toast(`Saved view "${newViewName.trim()}" created.`, 'good')
      setSaveModalOpen(false)
      setNewViewName('')
      loadSavedViews()
    } catch {
      toast('Failed to save view.', 'bad')
    } finally {
      setSavingView(false)
    }
  }

  const handleDeleteView = async (id: string, name: string) => {
    try {
      await del(`/api/contacts/saved-views/${id}`)
      toast(`Deleted view "${name}".`, 'good')
      loadSavedViews()
    } catch {
      toast('Failed to delete view.', 'bad')
    }
  }

  const applySavedView = (cfg: FilterGroup) => {
    setFilter(cfg)
    onApply(cleanFilterGroup(cfg))
    onClose()
  }

  if (!open) return null

  const drawerContent = (
    <>
      {/* Slide-over Scrim */}
      <div
        className="fixed inset-0 z-[90] bg-slate-950/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Slide-over Panel */}
      <aside
        className="fixed inset-y-0 right-0 z-[95] flex w-full max-w-lg flex-col bg-surface border-l border-line shadow-2xl animate-in slide-in-from-right duration-250 ease-out"
        role="dialog"
        aria-modal="true"
        aria-label="Advanced Filter Builder"
      >
        {/* Drawer Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Filter size={16} />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Advanced Filter Builder</h2>
              <p className="text-[11px] text-muted">Create nested multi-condition CRM queries</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="min-h-0 flex-1 overflow-y-auto gx-scroll p-5 space-y-5">
          {/* Saved Views Bar */}
          <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11.5px] font-semibold text-muted">
              <span className="flex items-center gap-1.5 text-ink">
                <Bookmark size={13} className="text-accent" /> Saved Views & Presets
              </span>
              <button
                type="button"
                onClick={() => setSaveModalOpen(true)}
                className="text-accent hover:underline text-[11px] font-bold flex items-center gap-1"
              >
                <Plus size={12} /> Save Current View
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRESET_SAVED_VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => applySavedView(v.filter)}
                  className="rounded-lg border border-line bg-surface hover:bg-surface-2 px-2.5 py-1 text-[11.5px] font-medium text-ink transition shadow-2xs hover:border-slate-400"
                >
                  {v.name}
                </button>
              ))}
              {savedViews.map((sv) => {
                let parsed: FilterGroup = { logic: 'AND', conditions: [] }
                try {
                  parsed = JSON.parse(sv.filter_config)
                } catch {}
                return (
                  <div
                    key={sv.id}
                    className="group inline-flex items-center rounded-lg border border-accent/30 bg-accent-soft/30 px-2 py-0.5 text-[11.5px] text-accent font-medium shadow-2xs"
                  >
                    <button type="button" onClick={() => applySavedView(parsed)} className="hover:underline">
                      {sv.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteView(sv.id, sv.name)}
                      className="ml-1.5 text-muted hover:text-danger opacity-60 group-hover:opacity-100"
                      title="Delete saved view"
                    >
                      <X size={11} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Root Filter Group */}
          <FilterGroupBuilder
            group={filter}
            onChange={setFilter}
            onRemove={null}
            isRoot
            meta={meta}
          />
        </div>

        {/* Drawer Footer Actions */}
        <div className="flex items-center justify-between border-t border-line bg-surface p-4 shrink-0">
          <Button size="sm" variant="ghost" onClick={handleReset} className="text-muted hover:text-ink">
            <RotateCcw size={13} /> Reset Filter
          </Button>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={handleApply}>
              <Check size={14} /> Apply Filters
            </Button>
          </div>
        </div>
      </aside>

      {/* Save View Modal */}
      <Modal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title="Save Current Filter as View"
      >
        <div className="space-y-3.5">
          <p className="text-[12px] text-muted">
            Save this configuration to quickly filter contacts anytime.
          </p>
          <div>
            <label className="text-[11.5px] font-semibold text-ink block mb-1">View Name</label>
            <input
              type="text"
              className="gx-input w-full text-[12.5px]"
              placeholder="e.g. VIP Customers - Europe"
              value={newViewName}
              onChange={(e) => setNewViewName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button size="sm" variant="ghost" onClick={() => setSaveModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleSaveView}
              disabled={!newViewName.trim()}
              loading={savingView}
            >
              Save View
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )

  return typeof document !== 'undefined' ? createPortal(drawerContent, document.body) : drawerContent
}

function FilterGroupBuilder({
  group,
  onChange,
  onRemove,
  isRoot = false,
  meta,
}: {
  group: FilterGroup
  onChange: (updated: FilterGroup) => void
  onRemove: (() => void) | null
  isRoot?: boolean
  meta: any
}) {
  const logic = group.logic || 'AND'
  const conditions = group.conditions || []
  const subGroups = group.groups || []

  const setLogic = (l: 'AND' | 'OR') => {
    onChange({ ...group, logic: l })
  }

  const addCondition = () => {
    onChange({
      ...group,
      conditions: [...conditions, { field: 'first_name', operator: 'contains', value: '' }],
    })
  }

  const updateCondition = (idx: number, updated: FilterCondition) => {
    const next = [...conditions]
    next[idx] = updated
    onChange({ ...group, conditions: next })
  }

  const removeCondition = (idx: number) => {
    const next = conditions.filter((_, i) => i !== idx)
    onChange({ ...group, conditions: next })
  }

  const addNestedGroup = () => {
    onChange({
      ...group,
      groups: [...subGroups, { logic: logic === 'AND' ? 'OR' : 'AND', conditions: [{ field: 'status', operator: 'is', value: 'active' }] }],
    })
  }

  const updateNestedGroup = (idx: number, updated: FilterGroup) => {
    const next = [...subGroups]
    next[idx] = updated
    onChange({ ...group, groups: next })
  }

  const removeNestedGroup = (idx: number) => {
    const next = subGroups.filter((_, i) => i !== idx)
    onChange({ ...group, groups: next })
  }

  return (
    <div
      className={cx(
        'rounded-xl border p-3.5 space-y-3 transition-colors',
        isRoot ? 'border-line bg-surface' : 'border-line/80 bg-surface-2/30 ml-3'
      )}
    >
      {/* Group Header: Logic Switcher + Remove */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11.5px] font-semibold text-muted uppercase tracking-wider">Match:</span>
          <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setLogic('AND')}
              className={cx(
                'rounded px-2.5 py-0.5 text-[11px] font-bold transition',
                logic === 'AND'
                  ? 'bg-accent text-white shadow-2xs'
                  : 'text-muted hover:text-ink'
              )}
            >
              ALL (AND)
            </button>
            <button
              type="button"
              onClick={() => setLogic('OR')}
              className={cx(
                'rounded px-2.5 py-0.5 text-[11px] font-bold transition',
                logic === 'OR'
                  ? 'bg-accent text-white shadow-2xs'
                  : 'text-muted hover:text-ink'
              )}
            >
              ANY (OR)
            </button>
          </div>
        </div>

        {!isRoot && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-danger"
          >
            <Trash2 size={12} /> Remove Group
          </button>
        )}
      </div>

      {/* Conditions list */}
      <div className="space-y-2">
        {conditions.map((cond, idx) => (
          <ConditionRow
            key={idx}
            condition={cond}
            onChange={(updated) => updateCondition(idx, updated)}
            onRemove={() => removeCondition(idx)}
            meta={meta}
          />
        ))}

        {conditions.length === 0 && subGroups.length === 0 && (
          <p className="text-[11.5px] text-muted italic py-1">No conditions in this block. Click Add Filter below.</p>
        )}
      </div>

      {/* Subgroups */}
      {subGroups.map((sub, idx) => (
        <FilterGroupBuilder
          key={idx}
          group={sub}
          onChange={(upd) => updateNestedGroup(idx, upd)}
          onRemove={() => removeNestedGroup(idx)}
          meta={meta}
        />
      ))}

      {/* Action Buttons: Add Condition, Add Nested Group */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={addCondition}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line px-2.5 py-1 text-[11.5px] font-bold text-accent hover:border-accent hover:bg-accent-soft/30 transition"
        >
          <Plus size={12} /> Add Condition
        </button>
        <button
          type="button"
          onClick={addNestedGroup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-muted hover:text-ink hover:bg-surface-2 transition"
        >
          <Layers size={12} /> Add Nested Group
        </button>
      </div>
    </div>
  )
}

function ConditionRow({
  condition,
  onChange,
  onRemove,
  meta,
}: {
  condition: FilterCondition
  onChange: (updated: FilterCondition) => void
  onRemove: () => void
  meta: any
}) {
  const fieldDef =
    CONTACT_FILTER_FIELDS.find((f) => f.key === condition.field) || CONTACT_FILTER_FIELDS[0]
  const fieldType = fieldDef.type
  const operators = OPERATORS_BY_TYPE[fieldType] || OPERATORS_BY_TYPE.text

  const handleFieldChange = (newFieldKey: string) => {
    const nextDef =
      CONTACT_FILTER_FIELDS.find((f) => f.key === newFieldKey) || CONTACT_FILTER_FIELDS[0]
    const nextOps = OPERATORS_BY_TYPE[nextDef.type] || OPERATORS_BY_TYPE.text
    onChange({
      field: newFieldKey,
      operator: nextOps[0]?.key || 'is',
      value: nextDef.type === 'number' ? 0 : '',
    })
  }

  const handleOperatorChange = (newOp: string) => {
    onChange({ ...condition, operator: newOp })
  }

  const handleValueChange = (val: any) => {
    onChange({ ...condition, value: val })
  }

  const isUnaryOperator = [
    'is_empty',
    'is_not_empty',
    'today',
    'yesterday',
    'last_7_days',
    'last_30_days',
    'this_month',
    'is_true',
    'is_false',
  ].includes(condition.operator)

  return (
    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap bg-surface-2/40 p-2 rounded-xl border border-line">
      {/* 1. Field Dropdown (Grouped by Category) */}
      <select
        value={condition.field}
        onChange={(e) => handleFieldChange(e.target.value)}
        className="gx-select h-8 text-[11.5px] font-semibold text-ink min-w-[130px] flex-1 sm:flex-none"
      >
        {Array.from(new Set(CONTACT_FILTER_FIELDS.map((f) => f.category))).map((cat) => (
          <optgroup key={cat} label={cat}>
            {CONTACT_FILTER_FIELDS.filter((f) => f.category === cat).map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {/* 2. Operator Dropdown */}
      <select
        value={condition.operator}
        onChange={(e) => handleOperatorChange(e.target.value)}
        className="gx-select h-8 text-[11.5px] font-semibold text-ink min-w-[110px] flex-1 sm:flex-none"
      >
        {operators.map((op) => (
          <option key={op.key} value={op.key}>
            {op.label}
          </option>
        ))}
      </select>

      {/* 3. Value Input (Adapts dynamically to field & operator) */}
      {!isUnaryOperator && (
        <div className="flex-1 min-w-[120px]">
          {condition.field === 'status' ? (
            <select
              value={condition.value ?? ''}
              onChange={(e) => handleValueChange(e.target.value)}
              className="gx-select h-8 text-[11.5px] w-full"
            >
              <option value="">Any Status</option>
              {fieldDef.options?.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.toUpperCase()}
                </option>
              ))}
            </select>
          ) : condition.field === 'owner_id' ? (
            <select
              value={condition.value ?? ''}
              onChange={(e) => handleValueChange(e.target.value)}
              className="gx-select h-8 text-[11.5px] w-full"
            >
              <option value="">Any Owner</option>
              {meta?.users?.map((u: any) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          ) : condition.field === 'company_id' ? (
            <select
              value={condition.value ?? ''}
              onChange={(e) => handleValueChange(e.target.value)}
              className="gx-select h-8 text-[11.5px] w-full"
            >
              <option value="">Any Company</option>
              {meta?.companies?.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : condition.field === 'source' ? (
            <select
              value={condition.value ?? ''}
              onChange={(e) => handleValueChange(e.target.value)}
              className="gx-select h-8 text-[11.5px] w-full"
            >
              <option value="">Any Source</option>
              {fieldDef.options?.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : fieldType === 'number' ? (
            <input
              type="number"
              value={condition.value ?? 0}
              onChange={(e) => handleValueChange(Number(e.target.value))}
              className="gx-input h-8 text-[11.5px] w-full"
              placeholder="0"
            />
          ) : fieldType === 'date' ? (
            <input
              type="date"
              value={condition.value ?? ''}
              onChange={(e) => handleValueChange(e.target.value)}
              className="gx-input h-8 text-[11.5px] w-full"
            />
          ) : (
            <input
              type="text"
              value={condition.value ?? ''}
              onChange={(e) => handleValueChange(e.target.value)}
              className="gx-input h-8 text-[11.5px] w-full"
              placeholder="Filter value..."
            />
          )}
        </div>
      )}

      {/* Delete Condition Button */}
      <button
        type="button"
        onClick={onRemove}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
        title="Remove condition"
      >
        <Trash2 size={13} />
      </button>
    </div>
  )
}

function cleanFilterGroup(g: FilterGroup): FilterGroup | null {
  const cleanedConditions = (g.conditions || []).filter((c) => {
    if (!c.field) return false
    const unary = [
      'is_empty',
      'is_not_empty',
      'today',
      'yesterday',
      'last_7_days',
      'last_30_days',
      'this_month',
      'is_true',
      'is_false',
    ].includes(c.operator)
    if (unary) return true
    return c.value !== undefined && c.value !== null && c.value !== ''
  })

  const cleanedSubGroups = (g.groups || [])
    .map(cleanFilterGroup)
    .filter((sub): sub is FilterGroup => sub !== null)

  if (!cleanedConditions.length && !cleanedSubGroups.length) return null

  return {
    logic: g.logic || 'AND',
    conditions: cleanedConditions,
    groups: cleanedSubGroups.length ? cleanedSubGroups : undefined,
  }
}
