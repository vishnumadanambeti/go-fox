import { useState, useEffect, useRef, useMemo, type ReactNode } from 'react'
import {
  GripVertical,
  MoreHorizontal,
  Download,
  Filter,
  Calendar,
  Maximize2,
  Minimize2,
  Check,
  RotateCcw,
  SlidersHorizontal,
  FileSpreadsheet,
  FileJson,
  FileText,
  Copy,
  Plus,
  X,
  Eye,
  EyeOff,
  MoveHorizontal,
  Search,
  Sliders,
  Printer,
  Sparkles,
} from 'lucide-react'
import { cx, Button, Modal, Drawer } from './ui'
import { useApp } from '../lib/app-context'
import { get, put } from '../lib/api'

/* --------------------------------------------------------------------------
   Types
   -------------------------------------------------------------------------- */
export type CardSpan = 1 | 2 | 3 | 4
export type CardHeight = 'compact' | 'normal' | 'tall' | 'spacious'

export interface DashboardCardConfig {
  id: string
  title: string
  subtitle?: string
  defaultSpan?: CardSpan
  defaultHeight?: CardHeight
  minSpan?: CardSpan
  maxSpan?: CardSpan
  category?: 'executive' | 'sales' | 'marketing' | 'operations' | 'team' | 'insights' | 'kpi' | 'chart' | 'custom'
  hidden?: boolean
  exportData?: () => Record<string, any> | Array<Record<string, any>>
}

export interface DashboardLayoutState {
  order: string[]
  spans: Record<string, CardSpan>
  heights?: Record<string, CardHeight>
  hidden: Record<string, boolean>
}

export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | 'quarter'
  | 'year'
  | 'all'
  | 'custom'

export interface DateRangeValue {
  preset: DateFilterPreset
  startDate?: string
  endDate?: string
  label: string
}

/* --------------------------------------------------------------------------
   Date Range Filter Component (13 Presets + Interactive Custom Date Modal)
   -------------------------------------------------------------------------- */
