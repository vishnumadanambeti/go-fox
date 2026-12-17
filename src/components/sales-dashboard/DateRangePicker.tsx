import { useEffect, useRef, useState } from 'react'
import { Calendar, ChevronDown, ChevronRight } from 'lucide-react'
import { Modal, cx } from '../ui'
import {
  resolveDateRange,
  toIsoDay,
  type CurrentPreset,
  type DateCategory,
  type DateRangeSpec,
  type PreviousPreset,
  type RelativeUnit,
  type ToDatePreset,
} from '../../lib/date-ranges'

const CURRENT_OPTIONS: { id: CurrentPreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'current_week', label: 'Current week' },
  { id: 'current_month', label: 'Current month' },
  { id: 'current_quarter', label: 'Current quarter' },
  { id: 'current_year', label: 'Current year' },
]

const TO_DATE_OPTIONS: { id: ToDatePreset; label: string }[] = [
  { id: 'week_to_date', label: 'Week to date' },
  { id: 'month_to_date', label: 'Month to date' },
  { id: 'quarter_to_date', label: 'Quarter to date' },
  { id: 'year_to_date', label: 'Year to date' },
]

const PREVIOUS_OPTIONS: { id: PreviousPreset; label: string }[] = [
  { id: 'previous_day', label: 'Day' },
  { id: 'previous_week', label: 'Week' },
  { id: 'previous_month', label: 'Month' },
  { id: 'previous_quarter', label: 'Quarter' },
  { id: 'previous_year', label: 'Year' },
]

