import React, { useState, useMemo } from 'react'
import { Search, GripVertical, Check, X, RotateCcw, Eye, EyeOff } from 'lucide-react'
import { Modal, Button, cx } from '../ui'

export type ColumnOption = {
  key: string
  label: string
  category: 'core' | 'details' | 'metadata'
  required?: boolean
}

export const ALL_CONTACT_COLUMNS: ColumnOption[] = [
  { key: 'name', label: 'Contact Name', category: 'core', required: true },
  { key: 'email', label: 'Email Address', category: 'core' },
  { key: 'phone', label: 'Phone Number', category: 'core' },
  { key: 'company_id', label: 'Company', category: 'core' },
  { key: 'designation', label: 'Job Title', category: 'details' },
  { key: 'owner_id', label: 'Contact Owner', category: 'core' },
  { key: 'status', label: 'Status', category: 'core' },
  { key: 'score', label: 'Lead / Engagement Score', category: 'details' },
  { key: 'source', label: 'Lead Source', category: 'details' },
  { key: 'tags', label: 'Tags', category: 'details' },
  { key: 'city', label: 'City', category: 'details' },
  { key: 'country', label: 'Country', category: 'details' },
  { key: 'created_at', label: 'Created Date', category: 'metadata' },
  { key: 'updated_at', label: 'Last Activity / Updated', category: 'metadata' },
  { key: 'email_opt_out', label: 'Email Opt-Out', category: 'details' },
]

export const DEFAULT_VISIBLE_COLUMNS = [
  'name',
  'email',
  'phone',
  'company_id',
  'designation',
  'owner_id',
  'status',
  'score',
  'created_at',
]

export function ManageColumnsModal({
  open,
  onClose,
  orderedColumns,
  visibleColumns,
  onApply,
}: {
  open: boolean
  onClose: () => void
  orderedColumns: string[]
  visibleColumns: string[] | Set<string>
  onApply: (newOrder: string[], newVisible: string[]) => void
}) {
  const [search, setSearch] = useState('')
  const [cols, setCols] = useState<string[]>(orderedColumns)
  const [visible, setVisible] = useState<Set<string>>(() => {
    return visibleColumns instanceof Set ? visibleColumns : new Set(visibleColumns || [])
  })
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null)

  // Reset internal state when opened
  React.useEffect(() => {
    if (open) {
      setCols(orderedColumns.length > 0 ? orderedColumns : ALL_CONTACT_COLUMNS.map((c) => c.key))
      setVisible(visibleColumns instanceof Set ? visibleColumns : new Set(visibleColumns || []))
      setSearch('')
    }
  }, [open, orderedColumns, visibleColumns])

  const colDict = useMemo(() => {
    const map = new Map<string, ColumnOption>()
    for (const c of ALL_CONTACT_COLUMNS) map.set(c.key, c)
    return map
  }, [])

  const filteredCols = useMemo(() => {
    if (!search.trim()) return cols
    const q = search.toLowerCase().trim()
    return cols.filter((key) => {
      const opt = colDict.get(key)
      return (opt?.label || key).toLowerCase().includes(q)
    })
  }, [cols, search, colDict])

  const toggleColumn = (key: string) => {
    const opt = colDict.get(key)
    if (opt?.required) return // required columns cannot be hidden
    setVisible((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleSelectAll = () => {
    setVisible(new Set(cols))
  }

  const handleDeselectAll = () => {
    // Keep only required columns
    const required = cols.filter((k) => colDict.get(k)?.required)
    setVisible(new Set(required))
  }

  const handleResetDefault = () => {
    setCols(ALL_CONTACT_COLUMNS.map((c) => c.key))
    setVisible(new Set(DEFAULT_VISIBLE_COLUMNS))
  }

  const handleDragStart = (idx: number) => {
    setDraggedIdx(idx)
  }

  const handleDragOver = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault()
    if (draggedIdx === null || draggedIdx === targetIdx) return
    const newCols = [...cols]
    const item = newCols.splice(draggedIdx, 1)[0]
    newCols.splice(targetIdx, 0, item)
    setCols(newCols)
    setDraggedIdx(targetIdx)
  }

  const handleDragEnd = () => {
    setDraggedIdx(null)
  }

  const handleSave = () => {
    onApply(cols, Array.from(visible))
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manage Contact Columns"
      size="md"
    >
      <div className="space-y-4">
        {/* Header Summary & Search */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-[12.5px] font-semibold text-ink">
            <span className="text-accent font-bold">{visible.size}</span> of {cols.length} columns visible
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-[11.5px] font-semibold text-accent hover:underline"
            >
              Select All
            </button>
            <span className="text-muted">•</span>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="text-[11.5px] font-semibold text-muted hover:text-ink"
            >
              Deselect All
            </button>
            <span className="text-muted">•</span>
            <button
              type="button"
              onClick={handleResetDefault}
              className="text-[11.5px] font-semibold text-muted hover:text-ink flex items-center gap-1"
            >
              <RotateCcw size={11} /> Reset Defaults
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            className="gx-input pl-8 text-[12.5px] h-9 w-full"
            placeholder="Search columns..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Column List with Drag-and-Drop Reordering */}
        <div className="max-h-80 overflow-y-auto gx-scroll divide-y divide-line border border-line rounded-xl bg-surface-2/30">
          {filteredCols.map((key, idx) => {
            const opt = colDict.get(key)
            const isVisible = visible.has(key)
            const isRequired = opt?.required

            return (
              <div
                key={key}
                draggable={!search.trim()}
                onDragStart={() => handleDragStart(idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragEnd={handleDragEnd}
                className={cx(
                  'flex items-center justify-between px-3 py-2 text-[12.5px] transition-colors select-none',
                  draggedIdx === idx ? 'bg-accent/15 opacity-60' : 'hover:bg-surface-2/60 bg-surface'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={cx(
                      'cursor-grab active:cursor-grabbing text-muted hover:text-ink p-1 rounded',
                      search.trim() && 'opacity-30 cursor-not-allowed'
                    )}
                    title={search.trim() ? 'Clear search to drag and reorder' : 'Drag to reorder column'}
                  >
                    <GripVertical size={14} />
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={isVisible}
                      disabled={isRequired}
                      onChange={() => toggleColumn(key)}
                      className="size-4 rounded border-line text-accent focus:ring-accent accent-[var(--color-accent)] cursor-pointer"
                    />
                    <span className={cx('truncate font-medium', isVisible ? 'text-ink' : 'text-muted line-through')}>
                      {opt?.label || key}
                    </span>
                  </label>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isRequired ? (
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-muted uppercase">
                      Mandatory
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => toggleColumn(key)}
                    disabled={isRequired}
                    className="p-1 text-muted hover:text-ink disabled:opacity-30"
                    title={isVisible ? 'Hide column' : 'Show column'}
                  >
                    {isVisible ? <Eye size={13} className="text-emerald-600" /> : <EyeOff size={13} />}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={handleSave}>
            <Check size={13} /> Apply Changes
          </Button>
        </div>
      </div>
    </Modal>
  )
}
