import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Edit3,
  Flame,
  Info,
  Lock,
  MoreVertical,
  Phone,
  Plus,
  Search,
  Star,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react'
import { del, patch, post, put, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { useNavigate } from '../lib/router'
import { money, timeAgo, titleCase } from '../lib/format'
import { formatComparison, resolveDateRange, type DateRangeSpec } from '../lib/date-ranges'
import { ConfirmDialog, Modal, Spinner, cx } from '../components/ui'
import { RecordFormDrawer } from '../components/resource'
import { DateRangePicker } from '../components/sales-dashboard/DateRangePicker'
import { DashboardBuilder } from '../components/sales-dashboard/DashboardBuilder'
import {
  createDefaultSalesDashboard,
  type MetricKey,
  type SalesDashboardConfig,
  type SalesWidgetConfig,
} from '../components/sales-dashboard/types'

interface DashboardStore {
  activeId: string
  dashboards: SalesDashboardConfig[]
}

const TASK_TYPE_OPTIONS = [
  { id: 'task', label: 'Tasks' },
  { id: 'follow_up', label: 'Follow-up tasks' },
]

const ACTIVITY_TYPE_OPTIONS = [
  { id: 'call', label: 'Phone Call' },
  { id: 'meeting', label: 'Meeting' },
  { id: 'virtual_meeting', label: 'Virtual Meeting' },
  { id: 'voicemail', label: 'Voicemail' },
  { id: 'email', label: 'Email' },
  { id: 'note', label: 'Note' },
  { id: 'system', label: 'System' },
]

export function SalesDashboardNutshell() {
  const { me, meta, toast } = useApp()
  const navigate = useNavigate()

  const ownerId = me?.id ?? meta?.currentUser?.id ?? 'owner'
  const ownerName = me?.name ?? meta?.currentUser?.name ?? 'Workspace Owner'
  const currency = me?.currency ?? meta?.currentUser?.currency ?? 'USD'

  // Multi-dashboard persistence via D1 dashboard_preferences
  const prefsRes = useFetch<{ layout: DashboardStore | null }>('/api/dashboard-preferences/sales_dashboards')
  const [store, setStore] = useState<DashboardStore>(() => {
    const def = createDefaultSalesDashboard(ownerId, ownerName)
    return { activeId: def.id, dashboards: [def] }
  })

  useEffect(() => {
    const saved = prefsRes.data?.layout
    if (saved && Array.isArray(saved.dashboards) && saved.dashboards.length > 0) {
      setStore(saved)
    }
  }, [prefsRes.data])

  const activeDashboard = useMemo(() => {
    return store.dashboards.find((d) => d.id === store.activeId) ?? store.dashboards[0]
  }, [store])

  const persistStore = async (next: DashboardStore, message?: string) => {
    setStore(next)
    try {
      await put('/api/dashboard-preferences/sales_dashboards', { layout: next })
      if (message) toast(message, 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Could not save dashboard configuration.', 'bad')
    }
  }

  // Header UI state
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [savingBuilder, setSavingBuilder] = useState(false)
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [createDashModal, setCreateDashModal] = useState(false)
  const [newDashName, setNewDashName] = useState('')
  const [renameDashModal, setRenameDashModal] = useState(false)
  const [renameDashValue, setRenameDashValue] = useState('')
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  const switcherRef = useRef<HTMLDivElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) setSwitcherOpen(false)
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  // Date range resolved
  const resolvedDate = useMemo(() => resolveDateRange(activeDashboard.dateSpec), [activeDashboard.dateSpec])

  // Sales Dashboard Data
  const salesUrl = `/api/dashboards/sales?from=${resolvedDate.from}&to=${resolvedDate.to}&prevFrom=${resolvedDate.prevFrom}&prevTo=${resolvedDate.prevTo}&owner=${encodeURIComponent(ownerFilter)}`
  const { data: salesData, loading, reload: reloadSales } = useFetch<any>(salesUrl)
  const goalsRes = useFetch<{ goals: Row[] }>('/api/goals')
  const tasksRes = useFetch<{ data: Row[] }>('/api/resources/tasks?limit=500&sort=created_at&dir=desc')
  const leadsRes = useFetch<{ data: Row[] }>('/api/resources/leads?limit=100&sort=created_at&dir=desc')
  const activitiesRes = useFetch<{ data: Row[] }>('/api/activities?limit=60')

  // Right-side Activity Workspace state
  const [rightTab, setRightTab] = useState<'activities' | 'tasks' | 'timeline'>('tasks')
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [activityDrawerOpen, setActivityDrawerOpen] = useState(false)

  // Tasks filters
  const [taskTypes, setTaskTypes] = useState<string[]>(['task'])
  const [taskTypeOpen, setTaskTypeOpen] = useState(false)
  const [taskAssignee, setTaskAssignee] = useState<string>('all')
  const [onlyHotLeads, setOnlyHotLeads] = useState(false)
  const [taskSearch, setTaskSearch] = useState('')

  // Activities & Timeline filters
  const [timelineSearch, setTimelineSearch] = useState('')
  const [actTypeFilter, setActTypeFilter] = useState<string[]>([])
  const [actTypeOpen, setActTypeOpen] = useState(false)
  const [actTypeSearch, setActTypeSearch] = useState('')
  const [creatorFilter, setCreatorFilter] = useState<string>('all')
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [creatorSearch, setCreatorSearch] = useState('')

  // Quota Modal state
  const [quotaModalOpen, setQuotaModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Row | null>(null)
  const [quotaName, setQuotaName] = useState('Sales this month')
  const [quotaType, setQuotaType] = useState<'revenue' | 'won_deals' | 'calls' | 'meetings' | 'tasks'>('revenue')
  const [quotaTarget, setQuotaTarget] = useState('50000')
  const [quotaTeam, setQuotaTeam] = useState(ownerName)
  const [quotaStart, setQuotaStart] = useState(resolvedDate.from)
  const [quotaEnd, setQuotaEnd] = useState(resolvedDate.to)
  const [savingQuota, setSavingQuota] = useState(false)

  // Hot Leads search
  const [hotLeadSearch, setHotLeadSearch] = useState('')

  const tasks = tasksRes.data?.data ?? []
  const leads = leadsRes.data?.data ?? []
  const activities = activitiesRes.data?.data ?? []
  const goals = goalsRes.data?.goals ?? []
  const kpis = salesData?.kpis ?? {}

  // Task buckets
  const nowDay = new Date().toISOString().slice(0, 10)
  const tomorrowDay = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
  const openTasks = tasks.filter((t) => !['completed', 'cancelled', 'done'].includes(String(t.status ?? '').toLowerCase()))
  const filteredTasks = openTasks.filter((t) => {
    if (taskTypes.length > 0 && !taskTypes.includes(String(t.type ?? 'task').toLowerCase())) return false
    if (taskAssignee !== 'all' && String(t.assignee_id ?? '') !== taskAssignee) return false
    if (onlyHotLeads && !t.related_id) return false
    if (taskSearch.trim() && !String(t.title ?? '').toLowerCase().includes(taskSearch.trim().toLowerCase())) return false
    return true
  })
  const pastCount = filteredTasks.filter((t) => t.due_date && String(t.due_date).slice(0, 10) < nowDay).length
  const todayCount = filteredTasks.filter((t) => t.due_date && String(t.due_date).slice(0, 10) === nowDay).length
  const tomorrowCount = filteredTasks.filter((t) => t.due_date && String(t.due_date).slice(0, 10) === tomorrowDay).length
  const futureCount = filteredTasks.filter((t) => !t.due_date || String(t.due_date).slice(0, 10) > tomorrowDay).length

  // Filtered Activities / Timeline
  const filteredActivities = useMemo(() => {
    const seen = new Set<string>()
    return activities.filter((a) => {
      const key = String(a.id ?? `${a.type}-${a.created_at}-${a.description}`)
      if (seen.has(key)) return false
      seen.add(key)
      if (actTypeFilter.length > 0 && !actTypeFilter.includes(String(a.type ?? '').toLowerCase())) return false
      if (creatorFilter !== 'all' && String(a.user_id ?? a.actor_id ?? '') !== creatorFilter) return false
      if (timelineSearch.trim()) {
        const hay = `${a.title ?? ''} ${a.description ?? ''} ${a.type ?? ''} ${a.actor_name ?? ''}`.toLowerCase()
        if (!hay.includes(timelineSearch.trim().toLowerCase())) return false
      }
      return true
    })
  }, [activities, actTypeFilter, creatorFilter, timelineSearch])

  // Hot Leads with transparent qualification rule: high value (>=10k) OR qualified/hot status OR priority=high
  const hotLeads = useMemo(() => {
    return leads
      .filter((l) => {
        const val = Number(l.value ?? 0)
        const st = String(l.status ?? '').toLowerCase()
        const pri = String(l.priority ?? '').toLowerCase()
        const isHot = val >= 10000 || st === 'qualified' || st === 'hot' || pri === 'high'
        if (!isHot) return false
        if (hotLeadSearch.trim()) {
          const hay = `${l.name ?? ''} ${l.email ?? ''} ${l.company ?? ''}`.toLowerCase()
          return hay.includes(hotLeadSearch.trim().toLowerCase())
        }
        return true
      })
      .sort((a, b) => Number(b.value ?? 0) - Number(a.value ?? 0))
  }, [leads, hotLeadSearch])

  // Quota achieved computation from live salesData.kpis
  const getAchievedForGoal = (g: Row): number => {
    const t = String(g.goal_type ?? 'revenue').toLowerCase()
    if (t === 'revenue') return Number(kpis.wonRevenue ?? 0)
    if (t === 'won_deals') return Number(kpis.wonDeals ?? 0)
    if (t === 'calls') return Number(kpis.callsInPeriod ?? 0)
    if (t === 'meetings') return Number(kpis.meetingsInPeriod ?? 0)
    if (t === 'tasks') return Number(kpis.tasksCompletedInPeriod ?? 0)
    return Number(g.current_value ?? 0)
  }

  const openQuotaModal = (goal?: Row) => {
    if (goal) {
      setEditingGoal(goal)
      setQuotaName(String(goal.name ?? ''))
      setQuotaType((String(goal.goal_type ?? 'revenue') as any) || 'revenue')
      setQuotaTarget(String(goal.target_value ?? 50000))
      setQuotaTeam(String(goal.team ?? ownerName))
      setQuotaStart(String(goal.start_date ?? resolvedDate.from))
      setQuotaEnd(String(goal.target_date ?? resolvedDate.to))
    } else {
      setEditingGoal(null)
      setQuotaName('Sales this month')
      setQuotaType('revenue')
      setQuotaTarget('50000')
      setQuotaTeam(ownerName)
      setQuotaStart(resolvedDate.from)
      setQuotaEnd(resolvedDate.to)
    }
    setQuotaModalOpen(true)
  }

  const saveQuota = async (e: FormEvent) => {
    e.preventDefault()
    if (!quotaName.trim() || Number(quotaTarget) <= 0) {
      toast('Enter a valid quota name and positive target.', 'bad')
      return
    }
    setSavingQuota(true)
    try {
      const payload = {
        name: quotaName.trim(),
        goal_type: quotaType,
        target_value: Number(quotaTarget),
        team: quotaTeam.trim() || ownerName,
        start_date: quotaStart,
        target_date: quotaEnd,
      }
      if (editingGoal) {
        await patch(`/api/goals/${editingGoal.id}`, payload)
        toast('Quota updated.', 'good')
      } else {
        await post('/api/goals', payload)
        toast('Quota created.', 'good')
      }
      setQuotaModalOpen(false)
      goalsRes.reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not save quota.', 'bad')
    } finally {
      setSavingQuota(false)
    }
  }

  const deleteQuota = async (id: string) => {
    try {
      await del(`/api/goals/${id}`)
      toast('Quota deleted.', 'good')
      goalsRes.reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not delete quota.', 'bad')
    }
  }

  const toggleTaskDone = async (task: Row) => {
    try {
      const isDone = ['completed', 'done'].includes(String(task.status ?? '').toLowerCase())
      await patch(`/api/resources/tasks/${task.id}`, { status: isDone ? 'open' : 'completed' })
      toast(isDone ? 'Task reopened.' : 'Task completed.', 'good')
      tasksRes.reload()
      reloadSales()
    } catch (err: any) {
      toast(err?.message ?? 'Could not update task.', 'bad')
    }
  }

  const deleteTask = async (id: string) => {
    try {
      await del(`/api/resources/tasks/${id}`)
      toast('Task deleted.', 'good')
      tasksRes.reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not delete task.', 'bad')
    }
  }

  // Dashboard CRUD
  const updateDateSpec = (spec: DateRangeSpec) => {
    const next: DashboardStore = {
      ...store,
      dashboards: store.dashboards.map((d) => (d.id === activeDashboard.id ? { ...d, dateSpec: spec, updatedAt: new Date().toISOString() } : d)),
    }
    void persistStore(next)
  }

  const createDashboard = async (e: FormEvent) => {
    e.preventDefault()
    if (!newDashName.trim()) return
    const base = createDefaultSalesDashboard(ownerId, ownerName)
    const created: SalesDashboardConfig = {
      ...base,
      id: `dash-${Date.now().toString(36)}`,
      name: newDashName.trim(),
      isDefault: false,
    }
    const next: DashboardStore = { activeId: created.id, dashboards: [...store.dashboards, created] }
    setCreateDashModal(false)
    setNewDashName('')
    await persistStore(next, 'Dashboard created.')
  }

  const duplicateDashboard = async () => {
    const copy: SalesDashboardConfig = {
      ...JSON.parse(JSON.stringify(activeDashboard)),
      id: `dash-${Date.now().toString(36)}`,
      name: `${activeDashboard.name} (Copy)`,
      isDefault: false,
      updatedAt: new Date().toISOString(),
    }
    const next: DashboardStore = { activeId: copy.id, dashboards: [...store.dashboards, copy] }
    setMoreMenuOpen(false)
    await persistStore(next, 'Dashboard duplicated.')
  }

  const renameDashboard = async (e: FormEvent) => {
    e.preventDefault()
    if (!renameDashValue.trim()) return
    const next: DashboardStore = {
      ...store,
      dashboards: store.dashboards.map((d) => (d.id === activeDashboard.id ? { ...d, name: renameDashValue.trim(), updatedAt: new Date().toISOString() } : d)),
    }
    setRenameDashModal(false)
    await persistStore(next, 'Dashboard renamed.')
  }

  const setDefaultDashboard = async () => {
    const next: DashboardStore = {
      ...store,
      dashboards: store.dashboards.map((d) => ({ ...d, isDefault: d.id === activeDashboard.id })),
    }
    setMoreMenuOpen(false)
    await persistStore(next, 'Set as default dashboard.')
  }

  const deleteDashboard = async () => {
    if (store.dashboards.length <= 1) {
      toast('Cannot delete the only dashboard.', 'bad')
      return
    }
    const remaining = store.dashboards.filter((d) => d.id !== activeDashboard.id)
    const next: DashboardStore = { activeId: remaining[0].id, dashboards: remaining }
    setDeleteConfirmOpen(false)
    await persistStore(next, 'Dashboard deleted.')
  }

  // If in Dashboard Builder mode (Screenshot 10)
  if (editMode) {
    return (
      <DashboardBuilder
        dashboard={activeDashboard}
        saving={savingBuilder}
        onCancel={() => setEditMode(false)}
        onSave={async (updated) => {
          setSavingBuilder(true)
          try {
            const next: DashboardStore = {
              ...store,
              dashboards: store.dashboards.map((d) =>
                d.id === updated.id
                  ? { ...updated, updatedAt: new Date().toISOString() }
                  : updated.isDefault
                    ? { ...d, isDefault: false }
                    : d
              ),
            }
            await persistStore(next, 'Dashboard layout saved.')
            setEditMode(false)
          } finally {
            setSavingBuilder(false)
          }
        }}
      />
    )
  }

  const todayFormatted = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

  const renderMetricTile = (key: MetricKey) => {
    if (key === 'newLeads') {
      const cur = Number(kpis.newLeads ?? 0)
      const prev = Number(kpis.prevNewLeads ?? 0)
      const cmp = formatComparison(cur, prev)
      return {
        label: 'New leads',
        val: String(cur),
        cmp,
        tip: 'Leads created within the selected date range',
        to: `/leads?from=${resolvedDate.from}&to=${resolvedDate.to}`,
      }
    }
    if (key === 'openLeads') {
      const cur = Number(kpis.openLeadsValue ?? 0)
      const cmp = formatComparison(cur, cur, (n) => money(n, currency, true))
      return {
        label: 'Open leads',
        val: money(cur, currency, true),
        cmp,
        tip: `${Number(kpis.openDealsCount ?? 0)} open opportunities · ${Number(kpis.openLeadsCount ?? 0)} open leads`,
        to: '/sales/deals',
      }
    }
    if (key === 'sales') {
      const cur = Number(kpis.wonRevenue ?? 0)
      const prev = Number(kpis.prevWonRevenue ?? 0)
      const cmp = formatComparison(cur, prev, (n) => money(n, currency, true))
      return {
        label: 'Sales',
        val: money(cur, currency, true),
        cmp,
        tip: 'Closed-won revenue recognized in the selected period',
        to: '/sales/deals?status=won',
      }
    }
    if (key === 'wonDeals') {
      const cur = Number(kpis.wonDeals ?? 0)
      const prev = Number(kpis.prevWonDeals ?? 0)
      return {
        label: 'Won deals',
        val: String(cur),
        cmp: formatComparison(cur, prev),
        tip: 'Deals closed-won in the selected period',
        to: '/sales/deals?status=won',
      }
    }
    if (key === 'lostDeals') {
      const cur = Number(kpis.lostDeals ?? 0)
      const prev = Number(kpis.prevLostDeals ?? 0)
      return {
        label: 'Lost deals',
        val: String(cur),
        cmp: formatComparison(cur, prev),
        tip: 'Deals marked closed-lost in the selected period',
        to: '/sales/deals?status=lost',
      }
    }
    if (key === 'conversionRate') {
      const cur = Number(kpis.conversionRate ?? 0)
      const prev = Number(kpis.prevConversionRate ?? 0)
      return {
        label: 'Conversion rate',
        val: `${cur}%`,
        cmp: formatComparison(cur, prev, (n) => `${n}%`),
        tip: 'Won deals / (Won + Lost deals)',
        to: '/reports',
      }
    }
    const cur = Number(kpis.avgDealValue ?? 0)
    const prev = Number(kpis.prevAvgDealValue ?? 0)
    return {
      label: 'Avg deal value',
      val: money(cur, currency, true),
      cmp: formatComparison(cur, prev, (n) => money(n, currency, true)),
      tip: 'Average value of closed-won deals in the period',
      to: '/sales/deals?status=won',
    }
  }

  const renderWidget = (w: SalesWidgetConfig) => {
    const spanClass = w.width === 'full' ? 'md:col-span-2' : 'md:col-span-1'

    if (w.type === 'metrics') {
      const metricsToShow = w.visibleMetrics ?? ['newLeads', 'openLeads', 'sales']
      return (
        <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5', spanClass)}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-1.5">
                <span className="text-slate-400 font-mono">#</span>
                <span>{w.title}</span>
              </h2>
              <p className="text-[11.5px] text-slate-500">
                Metrics · {resolvedDate.from} to {resolvedDate.to}
              </p>
            </div>
            <DateRangePicker value={activeDashboard.dateSpec} onChange={updateDateSpec} />
          </div>

          {loading && !salesData ? (
            <div className="py-8 flex justify-center">
              <Spinner label="Loading metrics…" />
            </div>
          ) : (
            <div
              className={cx(
                'grid gap-3 pt-3 border-t border-slate-100 text-center',
                metricsToShow.length <= 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
              )}
            >
              {metricsToShow.map((mKey) => {
                const tile = renderMetricTile(mKey)
                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => navigate(tile.to)}
                    title={tile.tip}
                    className="group py-3 px-2 rounded-lg hover:bg-orange-50/40 transition cursor-pointer flex flex-col items-center"
                  >
                    <div className="text-[12px] font-medium text-slate-500 flex items-center gap-1">
                      <span>{tile.label}</span>
                      <Info size={11} className="text-slate-300 group-hover:text-orange-400" />
                    </div>
                    <div className="text-[24px] font-bold text-slate-900 tabular-nums mt-1">{tile.val}</div>
                    <div
                      className={cx(
                        'mt-1 inline-flex items-center gap-1 text-[11px] font-medium',
                        tile.cmp.direction === 'up'
                          ? 'text-emerald-600'
                          : tile.cmp.direction === 'down'
                            ? 'text-rose-600'
                            : 'text-slate-500'
                      )}
                    >
                      {tile.cmp.direction === 'up' && <ArrowUpRight size={12} />}
                      {tile.cmp.direction === 'down' && <ArrowDownRight size={12} />}
                      <span>
                        {tile.cmp.direction !== 'flat' ? `${tile.cmp.pctText} ` : ''}
                        {tile.cmp.detailText}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    if (w.type === 'quotas') {
      return (
        <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-4', spanClass)}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-1.5">
                <Target size={15} className="text-emerald-600" />
                <span>{w.title}</span>
              </h2>
              <p className="text-[11.5px] text-slate-500">{goals.length} quotas configured</p>
            </div>
            <button
              type="button"
              onClick={() => openQuotaModal()}
              className="text-[12px] font-medium text-sky-600 hover:underline cursor-pointer"
            >
              Set a quota
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] text-slate-500">
              No quotas configured yet.{' '}
              <button type="button" onClick={() => openQuotaModal()} className="text-orange-600 font-semibold hover:underline cursor-pointer">
                Create your first quota
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {goals.map((g) => {
                const target = Math.max(1, Number(g.target_value ?? 1))
                const achieved = getAchievedForGoal(g)
                const remaining = Math.max(0, target - achieved)
                const rawPct = Math.round((achieved / target) * 100)
                const barPct = Math.min(100, rawPct)
                const isMoney = String(g.goal_type ?? '') === 'revenue'
                const fmt = (v: number) => (isMoney ? money(v, currency) : String(v))
                return (
                  <div key={g.id} className="group space-y-1.5 rounded-lg p-2 -mx-2 hover:bg-slate-50 transition">
                    <div className="flex items-center justify-between text-[12.5px] gap-2">
                      <span className="font-medium text-slate-800 flex items-center gap-1.5 truncate">
                        {String(g.goal_type) === 'calls' ? (
                          <Phone size={12} className="text-slate-400 shrink-0" />
                        ) : (
                          <Target size={12} className="text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{String(g.name)}</span>
                        <span className="text-slate-400 font-normal truncate">· {String(g.team || ownerName)}</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-slate-800 tabular-nums text-[12px]">
                          {fmt(achieved)} / {fmt(target)} ({rawPct}%)
                        </span>
                        <button
                          type="button"
                          onClick={() => openQuotaModal(g)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-orange-600 cursor-pointer"
                          title="Edit quota"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteQuota(String(g.id))}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete quota"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={cx('h-full rounded-full transition-all duration-500', rawPct >= 100 ? 'bg-emerald-500' : 'bg-orange-500')}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Remaining: {fmt(remaining)}</span>
                      <span>{String(g.target_date || resolvedDate.to)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    if (w.type === 'hot_leads') {
      const limit = w.maxRows ?? 5
      return (
        <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-3', spanClass)}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-1.5">
                <Flame size={15} className="text-orange-500" />
                <span>{w.title}</span>
              </h2>
              <p className="text-[11.5px] text-slate-500">Qualified, high-priority, or high-value leads</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/leads?filter=hot')}
              className="text-[12px] font-medium text-sky-600 hover:underline cursor-pointer shrink-0"
            >
              View list
            </button>
          </div>

          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={hotLeadSearch}
              onChange={(e) => setHotLeadSearch(e.target.value)}
              placeholder="Filter hot leads..."
              className="w-full h-7.5 rounded border border-slate-200 pl-7 pr-2 text-[12px]"
            />
          </div>

          {hotLeads.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] text-slate-500">
              No hot leads match your current filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {hotLeads.slice(0, limit).map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => navigate(`/leads/${lead.id}`)}
                  className="flex w-full items-center justify-between py-2.5 text-left hover:bg-slate-50 px-1.5 rounded transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-slate-900 truncate flex items-center gap-1.5">
                      <span>{String(lead.name || 'Lead')}</span>
                      <Flame size={12} className="text-orange-500 shrink-0" />
                    </div>
                    <div className="text-[11.5px] text-slate-500 truncate">
                      {String(lead.company || lead.email || lead.status || 'Open')}
                    </div>
                  </div>
                  <div className="text-[12.5px] font-semibold text-slate-800 shrink-0 tabular-nums">
                    {lead.value ? money(Number(lead.value), currency) : titleCase(String(lead.status || 'Qualified'))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )
    }

    if (w.type === 'pipeline') {
      const stages = (salesData?.byStage ?? []) as any[]
      const maxVal = Math.max(1, ...stages.map((s) => Number(s.value ?? 0)))
      return (
        <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-3', spanClass)}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">{w.title}</h2>
              <p className="text-[11.5px] text-slate-500">Open deals grouped by pipeline stage</p>
            </div>
            <button type="button" onClick={() => navigate('/sales/deals')} className="text-[12px] font-medium text-sky-600 hover:underline cursor-pointer">
              Open board
            </button>
          </div>
          {stages.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] text-slate-500">No pipeline stages configured.</div>
          ) : (
            <div className="space-y-2.5">
              {stages.map((s) => {
                const val = Number(s.value ?? 0)
                const pct = Math.round((val / maxVal) * 100)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate('/sales/deals')}
                    className="w-full text-left space-y-1 hover:bg-slate-50 p-1 rounded cursor-pointer"
                  >
                    <div className="flex justify-between text-[12px]">
                      <span className="font-medium text-slate-800">{s.name} ({s.deal_count})</span>
                      <span className="font-semibold text-slate-900 tabular-nums">{money(val, currency, true)}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-orange-500" style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    if (w.type === 'leaderboard') {
      const owners = (salesData?.byOwner ?? []) as any[]
      return (
        <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-3', spanClass)}>
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-1.5">
              <Trophy size={15} className="text-amber-500" />
              <span>{w.title}</span>
            </h2>
            <span className="text-[11.5px] text-slate-500">{resolvedDate.label}</span>
          </div>
          {owners.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] text-slate-500">No active team members.</div>
          ) : (
            <div className="divide-y divide-slate-100 text-[12.5px]">
              {owners.slice(0, 6).map((u, idx) => (
                <div key={u.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="size-5 rounded-full bg-orange-50 text-orange-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{u.name}</div>
                      <div className="text-[11px] text-slate-500">{u.won} won · {u.deals} open</div>
                    </div>
                  </div>
                  <div className="font-semibold text-slate-900 tabular-nums shrink-0">{money(Number(u.won_value ?? 0), currency, true)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )
    }

    if (w.type === 'revenue_trend') {
      const points = (salesData?.revenueTrend ?? []) as any[]
      const maxRev = Math.max(1, ...points.map((p) => Number(p.revenue ?? 0)))
      return (
        <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-3', spanClass)}>
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-1.5">
              <TrendingUp size={15} className="text-orange-500" />
              <span>{w.title}</span>
            </h2>
            <span className="text-[11.5px] text-slate-500">{points.length} periods with closed revenue</span>
          </div>
          {points.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-slate-500">No closed-won revenue recorded in this period.</div>
          ) : (
            <div className="flex items-end gap-2 h-36 pt-4 border-t border-slate-100">
              {points.map((p) => {
                const h = Math.max(8, Math.round((Number(p.revenue ?? 0) / maxRev) * 100))
                return (
                  <div key={p.period} className="flex-1 flex flex-col items-center gap-1 min-w-0" title={`${p.period}: ${money(Number(p.revenue ?? 0), currency)}`}>
                    <div className="w-full max-w-[36px] rounded-t bg-orange-500/85 hover:bg-orange-600 transition" style={{ height: `${h}%` }} />
                    <span className="text-[10px] text-slate-500 truncate w-full text-center">{String(p.period).slice(-5)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    // list_summary
    const lists = meta?.lists ?? []
    return (
      <div key={w.id} className={cx('card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-3', spanClass)}>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-slate-900">{w.title}</h2>
          <button type="button" onClick={() => navigate('/lists')} className="text-[12px] font-medium text-sky-600 hover:underline cursor-pointer">
            View lists
          </button>
        </div>
        {lists.length === 0 ? (
          <div className="py-6 text-center text-[12.5px] text-slate-500">No saved lists yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-[12.5px]">
            {lists.slice(0, 5).map((l: any) => (
              <button
                key={l.id}
                type="button"
                onClick={() => navigate('/lists')}
                className="w-full py-2 flex items-center justify-between hover:bg-slate-50 px-1 rounded cursor-pointer"
              >
                <span className="font-medium text-slate-800">{l.name}</span>
                <span className="text-slate-500 text-[11.5px]">{l.entity || 'contacts'}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start anim-view">
      {/* CENTER: Independently scrollable dashboard canvas */}
      <div className="xl:col-span-8 space-y-5 xl:max-h-[calc(100vh-132px)] xl:overflow-y-auto xl:pr-2">
        {/* Multi-Dashboard Header (Screenshots 1-6) */}
        <div className="foxy-banner rounded-xl border border-orange-100/80 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div ref={switcherRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 font-display text-[23px] font-bold text-slate-900 tracking-tight hover:text-orange-700 transition cursor-pointer"
                >
                  <span>{activeDashboard.name}</span>
                  <ChevronDown size={16} className="text-slate-500 mt-0.5" />
                </button>
                {switcherOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-50 w-64 rounded-lg border border-slate-200 bg-white shadow-xl py-1.5 text-[12.5px]">
                    <div className="px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Your Dashboards</div>
                    {store.dashboards.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setSwitcherOpen(false)
                          void persistStore({ ...store, activeId: d.id })
                        }}
                        className={cx(
                          'w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 cursor-pointer',
                          d.id === activeDashboard.id && 'bg-orange-50/70 font-semibold text-orange-700'
                        )}
                      >
                        <span className="truncate">{d.name}</span>
                        {d.isDefault && <Star size={12} className="text-amber-500 fill-amber-400 shrink-0" />}
                      </button>
                    ))}
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false)
                        setNewDashName('')
                        setCreateDashModal(true)
                      }}
                      className="w-full px-3 py-2 text-left text-orange-600 font-semibold hover:bg-orange-50/50 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Create new dashboard</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <p className="text-[12px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <Lock size={11} className="text-slate-400" />
              <span>
                {activeDashboard.visibility === 'private' ? 'Private' : activeDashboard.visibility === 'team' ? 'Team' : 'Organization'} · Created by{' '}
                {activeDashboard.ownerName}
                {activeDashboard.isDefault ? ' · Default' : ''}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              aria-label="Filter by owner"
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700"
            >
              <option value="all">All owners</option>
              {(meta?.users ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name || u.email}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setEditMode(true)}
              className="btn-foxy h-8 rounded-md bg-sky-600 hover:bg-sky-700 px-3.5 text-[12.5px] font-semibold text-white cursor-pointer"
            >
              Edit dashboard
            </button>

            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                aria-label="Dashboard actions"
                className="h-8 w-8 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
              >
                <MoreVertical size={15} />
              </button>
              {moreMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 z-50 w-48 rounded-lg border border-slate-200 bg-white shadow-xl py-1 text-[12.5px] text-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false)
                      setNewDashName('')
                      setCreateDashModal(true)
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus size={13} /> New dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false)
                      setRenameDashValue(activeDashboard.name)
                      setRenameDashModal(true)
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Edit3 size={13} /> Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => void duplicateDashboard()}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Copy size={13} /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => void setDefaultDashboard()}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Star size={13} /> Set as default
                  </button>
                  {store.dashboards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        setDeleteConfirmOpen(true)
                      }}
                      className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Widgets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeDashboard.widgets.map((w) => renderWidget(w))}
        </div>
      </div>

      {/* RIGHT: Persistent Independently Scrollable Activity Workspace (Screenshots 7-9) */}
      <aside className="xl:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col min-h-[540px] xl:h-[calc(100vh-132px)]">
        {/* 3 Independent Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 text-[12.5px] font-medium shrink-0">
          {(
            [
              { id: 'activities', label: 'Activities' },
              { id: 'tasks', label: 'Tasks' },
              { id: 'timeline', label: 'Timeline' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRightTab(t.id)}
              className={cx(
                'py-2.5 text-center border-b-2 transition cursor-pointer',
                rightTab === t.id
                  ? 'border-sky-600 bg-white text-slate-900 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1 & TAB 3: Activities & Timeline (Screenshots 8 & 9) */}
        {(rightTab === 'activities' || rightTab === 'timeline') && (
          <div className="flex-1 flex flex-col min-h-0 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {/* Type filter */}
              <button
                type="button"
                onClick={() => setActTypeFilter([])}
                className={cx(
                  'h-7 rounded border px-2 text-[11.5px] font-medium cursor-pointer',
                  actTypeFilter.length === 0 ? 'border-slate-300 bg-white text-slate-700' : 'border-slate-200 bg-slate-50 text-slate-500'
                )}
              >
                Type
              </button>

              {/* Activity type multi-select popover (Screenshot 8) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setCreatorOpen(false)
                    setActTypeOpen((v) => !v)
                  }}
                  className={cx(
                    'h-7 rounded border px-2 text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer',
                    actTypeFilter.length > 0 ? 'border-sky-500 bg-sky-500 text-white' : 'border-slate-200 bg-white text-slate-700'
                  )}
                >
                  <span>Activity type{actTypeFilter.length > 0 ? ` (${actTypeFilter.length})` : ''}</span>
                  <ChevronDown size={11} />
                </button>
                {actTypeOpen && (
                  <div className="absolute left-0 top-full mt-1 z-50 w-52 rounded-lg border border-slate-200 bg-white shadow-xl p-2 space-y-1.5 text-[12px]">
                    <input
                      type="text"
                      value={actTypeSearch}
                      onChange={(e) => setActTypeSearch(e.target.value)}
                      placeholder="Search..."
                      className="w-full h-7 rounded border border-slate-200 px-2 text-[12px]"
                    />
                    <div className="max-h-44 overflow-y-auto space-y-0.5">
                      {ACTIVITY_TYPE_OPTIONS.filter((o) => o.label.toLowerCase().includes(actTypeSearch.toLowerCase())).map((opt) => {
                        const checked = actTypeFilter.includes(opt.id)
                        return (
                          <label key={opt.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-50 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setActTypeFilter((prev) => (checked ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]))
                              }
                            />
                            <span>{opt.label}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Creator searchable dropdown (Screenshot 9) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setActTypeOpen(false)
                    setCreatorOpen((v) => !v)
                  }}
                  className={cx(
                    'h-7 rounded border px-2 text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer',
                    creatorFilter !== 'all' ? 'border-sky-500 bg-sky-500 text-white' : 'border-slate-200 bg-white text-slate-700'
                  )}
                >
                  <span>
                    {creatorFilter === 'all'
                      ? 'Creator'
                      : meta?.users?.find((u) => u.id === creatorFilter)?.name || 'Creator'}
                  </span>
                  <ChevronDown size={11} />
                </button>
                {creatorOpen && (
                  <div className="absolute right-0 top-full mt-1 z-50 w-52 rounded-lg border border-slate-200 bg-white shadow-xl p-2 space-y-1.5 text-[12px]">
                    <input
                      type="text"
                      value={creatorSearch}
                      onChange={(e) => setCreatorSearch(e.target.value)}
                      placeholder="Search..."
                      className="w-full h-7 rounded border border-slate-200 px-2 text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCreatorFilter('all')
                        setCreatorOpen(false)
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-50 font-medium text-slate-700 cursor-pointer"
                    >
                      All creators
                    </button>
                    {(meta?.users ?? [])
                      .filter((u) => `${u.name ?? ''} ${u.email ?? ''}`.toLowerCase().includes(creatorSearch.toLowerCase()))
                      .map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setCreatorFilter(u.id)
                            setCreatorOpen(false)
                          }}
                          className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                        >
                          <span className="size-5 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {(u.name || u.email || 'U').slice(0, 2).toUpperCase()}
                          </span>
                          <span className="truncate">{u.name || u.email}</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {rightTab === 'activities' && (
                <button
                  type="button"
                  onClick={() => setActivityDrawerOpen(true)}
                  className="ml-auto h-7 rounded bg-sky-600 px-2.5 text-[11.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
                >
                  Schedule
                </button>
              )}
            </div>

            <div className="relative shrink-0">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={timelineSearch}
                onChange={(e) => setTimelineSearch(e.target.value)}
                placeholder={`Search ${rightTab}...`}
                className="w-full h-7.5 rounded border border-slate-200 pl-7 pr-2 text-[12px]"
              />
            </div>

            {filteredActivities.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
                <div className="flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <Calendar size={24} />
                </div>
                <div>
                  <div className="text-[13.5px] font-semibold text-slate-800">
                    {rightTab === 'activities' ? 'No upcoming activities' : 'No timeline events found'}
                  </div>
                  <p className="text-[12px] text-slate-500 mt-1 max-w-[230px]">
                    {rightTab === 'activities'
                      ? 'Schedule calls, meetings, and follow-ups with your contacts.'
                      : 'Try clearing your activity type or creator filters.'}
                  </p>
                </div>
                {rightTab === 'activities' && (
                  <button
                    type="button"
                    onClick={() => setActivityDrawerOpen(true)}
                    className="rounded-md bg-sky-600 px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
                  >
                    Schedule an activity
                  </button>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {filteredActivities.slice(0, 40).map((a) => (
                  <div key={a.id} className="py-2.5 flex items-start gap-2.5 text-[12.5px]">
                    <div className="size-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                      {String(a.type).toLowerCase() === 'call' ? (
                        <Phone size={12} />
                      ) : String(a.type).toLowerCase() === 'meeting' ? (
                        <Calendar size={12} />
                      ) : (
                        <Activity size={12} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] text-slate-400">{timeAgo(a.created_at)}</div>
                      <div className="text-slate-800 font-medium leading-snug">
                        {String(a.description || a.title || a.type || 'CRM activity')}
                      </div>
                      {a.actor_name && (
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <Users size={10} />
                          <span>{String(a.actor_name)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Tasks (Screenshot 7) */}
        {rightTab === 'tasks' && (
          <div className="flex-1 flex flex-col min-h-0 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {/* Type multi-select popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTaskTypeOpen((v) => !v)}
                  className={cx(
                    'h-7 rounded px-2 text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer border',
                    taskTypes.length > 0 ? 'bg-sky-500 border-sky-500 text-white' : 'bg-white border-slate-200 text-slate-700'
                  )}
                >
                  <span>{taskTypes.length === 1 ? 'Tasks' : `Tasks (${taskTypes.length})`}</span>
                  <ChevronDown size={11} />
                </button>
                {taskTypeOpen && (
                  <div className="absolute left-0 top-full mt-1 z-50 w-44 rounded-lg border border-slate-200 bg-white shadow-xl p-1.5 text-[12px]">
                    {TASK_TYPE_OPTIONS.map((opt) => {
                      const checked = taskTypes.includes(opt.id)
                      return (
                        <label key={opt.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setTaskTypes((prev) => (checked ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]))
                            }
                          />
                          <span>{opt.label}</span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>

              <select
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                aria-label="Task assignee"
                className="h-7 rounded border border-slate-200 bg-white px-2 text-[11.5px] text-slate-700 max-w-[140px]"
              >
                <option value="all">Assignee: All</option>
                {(meta?.users ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="ml-auto h-7 rounded bg-sky-600 px-2.5 text-[11.5px] font-medium text-white hover:bg-sky-700 cursor-pointer shrink-0"
              >
                Add a task
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="flex items-center gap-1.5 text-[11.5px] text-slate-600 cursor-pointer shrink-0">
                <input type="checkbox" checked={onlyHotLeads} onChange={(e) => setOnlyHotLeads(e.target.checked)} />
                <span>Only hot leads</span>
              </label>
              <div className="relative flex-1">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full h-7 rounded border border-slate-200 pl-7 pr-2 text-[12px]"
                />
              </div>
            </div>

            {/* 4 Time Buckets */}
            <div className="grid grid-cols-4 gap-1 rounded-md bg-slate-50 p-2 text-center border border-slate-100 shrink-0 tabular-nums">
              <div>
                <div className="text-[10.5px] text-slate-500">Past</div>
                <div className="text-[13px] font-semibold text-slate-800">{pastCount}</div>
              </div>
              <div>
                <div className="text-[10.5px] text-slate-500">Today</div>
                <div className="text-[13px] font-semibold text-slate-800">{todayCount}</div>
              </div>
              <div>
                <div className="text-[10.5px] text-slate-500">Tomorrow</div>
                <div className="text-[13px] font-semibold text-slate-800">{tomorrowCount}</div>
              </div>
              <div>
                <div className="text-[10.5px] text-slate-500">Future</div>
                <div className="text-[13px] font-semibold text-slate-800">{futureCount}</div>
              </div>
            </div>

            <div className="text-[12px] font-semibold text-slate-700 border-b border-slate-100 pb-1.5 shrink-0">
              Today: {todayFormatted}
            </div>

            {filteredTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-3">
                <div className="flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <div className="text-[13.5px] font-semibold text-slate-800">No tasks were found</div>
                  <p className="text-[12px] text-slate-500 mt-1 max-w-[240px]">
                    Tasks are a lightweight way to remind yourself of things you need to do.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(true)}
                  className="rounded-md bg-sky-600 px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
                >
                  Add a task
                </button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2">
                {filteredTasks.slice(0, 30).map((t) => (
                  <div key={t.id} className="group flex items-start gap-2.5 rounded-md border border-slate-100 p-2.5 hover:bg-slate-50">
                    <button
                      type="button"
                      onClick={() => void toggleTaskDone(t)}
                      aria-label="Complete task"
                      className="mt-0.5 size-4 rounded border border-slate-300 hover:border-emerald-500 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check size={11} className="text-transparent hover:text-emerald-600" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-medium text-slate-800 truncate">{String(t.title || 'Untitled task')}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {t.due_date ? `Due ${String(t.due_date).slice(0, 10)}` : 'No due date'} · {titleCase(String(t.priority || 'medium'))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteTask(String(t.id))}
                      aria-label="Delete task"
                      className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Modals & Drawers */}
      <CreateTaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onCreated={() => {
          setTaskModalOpen(false)
          tasksRes.reload()
          activitiesRes.reload()
        }}
      />

      <RecordFormDrawer
        entity="events"
        open={activityDrawerOpen}
        record={null}
        onClose={() => setActivityDrawerOpen(false)}
        onSaved={() => {
          setActivityDrawerOpen(false)
          activitiesRes.reload()
          reloadSales()
        }}
      />

      {/* Quota Modal */}
      <Modal
        open={quotaModalOpen}
        onClose={() => setQuotaModalOpen(false)}
        title={editingGoal ? 'Edit quota' : 'Set a quota'}
      >
        <form onSubmit={saveQuota} className="space-y-3.5 text-[13px]">
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Quota name *</label>
            <input
              type="text"
              value={quotaName}
              onChange={(e) => setQuotaName(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-300 px-3"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Quota type</label>
              <select
                value={quotaType}
                onChange={(e) => setQuotaType(e.target.value as any)}
                className="w-full h-9 rounded-md border border-slate-300 px-2.5 bg-white"
              >
                <option value="revenue">Sales revenue</option>
                <option value="won_deals">Won deals</option>
                <option value="calls">Phone calls</option>
                <option value="meetings">Meetings</option>
                <option value="tasks">Tasks completed</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Target amount *</label>
              <input
                type="number"
                min={1}
                value={quotaTarget}
                onChange={(e) => setQuotaTarget(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-300 px-3"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Owner / Team</label>
            <input
              type="text"
              value={quotaTeam}
              onChange={(e) => setQuotaTeam(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Start date</label>
              <input
                type="date"
                value={quotaStart}
                onChange={(e) => setQuotaStart(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-300 px-3"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">End date</label>
              <input
                type="date"
                value={quotaEnd}
                onChange={(e) => setQuotaEnd(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-300 px-3"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setQuotaModalOpen(false)}
              className="h-8 rounded-md border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingQuota}
              className="h-8 rounded-md bg-orange-500 px-4 text-[12.5px] font-semibold text-white hover:bg-orange-600 cursor-pointer disabled:opacity-50"
            >
              {savingQuota ? 'Saving…' : 'Save quota'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Dashboard Modal */}
      <Modal open={createDashModal} onClose={() => setCreateDashModal(false)} title="Create dashboard">
        <form onSubmit={createDashboard} className="space-y-4 text-[13px]">
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Dashboard name *</label>
            <input
              type="text"
              value={newDashName}
              onChange={(e) => setNewDashName(e.target.value)}
              placeholder="e.g. Q4 Revenue Command"
              autoFocus
              required
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateDashModal(false)}
              className="h-8 rounded-md border border-slate-300 bg-white px-3 text-[12.5px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-8 rounded-md bg-orange-500 px-4 text-[12.5px] font-semibold text-white hover:bg-orange-600 cursor-pointer"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Rename Dashboard Modal */}
      <Modal open={renameDashModal} onClose={() => setRenameDashModal(false)} title="Rename dashboard">
        <form onSubmit={renameDashboard} className="space-y-4 text-[13px]">
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Dashboard name *</label>
            <input
              type="text"
              value={renameDashValue}
              onChange={(e) => setRenameDashValue(e.target.value)}
              autoFocus
              required
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameDashModal(false)}
              className="h-8 rounded-md border border-slate-300 bg-white px-3 text-[12.5px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-8 rounded-md bg-orange-500 px-4 text-[12.5px] font-semibold text-white hover:bg-orange-600 cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={() => void deleteDashboard()}
        title="Delete dashboard"
        message={`Delete "${activeDashboard.name}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  )
}

function CreateTaskModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const { me, meta, toast } = useApp()
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10))
  const [dueTime, setDueTime] = useState('09:00')
  const [taskType, setTaskType] = useState<'task' | 'follow_up'>('task')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [assigneeId, setAssigneeId] = useState('')
  const [relatedType, setRelatedType] = useState<'contact' | 'company' | 'lead'>('contact')
  const [relatedId, setRelatedId] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setTitle('')
      setDueDate(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10))
      setDueTime('09:00')
      setTaskType('task')
      setPriority('medium')
      setAssigneeId(me?.id ?? meta?.currentUser?.id ?? '')
      setRelatedId('')
      setNotes('')
      setError(null)
    }
  }, [open, me?.id, meta?.currentUser?.id])

  const relatedOptions = useMemo(() => {
    if (relatedType === 'company') return (meta?.companies ?? []).map((c) => ({ id: c.id, label: String(c.name || c.id) }))
    return (meta?.contacts ?? []).map((c) => ({ id: c.id, label: String(c.name || c.email || c.id) }))
  }, [relatedType, meta?.companies, meta?.contacts])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Task name is required.')
      return
    }
    if (!assigneeId) {
      setError('Assignee is required.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await post('/api/resources/tasks', {
        title: title.trim(),
        due_date: dueDate || null,
        assignee_id: assigneeId,
        related_type: relatedId ? relatedType : null,
        related_id: relatedId || null,
        description: notes.trim() || `Scheduled at ${dueTime}`,
        priority,
        status: 'open',
        type: taskType,
      })
      toast('Task created.', 'good')
      onCreated()
    } catch (err: any) {
      setError(err?.message ?? 'Could not create task.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create a task">
      <form onSubmit={submit} className="space-y-4 text-[13px]">
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{error}</div>
        )}
        <div>
          <label className="block text-[12px] font-medium text-slate-700 mb-1">
            Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Follow up on proposal..."
            autoFocus
            className="w-full h-9 rounded-md border border-slate-300 px-3 text-[13px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Due date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-300 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Due time</label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-300 px-3 text-[13px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Task type</label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as any)}
              className="w-full h-9 rounded-md border border-slate-300 px-2.5 bg-white"
            >
              <option value="task">Tasks</option>
              <option value="follow_up">Follow-up tasks</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="w-full h-9 rounded-md border border-slate-300 px-2.5 bg-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-slate-700 mb-1">
            Assignee <span className="text-rose-500">*</span>
          </label>
          <select
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            className="w-full h-9 rounded-md border border-slate-300 px-3 text-[13px] bg-white"
          >
            {(meta?.users ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.name || u.email}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Related to</label>
            <select
              value={relatedType}
              onChange={(e) => {
                setRelatedType(e.target.value as any)
                setRelatedId('')
              }}
              className="w-full h-9 rounded-md border border-slate-300 px-2 text-[13px] bg-white"
            >
              <option value="contact">Person</option>
              <option value="company">Company</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Record</label>
            <select
              value={relatedId}
              onChange={(e) => setRelatedId(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-300 px-2.5 text-[13px] bg-white"
            >
              <option value="">None</option>
              {relatedOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-slate-700 mb-1">Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add task details or context..."
            className="w-full rounded-md border border-slate-300 p-2.5 text-[13px]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-md border border-slate-300 bg-white px-3 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-8 rounded-md bg-emerald-600 px-4 text-[12.5px] font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