export function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRangeSpec
  onChange: (next: DateRangeSpec) => void
}) {
  const [open, setOpen] = useState(false)
  const [hoverCat, setHoverCat] = useState<DateCategory>(value.category === 'custom' ? 'to_date' : value.category)
  const [withinAmount, setWithinAmount] = useState<number>(value.amount ?? 7)
  const [withinUnit, setWithinUnit] = useState<RelativeUnit>(value.unit ?? 'days')

  // Custom / full modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<DateRangeSpec>(value)
  const [modalError, setModalError] = useState<string | null>(null)

  const ref = useRef<HTMLDivElement>(null)
  const resolved = resolveDateRange(value)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const openModal = () => {
    setOpen(false)
    const r = resolveDateRange(value)
    setDraft({
      ...value,
      from: value.from || r.from,
      to: value.to || r.to,
      amount: value.amount ?? 7,
      unit: value.unit ?? 'days',
    })
    setModalError(null)
    setModalOpen(true)
  }

  const applyDraft = () => {
    if (draft.category === 'custom') {
      const f = draft.from || ''
      const t = draft.to || ''
      if (!f || !t) {
        setModalError('Both start date and end date are required.')
        return
      }
      if (t < f) {
        setModalError('End date cannot precede start date.')
        return
      }
    }
    if (draft.category === 'within_last' && (!draft.amount || draft.amount < 1)) {
      setModalError('Enter a valid positive number.')
      return
    }
    onChange(draft)
    setModalOpen(false)
  }

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="h-8 inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
      >
        <Calendar size={13} className="text-slate-400" />
        <span>{resolved.label}</span>
        <ChevronDown size={13} className="text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1.5 z-50 flex rounded-lg border border-slate-200 bg-white shadow-xl text-[12.5px] text-slate-700"
        >
          {/* Left primary categories */}
          <div className="w-44 py-1.5 border-r border-slate-100">
            {(
              [
                { id: 'current', label: 'Current' },
                { id: 'to_date', label: 'To-date' },
                { id: 'previous', label: 'Previous' },
                { id: 'within_last', label: 'Within the last' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onMouseEnter={() => setHoverCat(cat.id)}
                onClick={() => setHoverCat(cat.id)}
                className={cx(
                  'w-full flex items-center justify-between px-3.5 py-2 text-left transition cursor-pointer',
                  hoverCat === cat.id ? 'bg-slate-100 text-slate-900 font-medium' : 'hover:bg-slate-50'
                )}
              >
                <span>{cat.label}</span>
                <ChevronRight size={13} className="text-slate-400" />
              </button>
            ))}
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              onClick={openModal}
              className="w-full px-3.5 py-2 text-left hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Custom…
            </button>
          </div>

          {/* Right cascading submenu */}
          <div className="w-52 py-1.5 bg-white rounded-r-lg">
            {hoverCat === 'current' &&
              CURRENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange({ category: 'current', preset: opt.id })
                    setOpen(false)
                  }}
                  className={cx(
                    'w-full px-3.5 py-2 text-left hover:bg-orange-50/60 cursor-pointer',
                    value.category === 'current' && value.preset === opt.id && 'bg-slate-100 font-semibold text-slate-900'
                  )}
                >
                  {opt.label}
                </button>
              ))}

            {hoverCat === 'to_date' &&
              TO_DATE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange({ category: 'to_date', preset: opt.id })
                    setOpen(false)
                  }}
                  className={cx(
                    'w-full px-3.5 py-2 text-left hover:bg-orange-50/60 cursor-pointer',
                    value.category === 'to_date' && value.preset === opt.id && 'bg-slate-100 font-semibold text-slate-900'
                  )}
                >
                  {opt.label}
                </button>
              ))}

            {hoverCat === 'previous' &&
              PREVIOUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange({ category: 'previous', preset: opt.id })
                    setOpen(false)
                  }}
                  className={cx(
                    'w-full px-3.5 py-2 text-left hover:bg-orange-50/60 cursor-pointer',
                    value.category === 'previous' && value.preset === opt.id && 'bg-slate-100 font-semibold text-slate-900'
                  )}
                >
                  {opt.label}
                </button>
              ))}

            {hoverCat === 'within_last' && (
              <div className="p-3 space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Within the last</div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={withinAmount}
                    onChange={(e) => setWithinAmount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-16 h-8 rounded border border-slate-300 px-2 text-[12.5px]"
                  />
                  <select
                    value={withinUnit}
                    onChange={(e) => setWithinUnit(e.target.value as RelativeUnit)}
                    className="flex-1 h-8 rounded border border-slate-300 px-2 text-[12.5px] bg-white"
                  >
                    <option value="days">days</option>
                    <option value="weeks">weeks</option>
                    <option value="months">months</option>
                    <option value="quarters">quarters</option>
                    <option value="years">years</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {[7, 30, 90].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        onChange({ category: 'within_last', amount: n, unit: 'days' })
                        setOpen(false)
                      }}
                      className="rounded border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      {n}d
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onChange({ category: 'within_last', amount: withinAmount, unit: withinUnit })
                    setOpen(false)
                  }}
                  className="w-full h-8 rounded bg-orange-500 text-white text-[12px] font-semibold hover:bg-orange-600 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Date Range Modal (Screenshots 4 & 5) */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Date range" wide>
        <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[240px] border rounded-lg border-slate-200 overflow-hidden text-[13px]">
          {/* Left radio categories */}
          <div className="sm:col-span-5 border-r border-slate-200 bg-slate-50/70 py-2">
            {(
              [
                { id: 'current', label: 'Current' },
                { id: 'to_date', label: 'To-date' },
                { id: 'previous', label: 'Previous' },
                { id: 'within_last', label: 'Within the last' },
                { id: 'custom', label: 'Custom range' },
              ] as const
            ).map((cat) => (
              <label
                key={cat.id}
                className={cx(
                  'flex items-center gap-2.5 px-4 py-2.5 cursor-pointer transition',
                  draft.category === cat.id ? 'bg-white font-semibold text-slate-900' : 'text-slate-700 hover:bg-white/60'
                )}
              >
                <input
                  type="radio"
                  name="date-cat"
                  checked={draft.category === cat.id}
                  onChange={() => {
                    setModalError(null)
                    if (cat.id === 'current') setDraft({ category: 'current', preset: 'current_month' })
                    else if (cat.id === 'to_date') setDraft({ category: 'to_date', preset: 'month_to_date' })
                    else if (cat.id === 'previous') setDraft({ category: 'previous', preset: 'previous_month' })
                    else if (cat.id === 'within_last') setDraft({ category: 'within_last', amount: 7, unit: 'days' })
                    else {
                      const todayStr = toIsoDay(new Date())
                      setDraft({ category: 'custom', from: draft.from || resolved.from, to: draft.to || todayStr })
                    }
                  }}
                />
                <span>{cat.label}</span>
              </label>
            ))}
          </div>

          {/* Right options */}
          <div className="sm:col-span-7 p-4 bg-white space-y-2.5">
            {draft.category === 'current' &&
              CURRENT_OPTIONS.map((opt) => (
                <label key={opt.id} className="flex items-center gap-2.5 py-1 cursor-pointer">
                  <input
                    type="radio"
                    name="date-sub"
                    checked={draft.preset === opt.id}
                    onChange={() => setDraft({ category: 'current', preset: opt.id })}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}

            {draft.category === 'to_date' &&
              TO_DATE_OPTIONS.map((opt) => (
                <label key={opt.id} className="flex items-center gap-2.5 py-1 cursor-pointer">
                  <input
                    type="radio"
                    name="date-sub"
                    checked={draft.preset === opt.id}
                    onChange={() => setDraft({ category: 'to_date', preset: opt.id })}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}

            {draft.category === 'previous' &&
              PREVIOUS_OPTIONS.map((opt) => (
                <label key={opt.id} className="flex items-center gap-2.5 py-1 cursor-pointer">
                  <input
                    type="radio"
                    name="date-sub"
                    checked={draft.preset === opt.id}
                    onChange={() => setDraft({ category: 'previous', preset: opt.id })}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}

            {draft.category === 'within_last' && (
              <div className="space-y-3">
                <div className="text-[12px] font-medium text-slate-500">Within the last</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={draft.amount ?? 7}
                    onChange={(e) => setDraft({ ...draft, amount: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-24 h-9 rounded-md border border-slate-300 px-3 text-[13px]"
                  />
                  <select
                    value={draft.unit ?? 'days'}
                    onChange={(e) => setDraft({ ...draft, unit: e.target.value as RelativeUnit })}
                    className="h-9 rounded-md border border-slate-300 px-3 text-[13px] bg-white"
                  >
                    <option value="days">days</option>
                    <option value="weeks">weeks</option>
                    <option value="months">months</option>
                    <option value="quarters">quarters</option>
                    <option value="years">years</option>
                  </select>
                </div>
              </div>
            )}

            {draft.category === 'custom' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Start date</label>
                  <input
                    type="date"
                    value={draft.from ?? ''}
                    onChange={(e) => {
                      setModalError(null)
                      setDraft({ ...draft, from: e.target.value })
                    }}
                    className="w-full h-9 rounded-md border border-slate-300 px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">End date</label>
                  <input
                    type="date"
                    value={draft.to ?? ''}
                    onChange={(e) => {
                      setModalError(null)
                      setDraft({ ...draft, to: e.target.value })
                    }}
                    className="w-full h-9 rounded-md border border-slate-300 px-3 text-[13px]"
                  />
                </div>
              </div>
            )}

            {modalError && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
                {modalError}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="h-8 rounded-md border border-slate-300 bg-white px-3.5 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={applyDraft}
            className="h-8 rounded-md bg-orange-500 px-4 text-[12.5px] font-semibold text-white hover:bg-orange-600 cursor-pointer"
          >
            Apply
          </button>
        </div>
      </Modal>
    </div>
  )
}
