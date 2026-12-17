import { useMemo, useState } from 'react'
import { AlertTriangle, Calendar, CheckCircle2, DollarSign, Flag, Handshake, Plus, Target, TrendingUp, User, Users } from 'lucide-react'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { formatDate, money, number, timeAgo, titleCase } from '../lib/format'
import { Avatar, Badge, BrandCheckbox, Button, ErrorState, FormRow, Modal, Skeleton, cx } from '../components/ui'
import { BarChart, Donut, LineChart } from '../components/charts'
import { RecordFormDrawer } from '../components/resource'
import { useContextPanel } from '../components/ContextPanel'
import {
  DashboardHeader,
  DashboardShell,
  EnterpriseKpiCard,
  KpiGrid,
  PeriodPills,
} from '../components/dashboard-ui'
import {
  DashboardCard,
  DashboardGrid,
  exportCardToCsv,
  exportCardToJson,
  type DashboardCardConfig,
} from '../components/dashboard-grid'
import { patch, post, type Row } from '../lib/api'

type PeriodId = '7d' | '30d' | '90d' | 'year'

const PERIOD_OPTIONS: { id: PeriodId; label: string }[] = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'year', label: 'YTD' },
]

export type HomeData = {
  periodInfo?: { label: string }
  tasks: Row[]
  todayTasks?: Row[]
  overdueTasks?: Row[]
  meetings?: Row[]
  counts: Record<string, unknown>
  pipelineEnhanced?: {
    id: string
    name: string
    deal_count: number
    value: number
    probability: number
  }[]
  activity: Row[]
  myActivity?: Row[]
  orgGoals?: Row[]
  attentionAlerts?: Array<{ id: string; label: string; count: number; href: string; tone: string }>
  teamPerformance?: {
    id: string
    name: string
    title?: string
    avatar_hue?: number
    won_value: number
    won_count: number
    open_value: number
    win_rate: number
  }[]
  charts?: {
    revenueTrend?: { label: string; value: number }[]
    leadSources?: { label: string; value: number }[]
  }
}

