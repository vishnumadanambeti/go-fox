import { useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Flame,
  Gauge,
  GripVertical,
  Layers,
  ListChecks,
  Plus,
  Redo2,
  Settings,
  Target,
  TrendingUp,
  Trophy,
  Undo2,
  X,
} from 'lucide-react'
import { cx } from '../ui'
import {
  ALL_METRIC_KEYS,
  WIDGET_CATALOG,
  type MetricKey,
  type SalesDashboardConfig,
  type SalesWidgetConfig,
  type WidgetType,
} from './types'

function widgetIcon(type: WidgetType) {
  if (type === 'leaderboard') return <Trophy size={15} className="text-emerald-600" />
  if (type === 'list_summary') return <ListChecks size={15} className="text-sky-600" />
  if (type === 'metrics') return <Gauge size={15} className="text-orange-600" />
  if (type === 'pipeline') return <Layers size={15} className="text-indigo-600" />
  if (type === 'quotas') return <Target size={15} className="text-emerald-600" />
  if (type === 'hot_leads') return <Flame size={15} className="text-orange-500" />
  return <TrendingUp size={15} className="text-blue-600" />
}

export function DashboardBuilder({
  dashboard,
  onSave,
  onCancel,
  saving,
}: {
  dashboard: SalesDashboardConfig
  onSave: (updated: SalesDashboardConfig) => Promise<void>
  onCancel: () => void
  saving?: boolean
}) {
  const [draft, setDraft] = useState<SalesDashboardConfig>(() => JSON.parse(JSON.stringify(dashboard)))
  const [history, setHistory] = useState<SalesDashboardConfig[]>([])
  const [redoStack, setRedoStack] = useState<SalesDashboardConfig[]>([])
  const [rightTab, setRightTab] = useState<'cards' | 'settings'>('cards')
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(draft.widgets[0]?.id ?? null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)

  const commit = (updater: (prev: SalesDashboardConfig) => SalesDashboardConfig) => {
    setHistory((h) => [...h.slice(-19), draft])
    setRedoStack([])
    setDraft((prev) => updater(prev))
  }

  const undo = () => {
    if (!history.length) return
    const prev = history[history.length - 1]
    setRedoStack((r) => [draft, ...r])
    setHistory((h) => h.slice(0, -1))
    setDraft(prev)
  }

  const redo = () => {
    if (!redoStack.length) return
    const next = redoStack[0]
    setHistory((h) => [...h, draft])
    setRedoStack((r) => r.slice(1))
    setDraft(next)
  }

  const addWidget = (type: WidgetType) => {
    const meta = WIDGET_CATALOG.find((c) => c.type === type)
    const id = `w-${type}-${Date.now().toString(36)}`
    const nextWidget: SalesWidgetConfig = {
      id,
      type,
      title: meta?.title ?? type,
      width: meta?.defaultWidth ?? 'half',
      visibleMetrics: type === 'metrics' ? ['newLeads', 'openLeads', 'sales', 'wonDeals'] : undefined,
      maxRows: type === 'hot_leads' ? 5 : undefined,
    }
    commit((prev) => ({ ...prev, widgets: [...prev.widgets, nextWidget] }))
    setSelectedWidgetId(id)
  }

  const removeWidget = (id: string) => {
    commit((prev) => ({ ...prev, widgets: prev.widgets.filter((w) => w.id !== id) }))
    if (selectedWidgetId === id) setSelectedWidgetId(null)
  }

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= draft.widgets.length) return
    commit((prev) => {
      const next = [...prev.widgets]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return { ...prev, widgets: next }
    })
  }

  const toggleMetric = (widgetId: string, key: MetricKey) => {
    commit((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => {
        if (w.id !== widgetId) return w
        const cur = w.visibleMetrics ?? ['newLeads', 'openLeads', 'sales']
        const exists = cur.includes(key)
        const next = exists ? cur.filter((k) => k !== key) : [...cur, key]
        return { ...w, visibleMetrics: next.length ? next : [key] }
      }),
    }))
  }

  const selectedWidget = draft.widgets.find((w) => w.id === selectedWidgetId) ?? null
  const isDirty = JSON.stringify(draft) !== JSON.stringify(dashboard)

  return (
    <div className="flex flex-col h-[calc(100vh-116px)] min-h-[600px] -mx-5 -my-5 lg:-mx-8 bg-[#F8FAFC] anim-view">
      {/* Top Toolbar (Screenshot 10) */}
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <input
            type="text"
            value={draft.name}
            onChange={(e) => commit((p) => ({ ...p, name: e.target.value }))}
            aria-label="Dashboard name"
            className="text-center font-display text-[17px] font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-orange-400 focus:bg-white rounded-md px-3 py-1 outline-none"
          />
          {isDirty && (
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">
              Unsaved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={!history.length}
            title="Undo"
            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!redoStack.length}
            title="Redo"
            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 size={14} />
          </button>
          <button
            type="button"
            disabled={saving || !draft.name.trim()}
            onClick={() => void onSave(draft)}
            className={cx(
              'btn-foxy h-8 rounded-md px-4 text-[12.5px] font-semibold text-white transition cursor-pointer disabled:opacity-50',
              isDirty ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-emerald-500/80 hover:bg-emerald-600'
            )}
          >
            {saving ? 'Saving…' : 'Save dashboard'}
          </button>
        </div>
      </header>

      {/* Main Canvas + Right Widget Library */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Editable Canvas */}
        <div className="flex-1 overflow-y-auto p-6">
          {draft.widgets.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
              <BarChart3 size={28} className="text-slate-400 mb-2" />
              <div className="text-[14px] font-semibold text-slate-800">No cards on this dashboard</div>
              <p className="text-[12.5px] text-slate-500 mt-1">Click or drag any card from the right panel to add it.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-5xl mx-auto">
              {draft.widgets.map((w, idx) => {
                const selected = w.id === selectedWidgetId
                return (
                  <div
                    key={w.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx === null || dragIdx === idx) return
                      commit((prev) => {
                        const next = [...prev.widgets]
                        const [moved] = next.splice(dragIdx, 1)
                        next.splice(idx, 0, moved)
                        return { ...prev, widgets: next }
                      })
                      setDragIdx(null)
                    }}
                    onClick={() => setSelectedWidgetId(w.id)}
                    className={cx(
                      'relative rounded-xl border bg-white p-4 transition cursor-pointer',
                      w.width === 'full' ? 'lg:col-span-2' : 'lg:col-span-1',
                      selected ? 'border-orange-500 ring-2 ring-orange-500/20 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeWidget(w.id)
                      }}
                      title="Remove card"
                      aria-label={`Remove ${w.title}`}
                      className="absolute -right-2 -top-2 size-6 rounded-full bg-slate-700 text-white flex items-center justify-center shadow hover:bg-rose-600 cursor-pointer"
                    >
                      <X size={12} />
                    </button>

                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical size={14} className="text-slate-400 shrink-0" />
                        {widgetIcon(w.type)}
                        <span className="text-[13.5px] font-semibold text-slate-900 truncate">{w.title}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            commit((p) => ({
                              ...p,
                              widgets: p.widgets.map((x) => (x.id === w.id ? { ...x, width: x.width === 'full' ? 'half' : 'full' } : x)),
                            }))
                          }}
                          className="rounded border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {w.width === 'full' ? 'Full width' : 'Half width'}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation()
                            moveWidget(idx, -1)
                          }}
                          className="p-1 rounded border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.widgets.length - 1}
                          onClick={(e) => {
                            e.stopPropagation()
                            moveWidget(idx, 1)
                          }}
                          className="p-1 rounded border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Inline Widget Configuration */}
                    {w.type === 'metrics' && (
                      <div className="mt-3 space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Visible KPIs</div>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_METRIC_KEYS.map((m) => {
                            const active = (w.visibleMetrics ?? ['newLeads', 'openLeads', 'sales']).includes(m.key)
                            return (
                              <button
                                key={m.key}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleMetric(w.id, m.key)
                                }}
                                className={cx(
                                  'rounded-full px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer',
                                  active ? 'bg-orange-50 border-orange-300 text-orange-700' : 'bg-slate-50 border-slate-200 text-slate-500'
                                )}
                              >
                                {m.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {w.type !== 'metrics' && (
                      <div className="mt-3 text-[12px] text-slate-500 flex items-center justify-between">
                        <span>{WIDGET_CATALOG.find((c) => c.type === w.type)?.desc}</span>
                        <span className="text-[11px] font-medium text-slate-400">Live D1 data</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Sidebar: Cards | Settings (Screenshot 10) */}
        <aside className="w-[300px] shrink-0 bg-white border-l border-slate-200 flex flex-col">
          <div className="grid grid-cols-2 border-b border-slate-200 text-[12.5px] font-semibold">
            <button
              type="button"
              onClick={() => setRightTab('cards')}
              className={cx(
                'py-3 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer',
                rightTab === 'cards' ? 'border-orange-500 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              <Layers size={14} />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('settings')}
              className={cx(
                'py-3 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer',
                rightTab === 'settings' ? 'border-orange-500 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              <Settings size={14} />
              <span>Settings</span>
            </button>
          </div>

          {rightTab === 'cards' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              <p className="text-[12px] text-slate-500 leading-relaxed mb-3">
                Drag a card onto the dashboard, or click one to add it. You can configure metrics after adding.
              </p>
              {WIDGET_CATALOG.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addWidget(item.type)}
                  className="card-foxy w-full rounded-xl border border-slate-200 bg-white p-3 text-left flex items-center gap-3 cursor-pointer"
                >
                  <GripVertical size={13} className="text-slate-300 shrink-0" />
                  <div className="size-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    {widgetIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-slate-900">{item.title}</div>
                    <div className="text-[11.5px] text-slate-500 truncate">{item.desc}</div>
                  </div>
                  <Plus size={14} className="text-orange-500 shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-[12.5px]">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Dashboard name</label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => commit((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-300 px-3"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Visibility</label>
                <select
                  value={draft.visibility}
                  onChange={(e) => commit((p) => ({ ...p, visibility: e.target.value as any }))}
                  className="w-full h-9 rounded-md border border-slate-300 px-2.5 bg-white"
                >
                  <option value="private">Private (Only me)</option>
                  <option value="team">Team</option>
                  <option value="org">Organization</option>
                </select>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isDefault}
                  onChange={(e) => commit((p) => ({ ...p, isDefault: e.target.checked }))}
                />
                <span className="font-medium text-slate-700">Set as default Sales dashboard</span>
              </label>

              {selectedWidget && (
                <div className="border-t border-slate-200 pt-4 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Selected Card</div>
                  <label className="block font-semibold text-slate-700">Card title</label>
                  <input
                    type="text"
                    value={selectedWidget.title}
                    onChange={(e) =>
                      commit((p) => ({
                        ...p,
                        widgets: p.widgets.map((w) => (w.id === selectedWidget.id ? { ...w, title: e.target.value } : w)),
                      }))
                    }
                    className="w-full h-8 rounded-md border border-slate-300 px-2.5"
                  />
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