export function DashboardDateFilter({
  value,
  onChange,
  className,
}: {
  value: DateRangeValue
  onChange: (val: DateRangeValue) => void
  className?: string
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customStart, setCustomStart] = useState(
    value.startDate || new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  )
  const [customEnd, setCustomEnd] = useState(value.endDate || new Date().toISOString().slice(0, 10))
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      window.addEventListener('mousedown', handleOutsideClick)
      return () => window.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [dropdownOpen])

  const presets: Array<{ id: DateFilterPreset; label: string }> = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: '7d', label: 'Last 7 Days' },
    { id: '30d', label: 'Last 30 Days' },
    { id: 'this_month', label: 'This Month' },
    { id: 'last_month', label: 'Last Month' },
    { id: 'quarter', label: 'This Quarter' },
    { id: 'year', label: 'Year to Date (YTD)' },
    { id: 'all', label: 'All Time' },
    { id: 'custom', label: 'Custom Range…' },
  ]

  const handleSelectPreset = (preset: DateFilterPreset) => {
    if (preset === 'custom') {
      setCustomOpen(true)
      setDropdownOpen(false)
      return
    }

    const now = new Date()
    let startDate = ''
    let endDate = now.toISOString().slice(0, 10)
    let label = presets.find((p) => p.id === preset)?.label || 'Last 30 Days'

    switch (preset) {
      case 'today':
        startDate = endDate
        break
      case 'yesterday': {
        const y = new Date(Date.now() - 86400000)
        startDate = y.toISOString().slice(0, 10)
        endDate = startDate
        break
      }
      case '7d':
        startDate = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
        break
      case '30d':
        startDate = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
        break
      case 'this_month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
        break
      case 'last_month':
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 10)
        endDate = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().slice(0, 10)
        break
      case 'quarter':
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).toISOString().slice(0, 10)
        break
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10)
        break
      case 'all':
        startDate = '2020-01-01'
        break
    }

    onChange({ preset, startDate, endDate, label })
    setDropdownOpen(false)
  }

  const handleApplyCustom = () => {
    if (!customStart || !customEnd) return
    const label = `${customStart} – ${customEnd}`
    onChange({
      preset: 'custom',
      startDate: customStart,
      endDate: customEnd,
      label,
    })
    setCustomOpen(false)
  }

  return (
    <div className={cx('relative inline-block text-left', className)} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setDropdownOpen((v) => !v)}
        className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink hover:border-[#FF641E] hover:text-[#FF641E] transition-all shadow-2xs cursor-pointer active:scale-98"
      >
        <Calendar size={13} className="text-[#FF641E]" />
        <span className="truncate max-w-[140px] sm:max-w-[200px]">{value.label}</span>
        <span className="rounded bg-orange-50 border border-orange-200 px-1 py-0.2 text-[9.5px] font-bold text-[#FF641E] uppercase">
          {value.preset === 'custom' ? 'Custom' : value.preset}
        </span>
      </button>

      {/* Date Presets Dropdown */}
      {dropdownOpen && (
        <div className="absolute right-0 top-full mt-1.5 z-50 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-xl animate-in fade-in zoom-in-95">
          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted">
            Date Range Presets
          </div>
          <div className="space-y-0.5 max-h-64 overflow-y-auto gx-scroll">
            {presets.map((p) => {
              const active = value.preset === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={cx(
                    'flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs text-left transition cursor-pointer',
                    active
                      ? 'bg-orange-50 font-bold text-[#FF641E]'
                      : 'text-ink hover:bg-surface-2 hover:text-[#FF641E]'
                  )}
                >
                  <span>{p.label}</span>
                  {active && <Check size={13} strokeWidth={3} className="text-[#FF641E]" />}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Custom Range Picker Modal */}
      {customOpen && (
        <Modal
          open={customOpen}
          onClose={() => setCustomOpen(false)}
          title="Select Custom Date Window"
          size="sm"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button size="sm" onClick={() => setCustomOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" onClick={handleApplyCustom}>
                Apply Range
              </Button>
            </div>
          }
        >
          <div className="space-y-4 py-2">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Start Date (From)</label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface p-2 text-xs text-ink focus:border-[#FF641E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">End Date (To)</label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface p-2 text-xs text-ink focus:border-[#FF641E] focus:outline-none"
              />
            </div>
            <p className="text-[11.5px] text-muted">
              Metrics across all dashboard cards will dynamically aggregate between the selected bounds.
            </p>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* --------------------------------------------------------------------------
   Export Utilities (CSV, PDF, JSON)
   -------------------------------------------------------------------------- */
export function exportCardToCsv(filename: string, data: Record<string, any> | Array<Record<string, any>>) {
  const rows = Array.isArray(data) ? data : [data]
  if (!rows.length) return

  const headers = Object.keys(rows[0])
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? ''
          const str = typeof val === 'object' ? JSON.stringify(val) : String(val)
          return `"${str.replace(/"/g, '""')}"`
        })
        .join(',')
    ),
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportCardToJson(filename: string, data: any) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportCardToPdf(title: string, subtitle?: string, data?: any) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  const rows = Array.isArray(data) ? data : typeof data === 'object' && data ? [data] : []
  let tableHtml = ''
  if (rows.length > 0) {
    const headers = Object.keys(rows[0])
    tableHtml = `
      <table>
        <thead>
          <tr>${headers.map((h) => `<th>${h.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map((r) => `<tr>${headers.map((h) => `<td>${typeof r[h] === 'object' ? JSON.stringify(r[h]) : r[h] ?? '—'}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    `
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>GoFox Executive Report — ${title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #17243A; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #FF641E; padding-bottom: 16px; margin-bottom: 24px; }
          .brand { font-size: 26px; font-weight: 900; color: #FF641E; letter-spacing: -0.5px; }
          .title { font-size: 22px; font-weight: 800; margin-bottom: 4px; color: #142B4A; }
          .subtitle { color: #64748B; font-size: 13px; margin-bottom: 20px; }
          .meta { font-size: 12px; color: #64748B; font-weight: 500; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th { text-align: left; padding: 10px 12px; background: #F8FAFC; border-bottom: 1px solid #E2E8F0; font-size: 11px; font-weight: 700; color: #64748B; }
          td { padding: 10px 12px; border-bottom: 1px solid #E2E8F0; color: #172033; }
          .footer { margin-top: 50px; border-top: 1px solid #E2E8F0; padding-top: 16px; font-size: 11px; color: #94A3B8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">GoFox CRM</div>
          <div class="meta">Exported ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</div>
        </div>
        <div class="title">${title}</div>
        <div class="subtitle">${subtitle || 'Executive Intelligence & Operational Telemetry'}</div>
        ${tableHtml}
        <div class="footer">GoFox CRM Enterprise Dossier · Confidential & Proprietary Telemetry</div>
      </body>
    </html>
  `
  printWindow.document.write(html)
  printWindow.document.close()
  setTimeout(() => {
    printWindow.print()
  }, 250)
}

/* --------------------------------------------------------------------------
   Customizable Dashboard Card Wrapper
   Supports: Drag Reorder, Interactive Bottom & Corner Drag to Resize, Export CSV/PDF/JSON
   -------------------------------------------------------------------------- */
export function DashboardCard({
  id,
  title,
  subtitle,
  span = 1,
  height = 'normal',
  onSpanChange,
  onHeightChange,
  onExportCsv,
  onExportJson,
  onExportPdf,
  onFilterClick,
  onHide,
  children,
  className,
  isDragging = false,
  dragHandleProps,
}: {
  id: string
  title: string
  subtitle?: string
  span?: CardSpan
  height?: CardHeight
  onSpanChange?: (newSpan: CardSpan) => void
  onHeightChange?: (newHeight: CardHeight) => void
  onExportCsv?: () => void
  onExportJson?: () => void
  onExportPdf?: () => void
  onFilterClick?: () => void
  onHide?: () => void
  children: ReactNode
  className?: string
  isDragging?: boolean
  dragHandleProps?: Record<string, any>
}) {
  const { toast } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const [filterModalOpen, setFilterModalOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Fluid Drag-to-Resize State
  const [isResizing, setIsResizing] = useState(false)
  const [resizeMode, setResizeMode] = useState<'both' | 'width' | 'height'>('both')
  const resizeStartX = useRef<number>(0)
  const resizeStartY = useRef<number>(0)
  const startSpan = useRef<CardSpan>(span)
  const startHeight = useRef<CardHeight>(height)

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      window.addEventListener('mousedown', handleOutsideClick)
      return () => window.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [menuOpen])

  // Mouse drag-to-resize listener
  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (e: MouseEvent) => {
      // 1. Width adjustment (delta X)
      if (resizeMode === 'both' || resizeMode === 'width') {
        const deltaX = e.clientX - resizeStartX.current
        const spanDelta = Math.round(deltaX / 240)
        let nextSpan = (startSpan.current + spanDelta) as CardSpan
        if (nextSpan < 1) nextSpan = 1
        if (nextSpan > 4) nextSpan = 4

        if (nextSpan !== span && onSpanChange) {
          onSpanChange(nextSpan)
        }
      }

      // 2. Height adjustment (delta Y)
      if (resizeMode === 'both' || resizeMode === 'height') {
        const deltaY = e.clientY - resizeStartY.current
        let nextHeight: CardHeight = startHeight.current
        if (deltaY < -60) nextHeight = 'compact'
        else if (deltaY > 120) nextHeight = 'tall'
        else if (deltaY > 60) nextHeight = 'normal'

        if (nextHeight !== height && onHeightChange) {
          onHeightChange(nextHeight)
        }
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      toast(`Card resized: ${span}x span.`, 'good')
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, resizeMode, span, height, onSpanChange, onHeightChange, toast])

  const handleResizeStart = (e: React.MouseEvent, mode: 'both' | 'width' | 'height' = 'both') => {
    e.preventDefault()
    e.stopPropagation()
    setIsResizing(true)
    setResizeMode(mode)
    resizeStartX.current = e.clientX
    resizeStartY.current = e.clientY
    startSpan.current = span
    startHeight.current = height
  }

  // Span CSS classes
  const spanClasses = {
    1: 'col-span-1',
    2: 'col-span-1 sm:col-span-2',
    3: 'col-span-1 sm:col-span-2 lg:col-span-3',
    4: 'col-span-1 sm:col-span-2 lg:col-span-4',
  }[span] || 'col-span-1'

  // Height CSS classes
  const heightClasses = {
    compact: 'min-h-[190px]',
    normal: 'min-h-[280px]',
    tall: 'min-h-[380px]',
    spacious: 'min-h-[480px]',
  }[height] || 'min-h-[280px]'

  const handleCopySummary = () => {
    navigator.clipboard.writeText(`${title}: ${subtitle || 'Live GoFox Dashboard Telemetry'}`)
    toast('Card summary copied to clipboard.', 'good')
    setMenuOpen(false)
  }

  return (
    <div
      className={cx(
        'group relative flex flex-col justify-between rounded-[var(--radius-card)] border border-line bg-surface p-4 transition-all duration-150 hover:border-line-strong',
        spanClasses,
        heightClasses,
        isDragging && 'opacity-40 scale-[0.98] border-dashed border-accent',
        isResizing && 'ring-2 ring-accent/40 border-accent',
        className
      )}
    >
      {/* Top Header Row: Drag Handle + Title + Actions Menu */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {/* Drag Handle */}
          <div
            {...dragHandleProps}
            title="Drag to reorder card"
            className="flex size-6 shrink-0 items-center justify-center rounded-lg text-muted/60 hover:text-ink hover:bg-surface-2 transition cursor-grab active:cursor-grabbing opacity-40 group-hover:opacity-100"
          >
            <GripVertical size={14} />
          </div>

          <div className="min-w-0">
            <h3 className="text-xs font-bold text-ink truncate" title={title}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-muted truncate" title={subtitle}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Card Header Actions */}
        <div className="flex items-center gap-1 shrink-0 relative" ref={menuRef}>
          {/* Filter button */}
          <button
            type="button"
            onClick={() => {
              if (onFilterClick) onFilterClick()
              else setFilterModalOpen(true)
            }}
            title="Filter card telemetry"
            className="flex size-7 items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition opacity-60 group-hover:opacity-100"
          >
            <Filter size={13} />
          </button>

          {/* 3-Dots Action Menu */}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            title="Card options & export"
            className="flex size-7 items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition"
          >
            <MoreHorizontal size={14} />
          </button>

          {/* Action Menu Dropdown */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 z-50 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-xl animate-in fade-in zoom-in-95">
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                Card Width Span
              </div>

              {/* Span Width buttons */}
              <div className="px-2 py-1.5 border-b border-line">
                <div className="grid grid-cols-4 gap-1 text-[11px] font-semibold">
                  {[1, 2, 3, 4].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        onSpanChange?.(s as CardSpan)
                        setMenuOpen(false)
                      }}
                      className={cx(
                        'py-1 rounded-lg border text-center transition cursor-pointer',
                        span === s
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line text-muted hover:text-ink hover:bg-surface-2'
                      )}
                    >
                      {s === 4 ? 'Full' : `${s}x`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Height presets */}
              {onHeightChange && (
                <div className="px-2 py-1.5 border-b border-line">
                  <div className="px-0.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-faint">
                    Card Height
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[10.5px] font-medium">
                    {(['compact', 'normal', 'tall', 'spacious'] as CardHeight[]).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => {
                          onHeightChange(h)
                          setMenuOpen(false)
                        }}
                        className={cx(
                          'py-1 rounded-md border text-center capitalize transition cursor-pointer',
                          height === h
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line text-muted hover:text-ink hover:bg-surface-2'
                        )}
                      >
                        {h === 'normal' ? 'Std' : h === 'spacious' ? 'Max' : h}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Export options */}
              <div className="py-1 space-y-0.5 border-b border-line/60">
                <button
                  type="button"
                  onClick={() => {
                    onExportCsv?.()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-ink hover:bg-surface-2 transition cursor-pointer"
                >
                  <FileSpreadsheet size={13} className="text-emerald-600" />
                  <span>Export as CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onExportPdf) onExportPdf()
                    else exportCardToPdf(title, subtitle)
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-ink hover:bg-surface-2 transition cursor-pointer"
                >
                  <Printer size={13} className="text-rose-600" />
                  <span>Download as PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onExportJson?.()
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-ink hover:bg-surface-2 transition cursor-pointer"
                >
                  <FileJson size={13} className="text-[#3867F5]" />
                  <span>Export as JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-ink hover:bg-surface-2 transition cursor-pointer"
                >
                  <Copy size={13} className="text-[#FF641E]" />
                  <span>Copy Summary</span>
                </button>
              </div>

              {/* Hide card */}
              {onHide && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onHide()
                      setMenuOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <EyeOff size={13} />
                    <span>Hide this Card</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Body Content */}
      <div className="flex-1 min-h-0">{children}</div>

      {/* Right Drag-to-Resize Edge Handle */}
      {onSpanChange && (
        <div
          onMouseDown={(e) => handleResizeStart(e, 'width')}
          title="Drag right edge to adjust card width/columns"
          className="absolute right-0 inset-y-6 w-2 cursor-ew-resize hover:bg-[#FF641E]/40 transition rounded-full z-20"
        />
      )}

      {/* Bottom Drag-to-Resize Edge Handle */}
      {onHeightChange && (
        <div
          onMouseDown={(e) => handleResizeStart(e, 'height')}
          title="Drag bottom edge to adjust card height"
          className="absolute bottom-0 inset-x-8 h-2 cursor-ns-resize hover:bg-[#FF641E]/40 transition rounded-full z-20"
        />
      )}

      {/* Bottom-Right Corner Dotted Grip Handle */}
      {(onSpanChange || onHeightChange) && (
        <div
          onMouseDown={(e) => handleResizeStart(e, 'both')}
          title="Drag bottom-right corner to resize width & height"
          className="absolute bottom-1.5 right-1.5 flex size-5 items-center justify-center rounded cursor-se-resize text-faint hover:text-accent hover:bg-accent-soft transition z-20 select-none opacity-60 group-hover:opacity-100"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <circle cx="10" cy="10" r="1.2" />
            <circle cx="6" cy="10" r="1.2" />
            <circle cx="2" cy="10" r="1.2" />
            <circle cx="10" cy="6" r="1.2" />
            <circle cx="6" cy="6" r="1.2" />
            <circle cx="10" cy="2" r="1.2" />
          </svg>
        </div>
      )}

      {/* Live Resize Tooltip Pill */}
      {isResizing && (
        <div className="absolute top-2 right-12 z-50 rounded-full bg-surface-2 border border-line px-2.5 py-1 text-[10px] font-semibold text-ink shadow-xl flex items-center gap-1.5">
          <MoveHorizontal size={11} className="text-accent" />
          <span>Span: {span === 4 ? 'Full' : `${span}x`}</span>
          <span>•</span>
          <span className="capitalize">{height}</span>
        </div>
      )}

      {/* Card Quick Filter Modal */}
      {filterModalOpen && (
        <Modal
          open={filterModalOpen}
          onClose={() => setFilterModalOpen(false)}
          title={`Filter Telemetry: ${title}`}
          size="sm"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button size="sm" onClick={() => setFilterModalOpen(false)}>
                Close
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  toast(`Filter applied to ${title}.`, 'good')
                  setFilterModalOpen(false)
                }}
              >
                Apply
              </Button>
            </div>
          }
        >
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted">Filter specific segments, teams or metrics for this widget:</p>
            <input
              type="text"
              placeholder="e.g. Sales team, Closed-Won only..."
              className="w-full rounded-xl border border-line bg-surface p-2.5 text-xs text-ink focus:border-[#FF641E] focus:outline-none"
            />
          </div>
        </Modal>
      )}
    </div>
  )
}

/* --------------------------------------------------------------------------
   Dashboard Grid Container (Drag Reorder, Customize Drawer matching Image 4)
   -------------------------------------------------------------------------- */
export function DashboardGrid({
  dashboardId,
  dashboardLabel,
  cards,
  renderCard,
  className,
}: {
  dashboardId: string
  dashboardLabel?: string
  cards: DashboardCardConfig[]
  renderCard: (
    card: DashboardCardConfig,
    span: CardSpan,
    height: CardHeight,
    onSpanChange?: (newSpan: CardSpan) => void,
    onHeightChange?: (newHeight: CardHeight) => void,
    dragHandleProps?: Record<string, any>
  ) => ReactNode
  className?: string
}) {
  const { me, toast } = useApp()
  const storageKey = `gofox_dashboard_layout_${dashboardId}_${me?.id || 'anon'}_v4`

  const defaultLayout = useMemo<DashboardLayoutState>(() => {
    return {
      order: cards.map((c) => c.id),
      spans: Object.fromEntries(cards.map((c) => [c.id, c.defaultSpan || 2])),
      heights: Object.fromEntries(cards.map((c) => [c.id, c.defaultHeight || 'normal'])),
      hidden: Object.fromEntries(cards.map((c) => [c.id, Boolean(c.hidden)])),
    }
  }, [cards])

  const loadLayout = (): DashboardLayoutState => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        const allIds = cards.map((c) => c.id)
        const order = Array.from(new Set([...(parsed.order || []), ...allIds])).filter((id) =>
          allIds.includes(id)
        )
        const spans = { ...defaultLayout.spans, ...(parsed.spans || {}) }
        const heights = { ...defaultLayout.heights, ...(parsed.heights || {}) }
        const hidden = { ...defaultLayout.hidden, ...(parsed.hidden || {}) }
        return { order, spans, heights, hidden }
      }
    } catch {
      /* ignore corrupted local layout */
    }
    return defaultLayout
  }

  const [layout, setLayout] = useState<DashboardLayoutState>(loadLayout)
  const [draftLayout, setDraftLayout] = useState<DashboardLayoutState>(layout)

  useEffect(() => {
    setLayout(loadLayout())
    let alive = true
    get<{ layout: DashboardLayoutState | null }>(`/api/dashboard-preferences/${dashboardId}`)
      .then((res) => {
        if (alive && res?.layout && Array.isArray(res.layout.order)) {
          setLayout((curr) => ({ ...curr, ...res.layout }))
        }
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, dashboardId])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout))
    } catch {
      /* ignore storage errors */
    }
    const timer = window.setTimeout(() => {
      put(`/api/dashboard-preferences/${dashboardId}`, { layout }).catch(() => undefined)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [layout, storageKey, dashboardId])

  const [customizerOpen, setCustomizerOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null)
  const [drawerDraggedId, setDrawerDraggedId] = useState<string | null>(null)

  const openCustomizer = () => {
    setDraftLayout(layout)
    setSearchQuery('')
    setCustomizerOpen(true)
  }

  const handleDragStart = (id: string) => setDraggedCardId(id)
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()

  const handleDrop = (targetId: string) => {
    if (!draggedCardId || draggedCardId === targetId) return
    setLayout((prev) => {
      const oldIndex = prev.order.indexOf(draggedCardId)
      const newIndex = prev.order.indexOf(targetId)
      if (oldIndex === -1 || newIndex === -1) return prev
      const newOrder = [...prev.order]
      newOrder.splice(oldIndex, 1)
      newOrder.splice(newIndex, 0, draggedCardId)
      return { ...prev, order: newOrder }
    })
    setDraggedCardId(null)
  }

  const handleDrawerDrop = (targetId: string) => {
    if (!drawerDraggedId || drawerDraggedId === targetId) return
    setDraftLayout((prev) => {
      const oldIndex = prev.order.indexOf(drawerDraggedId)
      const newIndex = prev.order.indexOf(targetId)
      if (oldIndex === -1 || newIndex === -1) return prev
      const newOrder = [...prev.order]
      newOrder.splice(oldIndex, 1)
      newOrder.splice(newIndex, 0, drawerDraggedId)
      return { ...prev, order: newOrder }
    })
    setDrawerDraggedId(null)
  }

  const handleSpanChange = (id: string, newSpan: CardSpan) => {
    setLayout((prev) => ({
      ...prev,
      spans: { ...prev.spans, [id]: newSpan },
    }))
  }

  const handleHeightChange = (id: string, newHeight: CardHeight) => {
    setLayout((prev) => ({
      ...prev,
      heights: { ...(prev.heights || {}), [id]: newHeight },
    }))
  }

  const handleResetLayout = () => {
    setLayout(defaultLayout)
    setDraftLayout(defaultLayout)
    localStorage.removeItem(storageKey)
    toast('Dashboard restored to default layout.', 'info')
    setCustomizerOpen(false)
  }

  const handleSaveDraft = () => {
    setLayout(draftLayout)
    toast('Dashboard layout saved.', 'good')
    setCustomizerOpen(false)
  }

  const cardsMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards])

  const visibleCards = useMemo(() => {
    return layout.order
      .filter((id) => !layout.hidden[id])
      .map((id) => cardsMap.get(id))
      .filter(Boolean) as DashboardCardConfig[]
  }, [layout.order, layout.hidden, cardsMap])

  const filteredDraftCards = useMemo(() => {
    return draftLayout.order
      .map((id) => cardsMap.get(id))
      .filter(Boolean)
      .filter((c) => {
        if (!searchQuery.trim()) return true
        const q = searchQuery.toLowerCase()
        return (
          c?.title.toLowerCase().includes(q) ||
          (c?.subtitle && c.subtitle.toLowerCase().includes(q)) ||
          (c?.category && c.category.toLowerCase().includes(q))
        )
      }) as DashboardCardConfig[]
  }, [draftLayout.order, cardsMap, searchQuery])

  const draftEnabledCount = useMemo(
    () => draftLayout.order.filter((id) => !draftLayout.hidden[id]).length,
    [draftLayout]
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>{visibleCards.length} of {cards.length} widgets visible</span>
          <span className="hidden sm:inline">•</span>
          <span className="hidden sm:inline">Drag handles to reorder or resize</span>
        </div>

        <button
          type="button"
          onClick={openCustomizer}
          className="gx-btn gx-btn-sm"
        >
          <SlidersHorizontal size={13} />
          <span>Customize Dashboard</span>
        </button>
      </div>

      {/* Responsive 4-Column CSS Grid */}
      <div className={cx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch', className)}>
        {visibleCards.map((card) => {
          const span = layout.spans[card.id] || card.defaultSpan || 2
          const height = (layout.heights && layout.heights[card.id]) || card.defaultHeight || 'normal'
          const gridSpanClasses: Record<CardSpan, string> = {
            1: 'col-span-1',
            2: 'col-span-1 sm:col-span-2',
            3: 'col-span-1 sm:col-span-2 lg:col-span-3',
            4: 'col-span-1 sm:col-span-2 lg:col-span-4',
          }

          return (
            <div
              key={card.id}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(card.id)}
              className={cx('h-full transition-all duration-150', gridSpanClasses[span] || 'col-span-1')}
            >
              {renderCard(
                card,
                span,
                height,
                (newSpan) => handleSpanChange(card.id, newSpan),
                (newHeight) => handleHeightChange(card.id, newHeight),
                {
                  draggable: true,
                  onDragStart: () => handleDragStart(card.id),
                }
              )}
            </div>
          )
        })}
      </div>

      {/* Customize Dashboard Right-Side Drawer */}
      {customizerOpen && (
        <Drawer
          open={customizerOpen}
          onClose={() => setCustomizerOpen(false)}
          title={
            <div className="flex items-center gap-2">
              <span>Customize Dashboard</span>
              <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                {dashboardLabel || dashboardId.toUpperCase()}
              </span>
            </div>
          }
          subtitle="Reorder, resize, and toggle visibility of widgets on your dashboard."
          footer={
            <div className="flex items-center justify-between w-full">
              <button
                type="button"
                onClick={handleResetLayout}
                className="text-xs text-muted hover:text-ink hover:underline font-medium cursor-pointer"
              >
                Reset to Default
              </button>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => setCustomizerOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="primary" onClick={handleSaveDraft}>
                  Save Layout
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4 py-2">
            {/* Search Input */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search widgets..."
                className="gx-input pl-9 text-xs"
              />
            </div>

            {/* Select All Toggle Bar */}
            <div className="flex items-center justify-between rounded-xl bg-surface-2 border border-line p-3">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-ink">
                  Select all widgets <span className="text-muted font-normal">({draftEnabledCount} enabled)</span>
                </span>
              </div>
              <button
                type="button"
                aria-label="Toggle all widgets"
                onClick={() => {
                  const enableAll = draftEnabledCount !== cards.length
                  setDraftLayout((prev) => ({
                    ...prev,
                    hidden: Object.fromEntries(cards.map((c) => [c.id, !enableAll])),
                  }))
                }}
                className={cx(
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                  draftEnabledCount > 0 ? 'bg-accent' : 'bg-surface-3'
                )}
              >
                <span
                  className={cx(
                    'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow transition duration-200',
                    draftEnabledCount > 0 ? 'translate-x-5' : 'translate-x-0'
                  )}
                />
              </button>
            </div>

            {/* Draggable Widget List */}
            <div className="space-y-2">
              {filteredDraftCards.map((card, idx) => {
                const isHidden = Boolean(draftLayout.hidden[card.id])
                const cardSpan = draftLayout.spans[card.id] || card.defaultSpan || 2
                return (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={() => setDrawerDraggedId(card.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrawerDrop(card.id)}
                    className={cx(
                      'flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-3 transition hover:border-line-strong',
                      drawerDraggedId === card.id && 'opacity-50 border-dashed border-accent'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="text-faint hover:text-ink cursor-grab active:cursor-grabbing shrink-0" title="Drag to reorder">
                          <GripVertical size={15} />
                        </div>

                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                          <Sliders size={14} />
                        </div>

                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-ink">{card.title}</div>
                          <div className="text-[11px] text-faint flex items-center gap-1.5 mt-0.5">
                            <span>Position {idx + 1}</span>
                            <span>•</span>
                            <span className={isHidden ? 'text-faint' : 'text-emerald-500 font-medium'}>
                              {isHidden ? 'Hidden' : 'Visible'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={`Toggle ${card.title}`}
                        onClick={() =>
                          setDraftLayout((prev) => ({
                            ...prev,
                            hidden: { ...prev.hidden, [card.id]: !prev.hidden[card.id] },
                          }))
                        }
                        className={cx(
                          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                          !isHidden ? 'bg-accent' : 'bg-surface-3'
                        )}
                      >
                        <span
                          className={cx(
                            'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow transition duration-200',
                            !isHidden ? 'translate-x-5' : 'translate-x-0'
                          )}
                        />
                      </button>
                    </div>

                    {/* Width Size Selector */}
                    <div className="flex items-center justify-between gap-2 pl-6 pt-1 border-t border-line/60">
                      <span className="text-[10.5px] text-faint">Width</span>
                      <div className="grid grid-cols-4 gap-1 text-[10.5px] font-medium">
                        {([1, 2, 3, 4] as CardSpan[]).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() =>
                              setDraftLayout((prev) => ({
                                ...prev,
                                spans: { ...prev.spans, [card.id]: s },
                              }))
                            }
                            className={cx(
                              'px-2 py-0.5 rounded border transition cursor-pointer',
                              cardSpan === s
                                ? 'border-accent bg-accent-soft text-accent'
                                : 'border-line text-muted hover:text-ink'
                            )}
                          >
                            {s === 4 ? 'Full' : `${s}x`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Drawer>
      )}
    </div>
  )
}