export function HomePage() {
  const { me, meta, toast } = useApp()
  const navigate = useNavigate()
  const { openContextPanel } = useContextPanel()
  const [roleView, setRoleView] = useState<'personal' | 'sales_manager' | 'marketing' | 'support' | 'executive'>(() => {
    const r = me?.role
    if (r === 'marketer') return 'marketing'
    if (r === 'support') return 'support'
    if (r === 'manager') return 'sales_manager'
    if (r === 'sales') return 'personal'
    return 'executive'
  })
  const [period, setPeriod] = useState<PeriodId>('30d')
  const [chartType, setChartType] = useState<'line' | 'bar'>('line')
  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [meetingDate, setMeetingDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalType, setGoalType] = useState<'revenue' | 'deals' | 'leads' | 'contacts' | 'custom'>('revenue')
  const [goalTarget, setGoalTarget] = useState('100000')
  const [goalBusy, setGoalBusy] = useState(false)

  const { data, loading, error, reload } = useFetch<HomeData>(`/api/dashboards/home?days=${period}`)

  const currency = me?.currency ?? meta?.currentUser.currency ?? 'USD'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = me?.name ? me.name.split(' ')[0] : 'there'
  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
    [],
  )

  if (loading && !data) {
    return (
      <DashboardShell>
        <Skeleton className="h-16 rounded-xl" />
        <KpiGrid>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </KpiGrid>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </DashboardShell>
    )
  }

  if (error || !data) {
    return <ErrorState message={error?.message ?? 'Workspace dashboard unavailable'} onRetry={reload} />
  }

  const counts = (data.counts ?? {}) as Record<string, number>
  const wonValue = Number(counts.won_value || 0)
  const periodWonValue = Number(counts.period_won_value || 0)
  const prevWonValue = Number(counts.prev_won_value || 0)
  const openDeals = Number(counts.open_deals || 0)
  const pipelineValue = Number(counts.pipeline_value || 0)
  const weightedPipeline = Number(counts.weighted_pipeline || 0)
  const leadsCount = Number(counts.leads || 0)
  const newLeadsCount = Number(counts.new_leads || 0)
  const convertedLeadsCount = Number(counts.converted_leads || 0)
  const convRateVal = leadsCount > 0 ? Math.round((convertedLeadsCount / leadsCount) * 1000) / 10 : 0
  const wonGrowth =
    prevWonValue > 0
      ? Math.round(((periodWonValue - prevWonValue) / prevWonValue) * 100)
      : periodWonValue > 0
        ? 100
        : 0

  const periodLabel = PERIOD_OPTIONS.find((p) => p.id === period)?.label ?? '30D'
  const revenueTrend = (data.charts?.revenueTrend ?? []).map((p) => ({
    label: String(p.label ?? ''),
    value: Number(p.value ?? 0),
  }))
  const stages = data.pipelineEnhanced ?? []
  const maxStageVal = Math.max(1, ...stages.map((s) => Number(s.value || 0)))
  const tasks = [...(data.overdueTasks ?? []), ...(data.todayTasks ?? []), ...(data.tasks ?? [])].slice(0, 6)
  const meetings = (data.meetings ?? []).filter((m) =>
    meetingDate ? String(m.start_at ?? '').startsWith(meetingDate) : true,
  )
  const attentionAlerts = data.attentionAlerts ?? []
  const orgGoals = data.orgGoals ?? []
  const teamActivities = (data.activity ?? []).slice(0, 6)
  const myActivities = (data.myActivity ?? []).slice(0, 6)
  const leadSources = data.charts?.leadSources ?? []

  const completeTask = async (taskId: string) => {
    try {
      await patch(`/api/resources/tasks/${taskId}`, { status: 'done' })
      toast('Task marked as completed.', 'good')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not complete task.', 'bad')
    }
  }

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!goalName.trim()) {
      toast('Goal name is required.', 'bad')
      return
    }
    setGoalBusy(true)
    try {
      await post('/api/goals', {
        name: goalName.trim(),
        goal_type: goalType,
        target_value: Number(goalTarget || 100000),
      })
      toast('Organizational goal created.', 'good')
      setGoalName('')
      setGoalModalOpen(false)
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not create goal.', 'bad')
    } finally {
      setGoalBusy(false)
    }
  }

  const homeCards: DashboardCardConfig[] = [
    {
      id: 'todays_meetings',
      title: "Today's Meetings",
      subtitle: `${meetings.length} scheduled on ${meetingDate}`,
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'operations',
      exportData: () => meetings,
    },
    {
      id: 'my_tasks',
      title: 'My Tasks',
      subtitle: `${tasks.length} assigned open task(s)`,
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'operations',
      exportData: () => tasks,
    },
    {
      id: 'needs_attention',
      title: 'Needs Attention',
      subtitle: `${attentionAlerts.reduce((acc, a) => acc + a.count, 0)} actionable item(s)`,
      defaultSpan: 2,
      defaultHeight: 'compact',
      category: 'operations',
      exportData: () => attentionAlerts,
    },
    {
      id: 'org_goals',
      title: 'Org Goals',
      subtitle: `${orgGoals.length} active target(s)`,
      defaultSpan: 2,
      defaultHeight: 'compact',
      category: 'executive',
      exportData: () => orgGoals,
    },
    {
      id: 'team_activity',
      title: 'Team Activity',
      subtitle: 'Latest workspace events across all members',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'team',
      exportData: () => teamActivities,
    },
    {
      id: 'my_activity',
      title: 'My Activity',
      subtitle: 'Recent actions performed by you',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'team',
      exportData: () => myActivities,
    },
    {
      id: 'my_pipeline',
      title: 'My Pipeline',
      subtitle: `Open ${money(pipelineValue, currency, true)} · Weighted ${money(weightedPipeline, currency, true)}`,
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'sales',
      exportData: () => stages,
    },
    {
      id: 'revenue_trajectory',
      title: 'Revenue Growth & Trajectory',
      subtitle: 'Closed-won performance across selected period',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'sales',
      exportData: () => revenueTrend,
    },
    {
      id: 'lead_channels',
      title: 'Lead Acquisition Channels',
      subtitle: 'Inbound lead attribution by source',
      defaultSpan: 2,
      defaultHeight: 'compact',
      category: 'marketing',
      exportData: () => leadSources,
    },
  ]

  return (
    <DashboardShell>
      <DashboardHeader
        meta={
          <>
            <span>{me?.org_name || 'GoFox Workspace'}</span>
            <span>·</span>
            <span>{todayFormatted}</span>
          </>
        }
        title={`${greeting}, ${firstName}`}
        subtitle={
          roleView === 'personal'
            ? 'Your personal tasks, meetings, and open pipeline follow-ups.'
            : roleView === 'sales_manager'
              ? 'Team pipeline velocity, quota attainment, and deal execution.'
              : roleView === 'marketing'
                ? 'Lead generation, conversion funnel, and campaign attribution.'
                : roleView === 'support'
                  ? 'Daily task queue, escalations, and customer operations.'
                  : 'Unified revenue velocity, pipeline conversion, and daily operations.'
        }
        onRefresh={reload}
        refreshing={loading}
        actions={
          <>
            <select
              aria-label="Dashboard role perspective"
              value={roleView}
              onChange={(e) => setRoleView(e.target.value as typeof roleView)}
              className="h-8 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink outline-none focus:border-accent"
            >
              <option value="executive">Executive View</option>
              <option value="personal">My Workspace</option>
              <option value="sales_manager">Sales Manager</option>
              <option value="marketing">Marketing</option>
              <option value="support">Support</option>
            </select>
            <PeriodPills options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
            <button
              type="button"
              onClick={() => setQuickCreateOpen(true)}
              className="gx-btn gx-btn-primary gx-btn-sm"
            >
              <Plus size={14} /> New Opportunity
            </button>
          </>
        }
      />

      <KpiGrid>
        <EnterpriseKpiCard
          label="Total Revenue"
          value={money(wonValue, currency, true)}
          change={`${wonGrowth >= 0 ? '+' : ''}${wonGrowth}%`}
          trend={wonGrowth > 0 ? 'up' : wonGrowth < 0 ? 'down' : 'neutral'}
          periodLabel={`vs prev ${periodLabel}`}
          icon={<DollarSign size={15} />}
          sparkline={revenueTrend.slice(-7).map((r) => r.value)}
          to="/sales"
        />
        <EnterpriseKpiCard
          label="Active Deals"
          value={number(openDeals)}
          hint={`${money(pipelineValue, currency, true)} open pipeline`}
          icon={<Handshake size={15} />}
          to="/sales/deals"
        />
        <EnterpriseKpiCard
          label="Qualified Leads"
          value={number(leadsCount)}
          hint={`${number(newLeadsCount)} new in ${periodLabel}`}
          icon={<Target size={15} />}
          to="/leads"
        />
        <EnterpriseKpiCard
          label="Conversion Rate"
          value={`${convRateVal}%`}
          hint={`${number(convertedLeadsCount)} leads converted`}
          trend={convRateVal >= 10 ? 'up' : 'neutral'}
          icon={<TrendingUp size={15} />}
          to="/crm/analytics"
        />
      </KpiGrid>

      <DashboardGrid
        dashboardId="home"
        dashboardLabel="Home"
        cards={homeCards}
        renderCard={(card, span, height, onSpanChange, onHeightChange, dragHandleProps) => {
          const common = {
            id: card.id,
            title: card.title,
            subtitle: card.subtitle,
            span,
            height,
            onSpanChange,
            onHeightChange,
            dragHandleProps,
            onExportCsv: () => exportCardToCsv(`GoFox_${card.id}`, card.exportData?.() || []),
            onExportJson: () => exportCardToJson(`GoFox_${card.id}`, card.exportData?.() || []),
          }

          if (card.id === 'todays_meetings') {
            return (
              <DashboardCard key={card.id} {...common}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="gx-input h-8 w-auto text-[11.5px]"
                  />
                  <Link to="/sales/calendar" className="text-[12px] font-semibold text-accent hover:underline">
                    Open calendar →
                  </Link>
                </div>
                {meetings.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="size-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center mb-2">
                      <Calendar size={18} />
                    </div>
                    <p className="text-[12.5px] text-muted">No meetings in this date range.</p>
                    <Link to="/sales/calendar" className="mt-1.5 text-[12px] font-semibold text-accent hover:underline">
                      Schedule meeting
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {meetings.map((m) => (
                      <div
                        key={String(m.id)}
                        onClick={() => navigate('/sales/calendar')}
                        className="flex items-center justify-between gap-3 py-2.5 cursor-pointer hover:opacity-85"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold text-ink">{String(m.title ?? 'Meeting')}</div>
                          <div className="text-[11px] text-faint">
                            {m.start_at ? formatDate(m.start_at, 'short') : ''} {m.location ? `· ${m.location}` : ''}
                          </div>
                        </div>
                        <Badge>{String(m.status ?? 'scheduled')}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'my_tasks') {
            return (
              <DashboardCard key={card.id} {...common}>
                <div className="mb-2 flex justify-end">
                  <Link to="/sales/tasks" className="text-[12px] font-semibold text-accent hover:underline">
                    View all tasks →
                  </Link>
                </div>
                {tasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <CheckCircle2 size={20} className="text-faint mb-1.5" />
                    <p className="text-[12.5px] text-muted">All caught up — no pending tasks.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {tasks.map((t) => (
                      <div key={String(t.id)} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BrandCheckbox
                            checked={t.status === 'done'}
                            onChange={() => void completeTask(String(t.id))}
                            ariaLabel={`Complete ${t.title ?? 'task'}`}
                          />
                          <div className="min-w-0 cursor-pointer" onClick={() => openContextPanel('tasks', String(t.id), reload)}>
                            <div className="truncate text-[13px] font-medium text-ink hover:text-accent">{String(t.title ?? 'Untitled task')}</div>
                            <div className="text-[11px] text-faint">
                              {t.due_date ? `Due ${String(t.due_date).slice(0, 10)}` : 'No due date'}
                            </div>
                          </div>
                        </div>
                        <Badge tone={t.priority === 'urgent' || t.priority === 'high' ? 'danger' : 'default'}>
                          {titleCase(t.priority ?? 'normal')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'needs_attention') {
            return (
              <DashboardCard key={card.id} {...common}>
                {attentionAlerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <CheckCircle2 size={20} className="text-emerald-500 mb-1.5" />
                    <p className="text-[12.5px] text-muted">All clear — no items require attention.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {attentionAlerts.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/40 px-3 py-2 text-[12px]"
                      >
                        <div className="flex items-center gap-2 font-medium text-ink">
                          <AlertTriangle size={14} className={a.tone === 'danger' ? 'text-rose-500' : 'text-amber-500'} />
                          <span>
                            <strong>{a.count}</strong> {a.label}
                          </span>
                        </div>
                        <Link to={a.href} className="font-semibold text-accent hover:underline shrink-0">
                          Review →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'org_goals') {
            return (
              <DashboardCard key={card.id} {...common}>
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setGoalModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline cursor-pointer"
                  >
                    <Plus size={12} /> New Goal
                  </button>
                </div>
                {orgGoals.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <Flag size={18} className="text-faint mb-1.5" />
                    <p className="text-[12.5px] text-muted">No organizational goals configured yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orgGoals.map((g) => (
                      <div key={String(g.id)} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-ink truncate">{String(g.name)}</span>
                          <span className="tabular-nums text-muted font-medium">
                            {Number(g.progress_pct ?? 0)}% ({number(Number(g.current_value ?? 0))} / {number(Number(g.target_value ?? 0))})
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Number(g.progress_pct ?? 0)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'team_activity') {
            return (
              <DashboardCard key={card.id} {...common}>
                {teamActivities.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Users size={20} className="text-faint mb-1.5" />
                    <p className="text-[12.5px] text-muted">No recent team activity recorded.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {teamActivities.map((a) => (
                      <div key={String(a.id)} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Avatar name={String(a.actor ?? 'S')} size={24} />
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-medium text-ink">
                              {String(a.summary ?? a.type ?? 'Activity')}
                            </div>
                            <div className="text-[11px] text-faint">{String(a.actor ?? 'System')}</div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-faint">{timeAgo(a.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'my_activity') {
            return (
              <DashboardCard key={card.id} {...common}>
                {myActivities.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <User size={20} className="text-faint mb-1.5" />
                    <p className="text-[12.5px] text-muted">No recent activity for your account yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {myActivities.map((a) => (
                      <div key={String(a.id)} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-ink">
                            {String(a.summary ?? a.type ?? 'Activity')}
                          </div>
                          <div className="text-[11px] text-faint capitalize">{String(a.type ?? 'event').replace(/\./g, ' ')}</div>
                        </div>
                        <span className="shrink-0 text-[11px] text-faint">{timeAgo(a.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'my_pipeline') {
            return (
              <DashboardCard key={card.id} {...common}>
                <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl border border-line bg-surface-2/40 p-2.5 text-center text-[11.5px]">
                  <div>
                    <div className="text-faint">Open Deals</div>
                    <div className="font-bold text-ink text-[14px]">{number(openDeals)}</div>
                  </div>
                  <div>
                    <div className="text-faint">Weighted</div>
                    <div className="font-bold text-ink text-[14px]">{money(weightedPipeline, currency, true)}</div>
                  </div>
                  <div>
                    <div className="text-faint">Won ({periodLabel})</div>
                    <div className="font-bold text-emerald-600 text-[14px]">{money(periodWonValue, currency, true)}</div>
                  </div>
                </div>
                {stages.length === 0 ? (
                  <div className="py-6 text-center text-[12.5px] text-muted">No active pipeline stages configured.</div>
                ) : (
                  <div className="space-y-2.5">
                    {stages.map((s) => {
                      const pct = Math.max(4, Math.round((Number(s.value || 0) / maxStageVal) * 100))
                      return (
                        <div key={s.id} className="space-y-1 cursor-pointer" onClick={() => navigate('/sales/deals')}>
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-ink">
                              {s.name} <span className="text-faint">({s.probability}%)</span>
                            </span>
                            <span className="tabular-nums font-medium text-muted">
                              {money(Number(s.value || 0), currency, true)} · {s.deal_count} deals
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'revenue_trajectory') {
            return (
              <DashboardCard key={card.id} {...common}>
                <div className="mb-2 flex justify-end">
                  <div className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setChartType('line')}
                      className={cx(
                        'rounded px-2 py-0.5 font-medium cursor-pointer',
                        chartType === 'line' ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted',
                      )}
                    >
                      Line
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartType('bar')}
                      className={cx(
                        'rounded px-2 py-0.5 font-medium cursor-pointer',
                        chartType === 'bar' ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted',
                      )}
                    >
                      Bar
                    </button>
                  </div>
                </div>
                {chartType === 'line' ? (
                  <LineChart data={revenueTrend} height={180} format={(v) => money(v, currency, true)} />
                ) : (
                  <BarChart data={revenueTrend} height={180} format={(v) => money(v, currency, true)} />
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'lead_channels') {
            return (
              <DashboardCard key={card.id} {...common}>
                <Donut
                  data={leadSources.map((s) => ({ label: String(s.label), value: Number(s.value || 0) }))}
                  centerLabel="leads"
                  centerValue={number(leadsCount)}
                />
              </DashboardCard>
            )
          }

          return null
        }}
      />

      {quickCreateOpen ? (
        <RecordFormDrawer
          entity="deals"
          open={quickCreateOpen}
          record={null}
          onClose={() => setQuickCreateOpen(false)}
          onSaved={() => {
            setQuickCreateOpen(false)
            reload()
          }}
        />
      ) : null}

      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Create Organizational Goal"
        footer={
          <>
            <Button size="sm" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" loading={goalBusy} onClick={(e) => void createGoal(e as any)}>
              Save Goal
            </Button>
          </>
        }
      >
        <form onSubmit={createGoal} className="space-y-3">
          <FormRow label="Goal Name *">
            <input
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="e.g. Q4 Enterprise Revenue Target"
              className="gx-input"
            />
          </FormRow>
          <div className="grid grid-cols-2 gap-3">
            <FormRow label="Goal Type">
              <select value={goalType} onChange={(e) => setGoalType(e.target.value as any)} className="gx-select">
                <option value="revenue">Revenue (Automated)</option>
                <option value="deals">Won Deals (Automated)</option>
                <option value="leads">Total Leads (Automated)</option>
                <option value="contacts">Total Contacts (Automated)</option>
                <option value="custom">Custom Metric</option>
              </select>
            </FormRow>
            <FormRow label="Target Value *">
              <input
                type="number"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="gx-input"
              />
            </FormRow>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  )
}
