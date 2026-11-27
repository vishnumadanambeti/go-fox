import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  Building2,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileSignature,
  FileText,
  Handshake,
  MoreHorizontal,
  Package,
  Phone,
  Plus,
  Printer,
  Receipt,
  Target,
  TrendingUp,
  GripVertical,
  Kanban,
  List,
  Table,
} from 'lucide-react'
import { patch, post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { formatDate, formatDateTime, money, number, titleCase } from '../lib/format'
import { DragDropProvider, DragOverlay, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/react'
import {
  AnimatedCheckbox,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorState,
  FormRow,
  IconButton,
  Kpi,
  MenuItem,
  Modal,
  PageHeader,
  SearchableSelect,
  Spinner,
  StatusBadge,
  TableSkeleton,
  cx,
} from '../components/ui'
import { BarChart, Funnel, LineChart } from '../components/charts'
import { RecordDetailPage, RecordFormDrawer, ResourcePage } from '../components/resource'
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

/* --------------------------------------------------------------- dashboard */

export function SalesDashboardPage() {
  const { me, meta } = useApp()
  const navigate = useNavigate()
  const [range, setRange] = useState<'30' | '90' | 'quarter' | 'all'>('30')
  const { data, loading, error, reload } = useFetch<any>(`/api/dashboards/sales?range=${range}`)
  const currency = me?.currency ?? meta?.currentUser.currency ?? 'USD'

  if (loading && !data) {
    return (
      <DashboardShell>
        <div className="h-16 animate-pulse rounded-xl bg-surface-2" />
        <KpiGrid>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-2" />
          ))}
        </KpiGrid>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-64 animate-pulse rounded-xl bg-surface-2" />
        </div>
      </DashboardShell>
    )
  }

  if (error || !data) {
    return <ErrorState message={error?.message ?? 'Sales dashboard unavailable'} onRetry={reload} />
  }

  const totals = data.totals ?? {}
  const wonCount = Number(totals.won_count || 0)
  const lostCount = Number(totals.lost_count || 0)
  const openDeals = Number(totals.open_deals || 0)
  const totalDecided = wonCount + lostCount
  const winRate = totalDecided > 0 ? Math.round((wonCount / totalDecided) * 1000) / 10 : 0
  const wonVal = Number(totals.won_value || 0)
  const openVal = Number(totals.open_value || 0)
  const weightedVal = Number(totals.weighted_value || 0)

  const stages: Row[] = data.byStage ?? []
  const maxStageVal = Math.max(1, ...stages.map((s) => Number(s.value || 0)))
  const leaders: Row[] = (data.byOwner ?? []).slice().sort((a: Row, b: Row) => Number(b.won_value || b.value || 0) - Number(a.won_value || a.value || 0))
  const trend: Row[] = data.trend ?? []
  const closingSoon: Row[] = data.closesSoon ?? []
  const docs: Row[] = data.docs ?? []

  const salesCards: DashboardCardConfig[] = [
    {
      id: 'revenue_velocity',
      title: 'Revenue & Deal Velocity',
      subtitle: 'Monthly opportunity creation pace',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'sales',
      exportData: () => trend,
    },
    {
      id: 'sales_funnel',
      title: 'Sales Pipeline Funnel',
      subtitle: 'Active deal value across pipeline stages',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'sales',
      exportData: () => stages,
    },
    {
      id: 'sales_performance',
      title: 'Sales Representative Performance',
      subtitle: 'Closed-won revenue and open pipeline by owner',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'team',
      exportData: () => leaders,
    },
    {
      id: 'upcoming_closures',
      title: 'Upcoming Deal Closures',
      subtitle: 'Opportunities scheduled to close soon',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'sales',
      exportData: () => closingSoon,
    },
    {
      id: 'commercial_docs',
      title: 'Commercial Documents & Telephony',
      subtitle: 'Quotes issued, paid invoices, and logged calls',
      defaultSpan: 4,
      defaultHeight: 'compact',
      category: 'operations',
      exportData: () => docs,
    },
  ]

  return (
    <DashboardShell>
      <DashboardHeader
        meta={<span>Revenue Operations</span>}
        title="Sales Dashboard"
        subtitle="Pipeline velocity, closed-won revenue, and rep performance."
        onRefresh={reload}
        refreshing={loading}
        actions={
          <>
            <PeriodPills
              options={[
                { id: '30', label: '30D' },
                { id: '90', label: '90D' },
                { id: 'quarter', label: 'Quarter' },
                { id: 'all', label: 'All' },
              ]}
              value={range}
              onChange={setRange}
            />
            <button type="button" onClick={() => navigate('/sales/deals')} className="gx-btn gx-btn-primary gx-btn-sm">
              <Plus size={14} /> Open Pipeline
            </button>
          </>
        }
      />

      <KpiGrid>
        <EnterpriseKpiCard
          label="Total Revenue"
          value={money(wonVal, currency, true)}
          hint={`${number(wonCount)} closed-won deals`}
          trend={wonVal > 0 ? 'up' : 'neutral'}
          icon={<TrendingUp size={15} />}
          to="/sales/deals"
        />
        <EnterpriseKpiCard
          label="Open Opportunities"
          value={number(openDeals)}
          hint={`${number(totals.total_deals ?? 0)} total deals`}
          icon={<Handshake size={15} />}
          to="/sales/deals"
        />
        <EnterpriseKpiCard
          label="Pipeline Value"
          value={money(openVal, currency, true)}
          hint={`Weighted ${money(weightedVal, currency, true)}`}
          icon={<Target size={15} />}
          to="/sales/deals"
        />
        <EnterpriseKpiCard
          label="Win Rate"
          value={`${winRate}%`}
          hint={`${wonCount} won · ${lostCount} lost`}
          trend={winRate >= 25 ? 'up' : 'neutral'}
          icon={<CheckCircle2 size={15} />}
          to="/reports"
        />
      </KpiGrid>

      <DashboardGrid
        dashboardId="sales"
        dashboardLabel="Sales"
        cards={salesCards}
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
            onExportCsv: () => exportCardToCsv(`GoFox_Sales_${card.id}`, card.exportData?.() || []),
            onExportJson: () => exportCardToJson(`GoFox_Sales_${card.id}`, card.exportData?.() || []),
          }

          if (card.id === 'revenue_velocity') {
            return (
              <DashboardCard key={card.id} {...common}>
                <LineChart
                  data={trend.map((t) => ({ label: String(t.month ?? t.day ?? ''), value: Number(t.value ?? t.count ?? 0) }))}
                  height={180}
                  format={(v) => money(v, currency, true)}
                />
              </DashboardCard>
            )
          }

          if (card.id === 'sales_funnel') {
            return (
              <DashboardCard key={card.id} {...common}>
                {stages.length === 0 ? (
                  <div className="py-10 text-center text-[12.5px] text-muted">No open pipeline stages.</div>
                ) : (
                  <div className="space-y-3">
                    {stages.map((s) => {
                      const pct = Math.max(4, Math.round((Number(s.value || 0) / maxStageVal) * 100))
                      return (
                        <div key={String(s.id)} className="space-y-1">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-ink">{String(s.name)}</span>
                            <span className="tabular-nums text-muted">
                              {money(Number(s.value || 0), currency, true)} · {number(s.deal_count ?? 0)} deals
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'sales_performance') {
            return (
              <DashboardCard key={card.id} {...common}>
                {leaders.length === 0 ? (
                  <div className="py-8 text-center text-[12.5px] text-muted">No sales rep records.</div>
                ) : (
                  <div className="divide-y divide-line">
                    {leaders.slice(0, 6).map((rep) => (
                      <div key={String(rep.id)} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar name={rep.name} size={26} />
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium text-ink">{String(rep.name)}</div>
                            <div className="text-[11px] text-faint">
                              {number(rep.won ?? 0)} won · {number(rep.deals ?? 0)} open
                            </div>
                          </div>
                        </div>
                        <div className="text-right tabular-nums text-[13px] font-semibold text-ink">
                          {money(Number(rep.won_value ?? 0), currency, true)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'upcoming_closures') {
            return (
              <DashboardCard key={card.id} {...common}>
                {closingSoon.length === 0 ? (
                  <div className="py-8 text-center text-[12.5px] text-muted">No deals closing in the next 21 days.</div>
                ) : (
                  <div className="divide-y divide-line">
                    {closingSoon.slice(0, 5).map((d) => (
                      <div
                        key={String(d.id)}
                        onClick={() => navigate(`/sales/deals/${d.id}`)}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 cursor-pointer hover:opacity-85"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-ink">{String(d.name)}</div>
                          <div className="text-[11px] text-faint">
                            Close {d.expected_close ? formatDate(d.expected_close, 'day') : 'TBD'}
                          </div>
                        </div>
                        <span className="tabular-nums text-[13px] font-semibold text-ink">
                          {money(Number(d.value ?? 0), currency, true)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'commercial_docs') {
            return (
              <DashboardCard key={card.id} {...common}>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <div className="text-[11.5px] text-muted">Quotes Issued</div>
                    <div className="mt-1 text-xl font-semibold text-ink tabular-nums">{number(totals.quotes ?? 0)}</div>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <div className="text-[11.5px] text-muted">Paid Invoices</div>
                    <div className="mt-1 text-xl font-semibold text-ink tabular-nums">
                      {number(totals.paid_invoices ?? 0)} · {money(Number(totals.paid_value ?? 0), currency, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <div className="text-[11.5px] text-muted">Logged Calls</div>
                    <div className="mt-1 text-xl font-semibold text-ink tabular-nums">
                      {number(totals.calls ?? 0)} ({docs.length} docs)
                    </div>
                  </div>
                </div>
              </DashboardCard>
            )
          }

          return null
        }}
      />
    </DashboardShell>
  )
}

/* ------------------------------------------------------------------- deals */
function KanbanDealCard({
  deal,
  currency,
  companyName,
  ownerName,
  canAdvance,
  onAdvance,
  onClick,
}: {
  deal: Row
  currency: string
  companyName?: string
  ownerName?: string
  canAdvance: boolean
  onAdvance: () => void
  onClick: () => void
}) {
  const { ref: setNodeRef, isDragging } = useDraggable({
    id: String(deal.id),
    data: { type: 'deal', deal, stageId: String(deal.stage_id) },
  })

  return (
    <div
      ref={setNodeRef}
      className={cx(
        'group relative cursor-grab rounded-2xl border border-line bg-surface p-3.5 shadow-2xs transition-all hover:border-accent hover:shadow-sm active:cursor-grabbing',
        isDragging && 'opacity-30 border-dashed border-accent scale-95',
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="line-clamp-2 text-[13px] font-bold text-ink group-hover:text-accent transition-colors">
          {deal.name}
        </span>
        {canAdvance ? (
          <button
            type="button"
            title="Advance to next stage"
            onClick={(e) => {
              e.stopPropagation()
              onAdvance()
            }}
            className="opacity-0 group-hover:opacity-100 flex size-5 items-center justify-center rounded-lg bg-surface-2 text-muted hover:bg-accent-soft hover:text-accent transition-all"
          >
            <ChevronRight size={13} />
          </button>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-[13.5px] font-extrabold text-ink tabular-nums">
          {money(deal.value, deal.currency ?? currency, true)}
        </span>
        <span className="flex items-center gap-1 text-[11px] font-medium text-muted">
          <Clock size={11} />
          {deal.expected_close ? formatDate(deal.expected_close, 'day') : 'No date'}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2 text-[11px] text-muted">
        <span className="flex items-center gap-1 truncate max-w-[130px]">
          <Building2 size={11} className="text-faint" />
          <span className="truncate">{companyName ?? '—'}</span>
        </span>
        <span className="flex items-center gap-1 font-semibold text-ink">
          <span className="flex size-4.5 items-center justify-center rounded-full bg-accent-soft text-[9px] font-bold text-accent">
            {ownerName?.charAt(0) ?? 'U'}
          </span>
          {ownerName?.split(' ')[0] ?? 'Unassigned'}
        </span>
      </div>
    </div>
  )
}

function KanbanStageColumn({
  stage,
  dealsCount,
  value,
  currency,
  isWon,
  isLost,
  onAddDeal,
  children,
}: {
  stage: Row
  dealsCount: number
  value: number
  currency: string
  isWon: boolean
  isLost: boolean
  onAddDeal?: (stageId: string) => void
  children: React.ReactNode
}) {
  const { ref: setNodeRef, isDropTarget } = useDroppable({
    id: String(stage.id),
    data: { type: 'stage', stageId: String(stage.id) },
  })

  return (
    <div
      ref={setNodeRef}
      className={cx(
        'flex min-w-[280px] max-w-[340px] flex-1 basis-0 flex-col rounded-2xl border transition-all duration-150',
        isDropTarget
          ? 'border-accent ring-2 ring-accent/30 bg-accent-soft/30 shadow-md scale-[1.01]'
          : 'border-line bg-surface-2/60 shadow-2xs',
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between border-b border-line/60 bg-surface px-4 py-3 rounded-t-2xl">
        <div>
          <div className="flex items-center gap-2">
            <span className={cx('size-2 rounded-full', isWon ? 'bg-good' : isLost ? 'bg-danger' : 'bg-accent')} />
            <span className="text-[13px] font-bold text-ink">{stage.name}</span>
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-muted">
            {dealsCount} deal{dealsCount === 1 ? '' : 's'} · {money(value, currency, true)}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge tone={isWon ? 'good' : isLost ? 'danger' : 'default'}>{stage.probability ?? 50}%</Badge>
          {onAddDeal ? (
            <button
              type="button"
              onClick={() => onAddDeal(String(stage.id))}
              className="flex size-6 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:border-accent hover:text-accent transition shadow-2xs"
              title={`Add deal to ${stage.name}`}
            >
              <Plus size={12} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Cards List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto gx-scroll p-2.5 min-h-[320px]">
        {children}
        {dealsCount === 0 ? (
          <div className="flex flex-col h-32 items-center justify-center gap-2 rounded-xl border border-dashed border-line/80 text-[11.5px] font-medium text-faint">
            <span>Drop deals here</span>
            {onAddDeal ? (
              <button
                type="button"
                onClick={() => onAddDeal(String(stage.id))}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-accent hover:text-accent transition shadow-2xs"
              >
                <Plus size={12} /> Add deal
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function DealsPage() {
  const { meta, toast, refreshMeta } = useApp()
  const navigate = useNavigate()
  const [view, setView] = useState<'board' | 'list'>('board')
  const [createOpen, setCreateOpen] = useState(false)
  const [createStagePreset, setCreateStagePreset] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [ownerFilter, setOwnerFilter] = useState('')
  const [pipelineFilter, setPipelineFilter] = useState('')
  const [stageOverrides, setStageOverrides] = useState<Record<string, string>>({})
  const { data, loading, error, reload } = useFetch<{ data: Row[]; total: number }>('/api/resources/deals?limit=100&sort=value&dir=desc')

  useEffect(() => {
    if (!pipelineFilter && meta?.pipelines[0]?.id) setPipelineFilter(String(meta.pipelines[0].id))
  }, [meta?.pipelines, pipelineFilter])

  useEffect(() => {
    if (!data?.data) return
    setStageOverrides((current) => {
      let changed = false
      const next = { ...current }
      for (const [dealId, stageId] of Object.entries(current)) {
        if (data.data.some((deal) => String(deal.id) === dealId && String(deal.stage_id) === stageId)) {
          delete next[dealId]
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [data])

  const stages = useMemo(() => {
    const available = meta?.stages ?? []
    const selected = pipelineFilter
      ? available.filter((stage) => String(stage.pipeline_id ?? '') === pipelineFilter)
      : available
    if (selected.length > 0) return selected
    return [
      { id: 'stage-qual', name: 'Qualification', probability: 10 },
      { id: 'stage-disc', name: 'Discovery', probability: 25 },
      { id: 'stage-prop', name: 'Proposal', probability: 55 },
      { id: 'stage-nego', name: 'Negotiation', probability: 75 },
      { id: 'stage-won', name: 'Closed Won', probability: 100 },
    ]
  }, [meta?.stages, pipelineFilter])
  const allDeals: Row[] = (data?.data ?? []).map((deal): Row => ({
    ...deal,
    stage_id: stageOverrides[String(deal.id)] ?? deal.stage_id,
  }))

  const filteredDeals = allDeals.filter((deal) => {
    const matchesSearch =
      !search ||
      String(deal.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      String(meta?.companies.find((c) => c.id === deal.company_id)?.name ?? '').toLowerCase().includes(search.toLowerCase())
    const matchesOwner = !ownerFilter || deal.owner_id === ownerFilter
    const matchesPipeline = !pipelineFilter || String(deal.pipeline_id ?? '') === pipelineFilter
    return matchesSearch && matchesOwner && matchesPipeline
  })
  const openDeals = filteredDeals.filter((deal) => deal.status === 'open')
  const wonDeals = filteredDeals.filter((deal) => deal.status === 'won')
  const pipelineValue = openDeals.reduce((sum, deal) => sum + Number(deal.value ?? 0), 0)
  const weightedForecast = openDeals.reduce((sum, deal) => {
    const stage = stages.find((entry) => entry.id === deal.stage_id)
    return sum + Number(deal.value ?? 0) * Number(deal.probability ?? stage?.probability ?? 50) / 100
  }, 0)
  const closedWonValue = wonDeals.reduce((sum, deal) => sum + Number(deal.value ?? 0), 0)

  const move = async (deal: Row, stageId: string) => {
    if (deal.stage_id === stageId) return
    const previousStage = String(deal.stage_id ?? '')
    setStageOverrides((current) => ({ ...current, [String(deal.id)]: stageId }))
    try {
      await post(`/api/deals/${deal.id}/stage`, { stage_id: stageId })
      toast('Deal stage updated.', 'good')
      reload()
      refreshMeta()
    } catch (err: any) {
      setStageOverrides((current) => {
        const next = { ...current }
        if (previousStage) next[String(deal.id)] = previousStage
        else delete next[String(deal.id)]
        return next
      })
      toast(err?.message ?? 'Could not move the deal.', 'bad')
    }
  }

  const advanceNextStage = async (deal: Row) => {
    if (deal.status === 'won' || deal.status === 'lost') return
    const currentIdx = stages.findIndex((s) => s.id === deal.stage_id)
    if (currentIdx >= 0 && currentIdx < stages.length - 1) {
      const nextStage = stages[currentIdx + 1]
      await move(deal, nextStage.id)
    }
  }

  const [activeDealId, setActiveDealId] = useState<string | null>(null)
  const activeDeal = allDeals.find((d) => String(d.id) === activeDealId)

  const handleDragStart = (event: any) => {
    if (event.operation?.source?.id) {
      setActiveDealId(String(event.operation.source.id))
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDealId(null)
    if (event.canceled) return
    const { source, target } = event.operation
    if (!source || !target) return
    const dealId = String(source.id)
    const deal = allDeals.find((d) => String(d.id) === dealId)
    if (!deal) return

    let targetStageId: string | null = null
    const targetData = target.data as Record<string, unknown> | undefined
    if (targetData?.type === 'stage' || targetData?.stageId) {
      targetStageId = String(targetData.stageId || target.id)
    } else if (targetData?.type === 'deal') {
      targetStageId = String(targetData.stageId)
    } else {
      targetStageId = String(target.id)
    }

    if (targetStageId && stages.some((s) => String(s.id) === targetStageId)) {
      void move(deal, targetStageId)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title="Deals & Opportunities"
        subtitle={`${data?.total ?? 0} total deals · ${money(pipelineValue, meta?.currentUser.currency)} active pipeline`}
      >
        <div className="flex overflow-hidden rounded-lg border border-line bg-surface">
          {(['board', 'list'] as const).map((option) => (
            <button
              key={option}
              className={cx('px-3 py-1 text-[12px] font-medium capitalize transition-colors', view === option ? 'bg-accent text-white font-semibold' : 'text-muted hover:bg-surface-2')}
              onClick={() => setView(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <IconButton label="Refresh" onClick={reload}>
          <Download size={15} className="rotate-180" />
        </IconButton>
        <Button
          size="sm"
          variant="primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={14} /> New Deal
        </Button>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 border-b border-line bg-surface p-4 lg:grid-cols-4">
        {[
          ['Pipeline value', money(pipelineValue, meta?.currentUser.currency), 'text-ink'],
          ['Open deals', openDeals.length, 'text-accent'],
          ['Weighted forecast', money(weightedForecast, meta?.currentUser.currency), 'text-info'],
          ['Closed won', money(closedWonValue, meta?.currentUser.currency), 'text-good'],
        ].map(([label, value, tone]) => (
          <Card key={String(label)} className="p-3.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</div>
            <div className={`mt-1 text-[17px] font-bold ${tone} tabular-nums`}>{value}</div>
          </Card>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2">
          <input
            className="gx-input h-8 w-64 text-[12px]"
            placeholder="Search deals by name or company…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="gx-select h-8 w-44 text-[12px]"
            value={pipelineFilter}
            onChange={(event) => setPipelineFilter(event.target.value)}
            aria-label="Filter by pipeline"
          >
            <option value="">All Pipelines</option>
            {meta?.pipelines.map((pipeline) => (
              <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>
            ))}
          </select>
          <select
            className="gx-select h-8 w-44 text-[12px]"
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            aria-label="Filter by owner"
          >
            <option value="">All Deal Owners</option>
            {meta?.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2 text-[12px] text-muted font-medium">
          <span>{filteredDeals.length} deals · {openDeals.length} open</span>
        </div>
      </div>

      {view === 'list' ? (
        <div className="p-4">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="gx-table">
                <thead>
                  <tr><th>Deal</th><th>Company</th><th>Stage</th><th>Value</th><th>Probability</th><th>Expected close</th><th>Owner</th></tr>
                </thead>
                <tbody>
                  {filteredDeals.map((deal) => {
                    const company = meta?.companies.find((item) => item.id === deal.company_id)
                    const owner = meta?.users.find((item) => item.id === deal.owner_id)
                    const stage = stages.find((item) => item.id === deal.stage_id)
                    return (
                      <tr key={String(deal.id)} className="cursor-pointer" onClick={() => navigate(`/sales/deals/${deal.id}`)}>
                        <td className="font-medium">{String(deal.name ?? 'Untitled deal')}</td>
                        <td>{String(company?.name ?? '—')}</td>
                        <td><StatusBadge value={stage?.name ?? deal.status} /></td>
                        <td className="font-semibold tabular-nums">{money(deal.value, deal.currency ?? meta?.currentUser.currency, true)}</td>
                        <td>{Number(deal.probability ?? stage?.probability ?? 0)}%</td>
                        <td>{deal.expected_close ? formatDate(deal.expected_close, 'day') : '—'}</td>
                        <td>{String(owner?.name ?? 'Unassigned')}</td>
                      </tr>
                    )
                  })}
                  {!filteredDeals.length ? <tr><td colSpan={7} className="py-10 text-center text-muted">No deals match these filters.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="overflow-x-auto gx-scroll p-4">
          <DragDropProvider onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="flex min-h-[480px] gap-4 pb-4">
              {stages.map((stage, stageIdx) => {
                const stageName = String(stage.name ?? `Stage ${stageIdx + 1}`)
                const stageDeals = filteredDeals.filter((deal) => {
                  if (deal.stage_id === stage.id) return true
                  if (stageIdx === 0 && (!deal.stage_id || !stages.some((s) => s.id === deal.stage_id))) return true
                  return false
                })
                const value = stageDeals.reduce((sum, deal) => sum + Number(deal.value ?? 0), 0)
                const isWon = stageName.toLowerCase().includes('won')
                const isLost = stageName.toLowerCase().includes('lost')

                return (
                  <KanbanStageColumn
                    key={stage.id}
                    stage={stage}
                    dealsCount={stageDeals.length}
                    value={value}
                    currency={meta?.currentUser.currency ?? 'USD'}
                    isWon={isWon}
                    isLost={isLost}
                    onAddDeal={(stageId) => {
                      setCreateStagePreset(stageId)
                      setCreateOpen(true)
                    }}
                  >
                    {stageDeals.map((deal) => {
                      const company = meta?.companies.find((c) => c.id === deal.company_id)
                      const owner = meta?.users.find((u) => u.id === deal.owner_id)
                      return (
                        <KanbanDealCard
                          key={deal.id}
                          deal={deal}
                          currency={meta?.currentUser.currency ?? 'USD'}
                          companyName={company?.name}
                          ownerName={owner?.name}
                          canAdvance={!isWon && !isLost && stageIdx < stages.length - 1}
                          onAdvance={() => void advanceNextStage(deal)}
                          onClick={() => navigate(`/sales/deals/${deal.id}`)}
                        />
                      )
                    })}
                  </KanbanStageColumn>
                )
              })}
            </div>

            <DragOverlay>
              {activeDeal ? (
                <div className="w-72 rounded-2xl border-2 border-accent bg-surface p-4 shadow-2xl opacity-95 rotate-2">
                  <div className="text-[13px] font-bold text-ink">{activeDeal.name}</div>
                  <div className="mt-1 text-[13.5px] font-extrabold text-accent">
                    {money(activeDeal.value, activeDeal.currency ?? meta?.currentUser.currency, true)}
                  </div>
                </div>
              ) : null}
            </DragOverlay>
          </DragDropProvider>
          <p className="mt-4 text-[11px] text-muted">
            Drag cards between columns with persistent DnD-kit or use the chevron advance arrow to progress opportunities. Stage moves create live audit activities and trigger automated workflows.
          </p>
        </div>
      )}

      <DealCreateModal
        open={createOpen}
        presetStageId={createStagePreset}
        onClose={() => {
          setCreateOpen(false)
          setCreateStagePreset(null)
        }}
        onCreated={() => {
          setCreateOpen(false)
          setCreateStagePreset(null)
          reload()
          refreshMeta()
        }}
      />
    </div>
  )
}

function DealCreateModal({
  open,
  presetStageId,
  onClose,
  onCreated,
}: {
  open: boolean
  presetStageId?: string | null
  onClose: () => void
  onCreated: () => void
}) {
  const { meta, toast } = useApp()
  const [saving, setSaving] = useState(false)
  const [linkCompany, setLinkCompany] = useState(false)
  const [form, setForm] = useState<Row>({})

  useEffect(() => {
    if (!open) return
    const pipelineId = meta?.pipelines[0]?.id ?? ''
    const firstStage = meta?.stages.find((stage) => stage.pipeline_id === pipelineId) ?? meta?.stages[0]
    const chosenStageId = presetStageId || firstStage?.id || ''
    const chosenStage = meta?.stages.find((s) => s.id === chosenStageId)
    setLinkCompany(false)
    setForm({
      name: '',
      contact_id: '',
      company_id: '',
      pipeline_id: pipelineId,
      stage_id: chosenStageId,
      value: '',
      currency: meta?.currentUser.currency ?? 'USD',
      probability: chosenStage?.probability ?? firstStage?.probability ?? 10,
      expected_close: '',
      owner_id: meta?.currentUser.id ?? '',
      source: '',
      status: 'open',
      description: '',
    })
  }, [open, presetStageId, meta])

  const stages = meta?.stages.filter((stage) => !form.pipeline_id || stage.pipeline_id === form.pipeline_id) ?? []
  const currencySymbol: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', INR: '₹', AED: 'د.إ' }
  const set = (key: string, value: unknown) => setForm((current) => ({ ...current, [key]: value }))

  const handlePipelineChange = (pipelineId: string) => {
    const firstStage = meta?.stages.find((stage) => stage.pipeline_id === pipelineId)
    setForm((current) => ({
      ...current,
      pipeline_id: pipelineId,
      stage_id: firstStage?.id ?? '',
      probability: firstStage?.probability ?? current.probability,
    }))
  }

  const handleStageChange = (stageId: string) => {
    const stage = meta?.stages.find((item) => item.id === stageId)
    setForm((current) => ({
      ...current,
      stage_id: stageId,
      probability: stage?.probability ?? current.probability,
    }))
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!String(form.name ?? '').trim()) {
      toast('Deal name is required.', 'bad')
      return
    }
    if (!form.contact_id) {
      toast('Choose a primary contact for this deal.', 'bad')
      return
    }
    if (form.value === '' || !Number.isFinite(Number(form.value)) || Number(form.value) < 0) {
      toast('Enter a valid deal value.', 'bad')
      return
    }

    setSaving(true)
    try {
      const result = await post<{ record: Row; warning?: string }>('/api/resources/deals', {
        ...form,
        name: String(form.name).trim(),
        value: Number(form.value),
        company_id: linkCompany ? form.company_id || null : null,
        contact_id: form.contact_id,
        owner_id: form.owner_id || null,
        source: String(form.source ?? '').trim() || null,
        expected_close: form.expected_close || null,
        description: String(form.description ?? '').trim() || null,
      })
      toast(result.warning ?? 'Deal created.', 'good')
      onCreated()
    } catch (error: any) {
      toast(error?.message ?? 'Could not create the deal. Your entries are still here.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Deal"
      wide
      footer={
        <>
          <Button size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" variant="primary" type="submit" form="deal-create-form" loading={saving}>
            Create Deal
          </Button>
        </>
      }
    >
      <form id="deal-create-form" onSubmit={(event) => void handleCreate(event)} className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-accent/15 bg-accent-soft/50 p-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-accent shadow-xs">
            <Handshake size={17} />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-ink">Turn an opportunity into a clear next step</p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">Add the essentials, connect the right people, and set a realistic forecast.</p>
          </div>
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <div>
              <h3 className="text-[12.5px] font-semibold text-ink">Deal details</h3>
              <p className="mt-0.5 text-[11px] text-muted">The opportunity name and value shown across your pipeline.</p>
            </div>
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[10.5px] font-medium text-muted">Required fields marked *</span>
          </div>
          <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <FormRow label="Deal name *" className="lg:col-span-2">
              <input autoFocus className="gx-input" placeholder="e.g. Enterprise platform renewal" value={String(form.name ?? '')} onChange={(event) => set('name', event.target.value)} />
            </FormRow>
            <FormRow label="Deal value *">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-muted">{currencySymbol[String(form.currency ?? 'USD')] ?? String(form.currency ?? 'USD')}</span>
                <input className="gx-input pl-12" type="number" min="0" step="0.01" placeholder="0.00" value={String(form.value ?? '')} onChange={(event) => set('value', event.target.value)} />
              </div>
            </FormRow>
            <FormRow label="Primary contact *">
              <SearchableSelect
                value={String(form.contact_id ?? '')}
                options={(meta?.contacts ?? []).map((contact) => ({
                  value: contact.id,
                  label: `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Contact',
                  detail: contact.email ? String(contact.email) : undefined,
                }))}
                onChange={(value) => set('contact_id', value)}
                placeholder="Search contacts by name or email…"
              />
            </FormRow>
            <FormRow label="Expected close date">
              <input className="gx-input" type="date" value={String(form.expected_close ?? '')} onChange={(event) => set('expected_close', event.target.value)} />
            </FormRow>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <div>
              <h3 className="text-[12.5px] font-semibold text-ink">Organization</h3>
              <p className="mt-0.5 text-[11px] text-muted">Optionally connect this deal to an existing company.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={linkCompany}
              onClick={() => {
                setLinkCompany((current) => !current)
                set('company_id', '')
              }}
              className={cx('relative h-5 w-9 rounded-full transition-colors', linkCompany ? 'bg-accent' : 'bg-line-strong')}
              aria-label="Associate an existing organization"
            >
              <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform', linkCompany ? 'translate-x-4' : 'translate-x-0.5')} />
            </button>
          </div>
          {linkCompany ? (
            <FormRow label="Existing organization">
              <SearchableSelect
                value={String(form.company_id ?? '')}
                options={(meta?.companies ?? []).map((company) => ({ value: company.id, label: String(company.name) }))}
                onChange={(value) => set('company_id', value)}
                placeholder="Search organizations…"
              />
            </FormRow>
          ) : (
            <div className="rounded-lg border border-dashed border-line bg-surface-2/30 px-3 py-2.5 text-[11.5px] text-muted">
              No organization linked. You can associate one now or add it later.
            </div>
          )}
        </section>

        <details className="group rounded-xl border border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-[12px] font-semibold text-ink">Forecast & ownership</span>
              <span className="mt-0.5 block text-[11px] text-muted">Pipeline, stage, probability, owner, and source</span>
            </span>
            <ChevronDown size={15} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid gap-x-3 gap-y-3 border-t border-line p-3.5 sm:grid-cols-2">
            <FormRow label="Pipeline">
              <select className="gx-select" value={String(form.pipeline_id ?? '')} onChange={(event) => handlePipelineChange(event.target.value)}>
                <option value="">Choose a pipeline…</option>
                {(meta?.pipelines ?? []).map((pipeline) => <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>)}
              </select>
            </FormRow>
            <FormRow label="Stage">
              <select className="gx-select" value={String(form.stage_id ?? '')} onChange={(event) => handleStageChange(event.target.value)}>
                <option value="">Choose a stage…</option>
                {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
              </select>
            </FormRow>
            <FormRow label="Probability">
              <div className="relative">
                <input className="gx-input pr-8" type="number" min="0" max="100" value={String(form.probability ?? '')} onChange={(event) => set('probability', event.target.value)} />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-muted">%</span>
              </div>
            </FormRow>
            <FormRow label="Deal owner">
              <select className="gx-select" value={String(form.owner_id ?? '')} onChange={(event) => set('owner_id', event.target.value)}>
                <option value="">Unassigned</option>
                {(meta?.users ?? []).map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
              </select>
            </FormRow>
            <FormRow label="Deal source" className="sm:col-span-2">
              <input className="gx-input" placeholder="e.g. Referral, website" value={String(form.source ?? '')} onChange={(event) => set('source', event.target.value)} />
            </FormRow>
          </div>
        </details>

        <FormRow label="Description or context">
          <textarea className="gx-input min-h-[76px] resize-y" placeholder="Add useful context for the team…" value={String(form.description ?? '')} onChange={(event) => set('description', event.target.value)} />
        </FormRow>
      </form>
    </Modal>
  )
}

/* ------------------------------------------------------------- deal detail */
export function DealDetailPage({ id }: { id: string }) {
  const { meta, toast } = useApp()
  const stages = useMemo(() => {
    if (meta?.stages && meta.stages.length > 0) return meta.stages
    return [
      { id: 'stage-qual', name: 'Qualification', probability: 10 },
      { id: 'stage-disc', name: 'Discovery', probability: 25 },
      { id: 'stage-prop', name: 'Proposal', probability: 55 },
      { id: 'stage-nego', name: 'Negotiation', probability: 75 },
      { id: 'stage-won', name: 'Closed Won', probability: 100 },
    ]
  }, [meta?.stages])

  return (
    <RecordDetailPage
      id={id}
      backTo="/sales/deals"
      backLabel="Deals"
      config={{
        entity: 'deals',
        title: (record) => String(record.name ?? 'Deal Opportunity'),
        subtitle: (record) =>
          [
            meta?.companies.find((c) => c.id === record.company_id)?.name,
            meta?.contacts.find((c) => c.id === record.contact_id)?.first_name,
          ]
            .filter(Boolean)
            .join(' · '),
        summary: ['value', 'stage_id', 'probability', 'expected_close', 'owner_id', 'status', 'source'],
        avatar: () => (
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Handshake size={20} />
          </span>
        ),
        related: [
          { entity: 'documents', foreignKey: 'deal_id', label: 'Documents' },
          { entity: 'tasks', foreignKey: 'related_id', label: 'Tasks' },
        ],
      }}
      actions={(record, reload) => {
        const currentStageIdx = stages.findIndex((s) => s.id === record.stage_id)
        return (
          <div className="flex flex-wrap items-center gap-2">
            {/* Competitor PDF Page 41 - Interactive Chevron Pipeline Stage Ribbon */}
            <div className="hidden lg:flex items-center overflow-hidden rounded-lg border border-line bg-surface p-0.5">
              {stages.map((st, idx) => {
                const isActive = st.id === record.stage_id
                const isPassed = idx <= currentStageIdx
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={async () => {
                      try {
                        await post(`/api/deals/${record.id}/stage`, { stage_id: st.id })
                        toast(`Stage updated to ${st.name}.`, 'good')
                        reload()
                      } catch (err: any) {
                        toast(err?.message ?? 'Could not advance stage.', 'bad')
                      }
                    }}
                    className={cx(
                      'flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-medium transition-all',
                      isActive
                        ? 'bg-accent text-white font-bold shadow-xs'
                        : isPassed
                        ? 'bg-accent-soft text-accent hover:bg-accent-soft/80'
                        : 'text-muted hover:bg-surface-2 hover:text-ink',
                    )}
                  >
                    <span>{idx + 1}.</span>
                    <span>{st.name}</span>
                  </button>
                )
              })}
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={async () => {
                try {
                  await patch(`/api/resources/deals/${record.id}`, { status: 'won' })
                  toast('Deal successfully marked Won! 🎉', 'good')
                  reload()
                } catch (error: any) {
                  toast(error?.message ?? 'Could not update the deal.', 'bad')
                }
              }}
            >
              <CheckCircle2 size={13} /> Mark Won
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                if (window.confirm('Mark this deal as Lost?')) {
                  try {
                    await patch(`/api/resources/deals/${record.id}`, { status: 'lost' })
                    toast('Deal marked lost.', 'good')
                    reload()
                  } catch (error: any) {
                    toast(error?.message ?? 'Could not update the deal.', 'bad')
                  }
                }
              }}
            >
              Mark Lost
            </Button>
          </div>
        )
      }}
      tabs={[
        {
          key: 'commercial',
          label: 'Commercial & Proposals',
          render: (record) => (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div>
                  <h4 className="font-semibold text-ink">Commercial Proposals & Quotes</h4>
                  <p className="text-[12px] text-muted">Generate formal sales documents linked directly to this deal.</p>
                </div>
                <div className="flex gap-2">
                  <Link to={`/sales/quotes?deal_id=${record.id}`} className="gx-btn gx-btn-sm gx-btn-primary">
                    <FileSignature size={13} /> Generate Quote
                  </Link>
                  <Link to={`/sales/invoices?deal_id=${record.id}`} className="gx-btn gx-btn-sm">
                    <Receipt size={13} /> Issue Invoice
                  </Link>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="text-[11px] font-semibold text-muted uppercase">Opportunity Value</div>
                  <div className="mt-1 text-[18px] font-bold text-ink">{money(record.value, record.currency)}</div>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="text-[11px] font-semibold text-muted uppercase">Win Probability</div>
                  <div className="mt-1 text-[18px] font-bold text-good">{record.probability ?? 50}%</div>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="text-[11px] font-semibold text-muted uppercase">Weighted Forecast</div>
                  <div className="mt-1 text-[18px] font-bold text-accent">
                    {money((Number(record.value || 0) * Number(record.probability || 50)) / 100, record.currency)}
                  </div>
                </div>
              </div>
            </div>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------- tasks */
function isActiveTask(task: Row) {
  return task.status === 'open' || task.status === 'in_progress'
}

function isOverdueTask(task: Row) {
  if (!isActiveTask(task) || !task.due_date) return false
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return String(task.due_date).slice(0, 10) < todayKey
}

/* ------------------------------------------------------------------ tasks */

function DraggableTaskCard({
  task,
  isOverdue,
  priorityTone,
  onToggle,
  onEdit,
  assigneeName,
}: {
  task: Row
  isOverdue: boolean
  priorityTone: string
  onToggle: (task: Row) => void
  onEdit: (task: Row) => void
  assigneeName: string
}) {
  const { ref: setNodeRef, isDragging } = useDraggable({
    id: String(task.id),
    data: { task },
  })

  const isCompleted = task.status === 'completed'
  const taskType = String(task.type || 'task').toLowerCase()

  return (
    <div
      ref={setNodeRef}
      className={cx(
        'group relative rounded-2xl border bg-surface p-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs',
        isDragging && 'opacity-40 scale-95 border-indigo-500 ring-2 ring-indigo-500/30',
        isCompleted
          ? 'border-line/60 bg-surface-2/40 opacity-70'
          : isOverdue
          ? 'border-rose-500/30 bg-rose-50/20 dark:bg-rose-950/10 hover:border-rose-500/60'
          : 'border-line hover:border-indigo-500/40',
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <AnimatedCheckbox
            checked={isCompleted}
            onChange={() => onToggle(task)}
            ariaLabel={isCompleted ? 'Reopen task' : 'Complete task'}
          />
        </div>

        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => onEdit(task)}>
          <div
            className={cx(
              'text-[13px] font-bold text-ink line-clamp-2 leading-snug transition-colors',
              isCompleted && 'line-through text-muted font-normal',
            )}
          >
            {String(task.title)}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            {/* Priority Chip */}
            <span
              className={cx(
                'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold tracking-tight border',
                task.priority === 'urgent' && 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400',
                task.priority === 'high' && 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
                task.priority === 'medium' && 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400',
                (!task.priority || task.priority === 'low' || task.priority === 'normal') &&
                  'border-line bg-surface-2 text-muted',
              )}
            >
              <span
                className={cx(
                  'size-1.5 rounded-full',
                  task.priority === 'urgent'
                    ? 'bg-rose-500 animate-pulse'
                    : task.priority === 'high'
                    ? 'bg-amber-500'
                    : task.priority === 'medium'
                    ? 'bg-blue-500'
                    : 'bg-slate-400',
                )}
              />
              {String(task.priority || 'Normal').toUpperCase()}
            </span>

            {/* Activity Type Pill */}
            <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-medium text-muted border border-line/60">
              {taskType === 'call' && '📞 Call'}
              {taskType === 'meeting' && '📅 Meeting'}
              {taskType === 'email' && '✉️ Email'}
              {taskType !== 'call' && taskType !== 'meeting' && taskType !== 'email' && '⚡ Task'}
            </span>

            {/* Due Date Indicator */}
            <span
              className={cx(
                'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium border',
                isOverdue
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 font-bold'
                  : 'border-line/60 bg-surface-2 text-muted',
              )}
            >
              <Clock size={10} />
              {task.due_date ? formatDate(task.due_date, 'day') : 'No due date'}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-line/50 pt-2 text-[11.5px] text-muted">
            <div className="flex items-center gap-1.5 truncate">
              <Avatar name={assigneeName} size={18} />
              <span className="truncate text-ink/80 text-[11px] font-medium">{assigneeName}</span>
            </div>
            <GripVertical size={13} className="text-muted/40 group-hover:text-ink cursor-grab" />
          </div>
        </div>
      </div>
    </div>
  )
}

function TaskStageColumn({
  groupKey,
  label,
  tasks,
  onToggle,
  onEdit,
  meta,
  onQuickAdd,
}: {
  groupKey: string
  label: string
  tasks: Row[]
  onToggle: (task: Row) => void
  onEdit: (task: Row) => void
  meta: any
  onQuickAdd: () => void
}) {
  const { ref: setNodeRef, isDropTarget } = useDroppable({
    id: groupKey,
    data: { status: groupKey },
  })

  const stageColor =
    groupKey === 'open'
      ? 'bg-indigo-500'
      : groupKey === 'in_progress'
      ? 'bg-amber-500'
      : groupKey === 'completed'
      ? 'bg-emerald-500'
      : 'bg-slate-400'

  return (
    <div
      ref={setNodeRef}
      className={cx(
        'flex flex-col min-w-[280px] sm:min-w-[310px] flex-1 rounded-[24px] border border-line bg-surface-2/40 p-3.5 transition-all shadow-xs',
        isDropTarget && 'bg-indigo-500/10 border-indigo-500/40 ring-2 ring-indigo-500/20',
      )}
    >
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-line/60">
        <div className="flex items-center gap-2">
          <span className={cx('size-2 rounded-full', stageColor)} />
          <span className="font-bold text-[13px] text-ink">{label}</span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold text-muted border border-line">
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onQuickAdd}
          className="size-6 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:text-indigo-600 hover:border-indigo-500 transition-colors cursor-pointer"
          title="Add task in this column"
        >
          <Plus size={13} />
        </button>
      </div>

      <div className="space-y-2.5 flex-1 min-h-[350px] overflow-y-auto gx-scroll pr-1">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 rounded-2xl border border-dashed border-line/80 p-4 text-center">
            <p className="text-[12px] text-muted">No tasks in this column</p>
            <button
              type="button"
              onClick={onQuickAdd}
              className="mt-2 text-[11.5px] font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              + Add task
            </button>
          </div>
        ) : (
          tasks.map((task) => {
            const isOverdue = isOverdueTask(task)
            const priorityTone =
              task.priority === 'urgent'
                ? 'danger'
                : task.priority === 'high'
                ? 'warn'
                : task.priority === 'medium'
                ? 'info'
                : 'default'
            const assigneeName = meta?.users.find((u: any) => u.id === task.assignee_id)?.name ?? 'Unassigned'

            return (
              <DraggableTaskCard
                key={String(task.id)}
                task={task}
                isOverdue={isOverdue}
                priorityTone={priorityTone}
                onToggle={onToggle}
                onEdit={onEdit}
                assigneeName={assigneeName}
              />
            )
          })
        )}
      </div>
    </div>
  )
}

export function TasksPage() {
  const { meta, toast } = useApp()
  const [filter, setFilter] = useState<'mine' | 'all' | 'overdue' | 'done'>('mine')
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'table'>('kanban')
  const [assignee, setAssignee] = useState('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)
  const [activeDragTask, setActiveDragTask] = useState<Row | null>(null)
  const [taskItems, setTaskItems] = useState<Row[]>([])

  const { data, loading, error, reload } = useFetch<{ data: Row[] }>('/api/resources/tasks?limit=100&sort=due_date&dir=asc')

  useEffect(() => {
    if (data?.data) {
      setTaskItems(data.data)
    }
  }, [data])

  // Listen to Copilot mutation events for real-time task sync
  useEffect(() => {
    const handleCopilotMutation = (event: any) => {
      if (event.detail?.entity === 'task') {
        reload()
      }
    }
    window.addEventListener('gofox:copilot-mutation', handleCopilotMutation)
    return () => window.removeEventListener('gofox:copilot-mutation', handleCopilotMutation)
  }, [reload])

  const allTasks = taskItems
  const tasks = allTasks
    .filter((task) => {
      if (filter === 'mine') return task.assignee_id === meta?.currentUser.id && isActiveTask(task)
      if (filter === 'overdue') return isOverdueTask(task)
      if (filter === 'done') return task.status === 'completed'
      return true
    })
    .filter((task) => (assignee ? task.assignee_id === assignee : true))
    .filter((task) => (!search ? true : String(task.title ?? '').toLowerCase().includes(search.toLowerCase())))

  const totalOverdue = allTasks.filter(isOverdueTask).length
  const totalCompleted = allTasks.filter((t) => t.status === 'completed').length
  const totalActive = allTasks.filter(isActiveTask).length
  const myOpen = allTasks.filter((t) => t.assignee_id === meta?.currentUser.id && isActiveTask(t)).length
  const completionRate = allTasks.length > 0 ? Math.round((totalCompleted / allTasks.length) * 100) : 0

  const groups = [
    { key: 'open', label: 'To Do / Open' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ]

  const toggle = async (task: Row) => {
    const next = task.status === 'completed' ? 'open' : 'completed'
    setTaskItems((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)))
    try {
      await patch(`/api/resources/tasks/${task.id}`, { status: next })
      toast(next === 'completed' ? 'Task marked completed.' : 'Task reopened.', 'good')
      reload()
    } catch (err: any) {
      setTaskItems((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)))
      toast(err?.message ?? 'Could not update task.', 'bad')
    }
  }

  const handleDragStart = (event: any) => {
    const taskId = event.operation?.source?.id ? String(event.operation.source.id) : null
    const found = taskItems.find((t) => String(t.id) === taskId)
    if (found) setActiveDragTask(found)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const activeId = event.operation?.source?.id ? String(event.operation.source.id) : null
    const targetId = event.operation?.target?.id ? String(event.operation.target.id) : null
    setActiveDragTask(null)

    if (!activeId || !targetId) return

    let targetStatus = targetId
    if (!groups.some((g) => g.key === targetStatus)) {
      const targetCard = taskItems.find((t) => String(t.id) === targetId)
      if (targetCard) targetStatus = String(targetCard.status)
      else return
    }

    const currentTask = taskItems.find((t) => String(t.id) === activeId)
    if (!currentTask || currentTask.status === targetStatus) return

    const prevStatus = currentTask.status
    setTaskItems((prev) => prev.map((t) => (String(t.id) === activeId ? { ...t, status: targetStatus } : t)))

    try {
      await patch(`/api/resources/tasks/${activeId}`, { status: targetStatus })
      toast(`Task moved to ${targetStatus.replace('_', ' ')}.`, 'good')
      reload()
    } catch (err: any) {
      setTaskItems((prev) => prev.map((t) => (String(t.id) === activeId ? { ...t, status: prevStatus } : t)))
      toast(err?.message ?? 'Failed to update task status.', 'bad')
    }
  }

  return (
    <div className="flex flex-col bg-canvas p-4 sm:p-5 space-y-4">
      {/* Codename Executive Header Card */}
      <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span>Sales Operations</span>
              <span>/</span>
              <span className="font-semibold text-ink">Action Queue</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-ink flex items-center gap-2.5">
              <span>Tasks & Activities</span>
              <span className="rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                {totalActive} Active
              </span>
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              Collaborative execution workspace with drag-and-drop velocity tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Switcher */}
            <div className="flex items-center rounded-xl border border-line bg-surface-2/60 p-1">
              <button
                type="button"
                className={cx(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-all cursor-pointer',
                  viewMode === 'kanban' ? 'bg-surface text-ink shadow-2xs' : 'text-muted hover:text-ink',
                )}
                onClick={() => setViewMode('kanban')}
                title="Kanban Board view"
              >
                <Kanban size={13} />
                <span>Board</span>
              </button>
              <button
                type="button"
                className={cx(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-all cursor-pointer',
                  viewMode === 'list' ? 'bg-surface text-ink shadow-2xs' : 'text-muted hover:text-ink',
                )}
                onClick={() => setViewMode('list')}
                title="List view"
              >
                <List size={13} />
                <span>List</span>
              </button>
              <button
                type="button"
                className={cx(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-all cursor-pointer',
                  viewMode === 'table' ? 'bg-surface text-ink shadow-2xs' : 'text-muted hover:text-ink',
                )}
                onClick={() => setViewMode('table')}
                title="Table view"
              >
                <Table size={13} />
                <span>Table</span>
              </button>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus size={14} /> New Task
            </Button>
          </div>
        </div>

        {/* Codename Top Team Avatars Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          <button
            type="button"
            onClick={() => setAssignee('')}
            className={cx(
              'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition shadow-2xs cursor-pointer shrink-0',
              !assignee
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                : 'border-line bg-surface hover:border-line-strong text-muted hover:text-ink',
            )}
          >
            <span>All Workspace ({allTasks.length})</span>
          </button>
          {meta?.users.map((u: any) => {
            const count = allTasks.filter((t) => t.assignee_id === u.id && isActiveTask(t)).length
            const isSelected = assignee === u.id
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setAssignee(isSelected ? '' : u.id)}
                className={cx(
                  'flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition shadow-2xs cursor-pointer shrink-0',
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                    : 'border-line bg-surface hover:border-line-strong text-ink',
                )}
              >
                <div className="relative">
                  <Avatar name={u.name} size={18} />
                  <span className="absolute -bottom-0.5 -right-0.5 size-1.5 rounded-full bg-emerald-500 ring-1 ring-white" />
                </div>
                <span>{u.name}</span>
                <span className="rounded-full bg-surface-2 px-1.5 py-0.2 text-[10px] font-bold text-muted">
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* 4 Codename Executive Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-line/60 pt-4">
          {/* Card 1: Total Active Work Queue */}
          <div className="rounded-[22px] border border-line bg-surface-2/30 p-4 shadow-2xs hover:border-indigo-500/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Active Work Queue</span>
              <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400">
                ⚡ Active
              </span>
            </div>
            <div className="mt-2 text-3xl font-black text-ink">{totalActive}</div>
            <div className="mt-1 text-[11.5px] text-muted">Open across workspace</div>
          </div>

          {/* Card 2: My Action Items (Executive Dark Contrast Card) */}
          <div className="rounded-[22px] border border-slate-800 bg-slate-950 p-4 text-white shadow-md hover:border-slate-700 transition">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">My Action Items</span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-emerald-400">
                Assigned
              </span>
            </div>
            <div className="mt-2 text-3xl font-black text-white">{myOpen}</div>
            <div className="mt-1 text-[11.5px] text-slate-400">Directly assigned to you</div>
          </div>

          {/* Card 3: Urgency & Overdue */}
          <div className="rounded-[22px] border border-line bg-surface-2/30 p-4 shadow-2xs hover:border-rose-500/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Overdue Alerts</span>
              <span
                className={cx(
                  'rounded-md px-2 py-0.5 text-[10.5px] font-bold',
                  totalOverdue > 0 ? 'bg-rose-500/15 text-rose-600' : 'bg-emerald-500/15 text-emerald-600',
                )}
              >
                {totalOverdue > 0 ? '🔴 Immediate' : '✅ On Schedule'}
              </span>
            </div>
            <div className={cx('mt-2 text-3xl font-black', totalOverdue > 0 ? 'text-rose-600' : 'text-emerald-600')}>
              {totalOverdue}
            </div>
            <div className="mt-1 text-[11.5px] text-muted">Past scheduled deadlines</div>
          </div>

          {/* Card 4: Team Velocity Progress */}
          <div className="rounded-[22px] border border-line bg-surface-2/30 p-4 shadow-2xs hover:border-emerald-500/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Completion Velocity</span>
              <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-bold text-emerald-600">
                {totalCompleted}/{allTasks.length} Done
              </span>
            </div>
            <div className="mt-2 text-3xl font-black text-ink">{completionRate}%</div>
            {/* Multi-segment velocity bar */}
            <div className="mt-2 h-1.5 w-full rounded-full bg-line overflow-hidden flex">
              <div
                style={{ width: `${completionRate}%` }}
                className="bg-emerald-500 h-full transition-all duration-500"
                title={`${completionRate}% Completed`}
              />
              <div
                style={{
                  width: `${allTasks.length > 0 ? Math.round((allTasks.filter((t) => t.status === 'in_progress').length / allTasks.length) * 100) : 0}%`,
                }}
                className="bg-amber-500 h-full transition-all duration-500"
                title="In Progress"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1 text-[12px]">
          {[
            { key: 'mine', label: 'My Open Tasks' },
            { key: 'all', label: 'All Tasks' },
            { key: 'overdue', label: 'Overdue' },
            { key: 'done', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as typeof filter)}
              className={cx(
                'rounded-lg px-3 py-1.5 font-semibold transition-all cursor-pointer',
                filter === tab.key
                  ? 'bg-indigo-600 text-white shadow-2xs font-bold'
                  : 'text-muted hover:text-ink hover:bg-surface-2',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            className="gx-input h-8 w-56 text-[12px]"
            placeholder="Search tasks by title…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="gx-select h-8 w-36 text-[12px]"
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            aria-label="Filter by assignee"
          >
            <option value="">Everyone</option>
            {meta?.users.map((user: any) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content Area */}
      <div className="overflow-x-auto gx-scroll rounded-[24px] border border-line bg-surface shadow-xs p-4">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : tasks.length === 0 ? (
          <div className="rounded-[24px] border border-line bg-surface p-12 text-center shadow-xs">
            <EmptyState
              icon={<Check size={18} />}
              title="No tasks in this view"
              description="Tasks assigned to you or created for deals and contacts will appear here."
              action={
                <Button size="sm" variant="primary" onClick={() => setFormOpen(true)}>
                  <Plus size={13} /> Create a Task
                </Button>
              }
            />
          </div>
        ) : viewMode === 'kanban' ? (
          /* DnD-Kit Kanban Board */
          <DragDropProvider onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {groups.map((group) => {
                const columnTasks = tasks.filter((t) => t.status === group.key)
                return (
                  <TaskStageColumn
                    key={group.key}
                    groupKey={group.key}
                    label={group.label}
                    tasks={columnTasks}
                    onToggle={toggle}
                    onEdit={(t) => {
                      setEditing(t)
                      setFormOpen(true)
                    }}
                    meta={meta}
                    onQuickAdd={() => {
                      setEditing(null)
                      setFormOpen(true)
                    }}
                  />
                )
              })}
            </div>

            <DragOverlay>
              {activeDragTask ? (
                <div className="w-72 rounded-2xl border-2 border-indigo-600 bg-surface p-3.5 shadow-2xl scale-105 pointer-events-none">
                  <div className="text-[13px] font-bold text-ink line-clamp-2">
                    {String(activeDragTask.title)}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                    <Badge tone="accent">{String(activeDragTask.priority ?? 'normal')}</Badge>
                    <span className="capitalize">{String(activeDragTask.type ?? 'general')}</span>
                  </div>
                </div>
              ) : null}
            </DragOverlay>
          </DragDropProvider>
        ) : viewMode === 'list' ? (
          /* Grouped List View */
          <div className="space-y-4">
            {groups.map((group) => {
              const rows = tasks.filter((task) => task.status === group.key)
              if (!rows.length) return null
              return (
                <div key={group.key} className="rounded-[24px] border border-line bg-surface p-5 shadow-xs">
                  <h3 className="mb-3 text-[12px] font-bold uppercase tracking-wider text-muted flex items-center gap-2">
                    <span>{group.label}</span>
                    <Badge tone="default">{rows.length}</Badge>
                  </h3>
                  <div className="divide-y divide-line/60">
                    {rows.map((task) => {
                      const overdue = isOverdueTask(task)
                      const isCompleted = task.status === 'completed'
                      const priorityTone =
                        task.priority === 'urgent'
                          ? 'danger'
                          : task.priority === 'high'
                          ? 'warn'
                          : task.priority === 'medium'
                          ? 'info'
                          : 'default'
                      return (
                        <div
                          key={task.id}
                          className="flex items-start gap-3.5 py-3 hover:bg-surface-2/40 px-2 rounded-xl transition-colors"
                        >
                          <div className="mt-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <AnimatedCheckbox
                              checked={isCompleted}
                              onChange={() => void toggle(task)}
                              ariaLabel={isCompleted ? 'Reopen task' : 'Complete task'}
                            />
                          </div>
                          <div
                            className="min-w-0 flex-1 cursor-pointer"
                            onClick={() => {
                              setEditing(task)
                              setFormOpen(true)
                            }}
                          >
                            <div
                              className={cx(
                                'text-[13.5px] font-bold text-ink',
                                isCompleted && 'text-muted line-through font-normal',
                              )}
                            >
                              {task.title}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px]">
                              <Badge tone={priorityTone as any}>{task.priority ?? 'normal'}</Badge>
                              <span className="capitalize text-muted font-medium">{task.type ?? 'general'}</span>
                              <span
                                className={cx(
                                  'flex items-center gap-1',
                                  overdue ? 'font-semibold text-danger' : 'text-muted',
                                )}
                              >
                                <Clock size={11} />
                                {task.due_date ? formatDate(task.due_date, 'day') : 'No due date'}
                              </span>
                              <span className="text-muted">
                                · Assignee:{' '}
                                {meta?.users.find((u: any) => u.id === task.assignee_id)?.name ?? 'Unassigned'}
                              </span>
                            </div>
                          </div>
                          <Dropdown
                            trigger={({ toggle: openMenu }) => (
                              <IconButton label="Task actions" onClick={openMenu}>
                                <MoreHorizontal size={15} />
                              </IconButton>
                            )}
                          >
                            {(close) => (
                              <>
                                <MenuItem
                                  onClick={() => {
                                    close()
                                    setEditing(task)
                                    setFormOpen(true)
                                  }}
                                >
                                  Edit Task
                                </MenuItem>
                                {task.related_type === 'deal' && task.related_id ? (
                                  <MenuItem
                                    onClick={() => {
                                      close()
                                      window.location.assign(`/sales/deals/${task.related_id}`)
                                    }}
                                  >
                                    Open Related Deal
                                  </MenuItem>
                                ) : null}
                              </>
                            )}
                          </Dropdown>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Table View */
          <div className="rounded-[24px] border border-line bg-surface overflow-hidden shadow-xs">
            <table className="gx-table">
              <thead>
                <tr>
                  <th className="w-10">Status</th>
                  <th>Task Title</th>
                  <th>Priority</th>
                  <th>Type</th>
                  <th>Due Date</th>
                  <th>Assignee</th>
                  <th className="w-20 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const overdue = isOverdueTask(task)
                  const isCompleted = task.status === 'completed'
                  const priorityTone =
                    task.priority === 'urgent'
                      ? 'danger'
                      : task.priority === 'high'
                      ? 'warn'
                      : task.priority === 'medium'
                      ? 'info'
                      : 'default'
                  return (
                    <tr
                      key={task.id}
                      className="cursor-pointer"
                      onClick={() => {
                        setEditing(task)
                        setFormOpen(true)
                      }}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <AnimatedCheckbox
                          checked={isCompleted}
                          onChange={() => void toggle(task)}
                          ariaLabel={isCompleted ? 'Reopen task' : 'Complete task'}
                        />
                      </td>
                      <td className="font-bold text-ink">
                        <span className={isCompleted ? 'line-through text-muted font-normal' : ''}>
                          {task.title}
                        </span>
                      </td>
                      <td>
                        <Badge tone={priorityTone as any}>{task.priority ?? 'normal'}</Badge>
                      </td>
                      <td className="capitalize text-muted">{task.type ?? 'general'}</td>
                      <td className={overdue ? 'text-danger font-semibold' : 'text-muted'}>
                        {task.due_date ? formatDate(task.due_date, 'day') : '—'}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Avatar
                            name={meta?.users.find((u: any) => u.id === task.assignee_id)?.name ?? 'U'}
                            size={18}
                          />
                          <span className="text-[12px]">
                            {meta?.users.find((u: any) => u.id === task.assignee_id)?.name ?? 'Unassigned'}
                          </span>
                        </div>
                      </td>
                      <td className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(task)
                            setFormOpen(true)
                          }}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecordFormDrawer
        entity="tasks"
        open={formOpen}
        record={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false)
          reload()
        }}
      />
    </div>
  )
}

/* ---------------------------------------------------------------- calendar */
export function CalendarPage() {
  const { meta } = useApp()
  const [cursor, setCursor] = useState(() => new Date())
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)
  const [preset, setPreset] = useState<Row | undefined>()
  const { data, loading, reload } = useFetch<{ data: Row[] }>('/api/resources/events?limit=200&sort=start_at&dir=asc')

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDay = new Date(year, month, 1)
  const startOffset = firstDay.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = Math.ceil((startOffset + daysInMonth) / 7) * 7
  const events = data?.data ?? []

  const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const today = isoDay(new Date())

  const openCreate = (day: Date) => {
    const start = new Date(day)
    start.setHours(10, 0, 0, 0)
    const end = new Date(start.getTime() + 30 * 60_000)
    setPreset({ start_at: start.toISOString(), end_at: end.toISOString(), timezone: meta?.currentUser.timezone ?? 'UTC', status: 'scheduled', title: '' })
    setEditing(null)
    setFormOpen(true)
  }

  const upcomingEvents = events.filter((e) => new Date(e.start_at) >= new Date()).slice(0, 6)

  return (
    <div className="flex flex-col bg-canvas p-4 sm:p-5 space-y-4">
      <div className="rounded-[24px] border border-line bg-surface shadow-xs p-1">
      <PageHeader title="Calendar & Events" subtitle={`Meetings, calls and follow-ups · ${meta?.currentUser.timezone ?? 'UTC'}`}>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5 text-[12px]">
          {(['month', 'week', 'day'] as const).map((vm) => (
            <button
              key={vm}
              onClick={() => setViewMode(vm)}
              className={cx('rounded-md px-2.5 py-1 capitalize font-medium transition-colors', viewMode === vm ? 'bg-accent-soft text-accent font-semibold' : 'text-muted hover:text-ink')}
            >
              {vm}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={() => setCursor(new Date())}>
          Today
        </Button>
        <div className="flex items-center gap-1">
          <IconButton label="Previous month" onClick={() => setCursor(new Date(year, month - 1, 1))}>
            <ChevronLeft size={16} />
          </IconButton>
          <span className="min-w-[140px] text-center text-[13px] font-semibold text-ink">
            {cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <IconButton label="Next month" onClick={() => setCursor(new Date(year, month + 1, 1))}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            setPreset(undefined)
            setEditing(null)
            setFormOpen(true)
          }}
        >
          <Plus size={14} /> New Event
        </Button>
      </PageHeader>
      </div>

      {loading ? (
        <Spinner label="Loading calendar" />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[1fr_300px] overflow-hidden rounded-[24px] border border-line bg-surface shadow-xs">
          {/* Main Calendar Grid */}
          <div className="flex min-h-0 flex-col overflow-hidden border-r border-line">
            <div className="grid grid-cols-7 border-b border-line bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="px-3 py-2">
                  {day}
                </div>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-auto gx-scroll">
              <div className="grid grid-cols-7 auto-rows-[minmax(105px,1fr)]">
                {Array.from({ length: cells }).map((_, index) => {
                  const dayNumber = index - startOffset + 1
                  const inMonth = dayNumber >= 1 && dayNumber <= daysInMonth
                  const date = new Date(year, month, dayNumber)
                  const key = isoDay(date)
                  const dayEvents = events.filter((event) => isoDay(new Date(event.start_at)) === key)
                  return (
                    <div
                      key={index}
                      className={cx('min-h-[105px] border-b border-r border-line p-2 transition-colors', !inMonth && 'bg-surface-2/30', key === today && 'bg-accent-soft/30')}
                      onDoubleClick={() => inMonth && openCreate(date)}
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className={cx('text-[12px] font-semibold', key === today ? 'text-accent' : 'text-muted')}>
                          {inMonth ? dayNumber : ''}
                        </span>
                        {inMonth ? (
                          <button
                            className="size-5 rounded flex items-center justify-center text-[12px] text-faint hover:bg-surface-2 hover:text-accent"
                            onClick={() => openCreate(date)}
                            aria-label="Add event"
                          >
                            +
                          </button>
                        ) : null}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((event) => (
                          <button
                            key={event.id}
                            className="w-full truncate rounded-md bg-accent-soft/80 px-2 py-1 text-left text-[11px] font-medium text-accent hover:bg-accent hover:text-white transition-colors border border-accent/20"
                            onClick={() => {
                              setEditing(event)
                              setPreset(undefined)
                              setFormOpen(true)
                            }}
                            title={`${event.title} · ${formatDateTime(event.start_at)}`}
                          >
                            {new Date(event.start_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} {event.title}
                          </button>
                        ))}
                        {dayEvents.length > 3 ? (
                          <div className="text-[10px] font-semibold text-muted pl-1">+{dayEvents.length - 3} more</div>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Competitor PDF Page 46 - Upcoming Agenda Sidebar */}
          <div className="hidden xl:flex min-h-0 flex-col bg-surface p-4 overflow-y-auto">
            <h3 className="font-bold text-[14px] text-ink mb-3 flex items-center gap-2">
              <CalendarIcon size={16} className="text-accent" /> Upcoming Agenda
            </h3>
            <div className="space-y-3">
              {upcomingEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="cursor-pointer rounded-xl border border-line bg-surface-2/40 p-3 hover:border-accent/40 transition-all"
                  onClick={() => {
                    setEditing(evt)
                    setPreset(undefined)
                    setFormOpen(true)
                  }}
                >
                  <div className="font-semibold text-[13px] text-ink">{evt.title}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted">
                    <Clock size={12} className="text-accent" />
                    {formatDateTime(evt.start_at)}
                  </div>
                  {evt.location ? <div className="mt-1 text-[11px] text-faint truncate">{evt.location}</div> : null}
                </div>
              ))}
              {upcomingEvents.length === 0 ? (
                <p className="text-[12px] text-muted py-6 text-center">No upcoming meetings or calls scheduled.</p>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <RecordFormDrawer
        entity="events"
        open={formOpen}
        record={editing}
        preset={preset}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false)
          reload()
        }}
      />
    </div>
  )
}

/* ---------------------------------------------------------------- products */
export function ProductsPage() {
  return <ResourcePage entity="products" title="Products & Services Catalog" subtitle="Master product catalog, SKU prices and inventory" />
}

/* --------------------------------------------------------------- documents */
export function DocumentsPage({ docType }: { docType: 'quote' | 'invoice' | 'proposal' }) {
  const { meta, toast } = useApp()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)
  const [previewDoc, setPreviewDoc] = useState<Row | null>(null)
  const [filter, setFilter] = useState<string>('all')
  const { data, loading, error, reload } = useFetch<{ data: Row[]; total: number }>(`/api/resources/documents?doc_type=${docType}&limit=100&sort=created_at&dir=desc`)
  const currency = meta?.currentUser.currency ?? 'USD'
  const label = docType === 'invoice' ? 'Invoices' : docType === 'quote' ? 'Quotes' : 'Proposals'
  const rows = data?.data ?? []

  const filtered = rows.filter((r) => {
    if (filter === 'all') return true
    return r.status === filter
  })

  const totalValue = rows.reduce((sum, r) => sum + Number(r.total || 0), 0)
  const paidValue = rows.filter((r) => r.status === 'paid').reduce((sum, r) => sum + Number(r.total || 0), 0)
  const unpaidValue = rows.filter((r) => ['sent', 'draft', 'pending'].includes(String(r.status))).reduce((sum, r) => sum + Number(r.total || 0), 0)

  const changeStatus = async (record: Row, status: string) => {
    try {
      await patch(`/api/resources/documents/${record.id}`, { status })
      toast(`Marked as ${status}.`, 'good')
      reload()
    } catch (error: any) {
      toast(error?.message ?? 'Could not update the document.', 'bad')
    }
  }

  const convert = async (record: Row) => {
    try {
      const lines = JSON.parse(record.lines ?? '[]')
      const result = await post<{ record: Row }>('/api/resources/documents', {
        doc_type: 'invoice',
        title: `Invoice from ${record.number}`,
        contact_id: record.contact_id,
        company_id: record.company_id,
        deal_id: record.deal_id,
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
        currency: record.currency,
        discount: record.discount,
        tax_rate: record.tax_rate,
        lines,
        status: 'draft',
        notes: record.notes,
        terms: record.terms,
      })
      toast(`Invoice ${result.record.number} created.`, 'good')
      reload()
    } catch (error: any) {
      toast(error?.message ?? 'Could not convert the document.', 'bad')
    }
  }

  return (
    <div className="flex flex-col bg-canvas p-4 sm:p-5 space-y-4">
      <PageHeader title={label} subtitle={`${data?.total ?? 0} ${label.toLowerCase()} · automated line item calculation & PDF export`}>
        <Button size="sm" variant="primary" onClick={() => { setEditing(null); setOpen(true) }}>
          <Plus size={14} /> New {docType}
        </Button>
      </PageHeader>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 gap-3 border-b border-line bg-surface p-4 sm:grid-cols-4">
        <div className="rounded-lg border border-line bg-surface-2/40 p-3">
          <div className="text-[11px] font-semibold uppercase text-muted">Total {label} Value</div>
          <div className="mt-1 text-[20px] font-bold text-ink">{money(totalValue, currency, true)}</div>
        </div>
        <div className="rounded-lg border border-line bg-surface-2/40 p-3">
          <div className="text-[11px] font-semibold uppercase text-muted">Paid & Realized</div>
          <div className="mt-1 text-[20px] font-bold text-good">{money(paidValue, currency, true)}</div>
        </div>
        <div className="rounded-lg border border-line bg-surface-2/40 p-3">
          <div className="text-[11px] font-semibold uppercase text-muted">Outstanding / Pending</div>
          <div className="mt-1 text-[20px] font-bold text-accent">{money(unpaidValue, currency, true)}</div>
        </div>
        <div className="rounded-lg border border-line bg-surface-2/40 p-3">
          <div className="text-[11px] font-semibold uppercase text-muted">Document Count</div>
          <div className="mt-1 text-[20px] font-bold text-ink">{rows.length}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 border-b border-line bg-surface px-4 py-2 text-[12px]">
        {(['all', 'draft', 'sent', 'paid', 'accepted'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={cx(
              'rounded-lg px-3 py-1 font-medium capitalize transition-colors',
              filter === tab ? 'bg-accent-soft text-accent font-semibold' : 'text-muted hover:text-ink',
            )}
          >
            {tab === 'all' ? 'All' : tab}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto gx-scroll rounded-[24px] border border-line bg-surface shadow-xs">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileSignature size={18} />}
            title={`No ${label.toLowerCase()} yet`}
            description="Create one from scratch or from a deal, then reuse the same line items when you convert a quote into an invoice."
            action={
              <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
                New {docType}
              </Button>
            }
          />
        ) : (
          <table className="gx-table">
            <thead>
              <tr>
                <th>Document #</th>
                <th>Client / Account</th>
                <th>Issued Date</th>
                <th>Due Date</th>
                <th>Total Value</th>
                <th>Status</th>
                <th className="w-28 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td className="font-mono text-[12px] font-bold text-ink">
                    <button className="hover:text-accent underline" onClick={() => setPreviewDoc(row)}>
                      {row.number}
                    </button>
                  </td>
                  <td>
                    <div className="font-semibold text-[13px] text-ink">
                      {meta?.contacts.find((c) => c.id === row.contact_id)?.first_name ?? '—'}{' '}
                      {meta?.contacts.find((c) => c.id === row.contact_id)?.last_name ?? ''}
                    </div>
                    <div className="text-[11px] text-muted">{meta?.companies.find((c) => c.id === row.company_id)?.name ?? ''}</div>
                  </td>
                  <td>{formatDate(row.issue_date, 'day')}</td>
                  <td>{formatDate(row.due_date, 'day')}</td>
                  <td className="font-bold text-ink">{money(row.total, row.currency ?? currency)}</td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge value={row.status} />
                      {Number(row.locked) === 1 ? <span title="Locked after acceptance">🔒</span> : null}
                    </div>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <IconButton label="Preview Document" onClick={() => setPreviewDoc(row)}>
                        <FileText size={14} />
                      </IconButton>
                      <Dropdown
                        trigger={({ toggle: openMenu }) => (
                          <IconButton label="Document actions" onClick={openMenu}>
                            <MoreHorizontal size={15} />
                          </IconButton>
                        )}
                      >
                        {(close) => (
                          <>
                            <MenuItem onClick={() => { close(); setPreviewDoc(row) }}>Preview / Print</MenuItem>
                            {row.status === 'draft' ? (
                              <MenuItem onClick={() => { close(); void changeStatus(row, 'sent') }}>Mark as Sent</MenuItem>
                            ) : null}
                            {row.status !== 'paid' && docType === 'invoice' ? (
                              <MenuItem onClick={() => { close(); void changeStatus(row, 'paid') }}>Mark as Paid</MenuItem>
                            ) : null}
                            {row.status !== 'accepted' && docType === 'quote' ? (
                              <MenuItem onClick={() => { close(); void changeStatus(row, 'accepted') }}>Mark Accepted</MenuItem>
                            ) : null}
                            {docType === 'quote' ? (
                              <MenuItem onClick={() => { close(); void convert(row) }}>Convert to Invoice</MenuItem>
                            ) : null}
                          </>
                        )}
                      </Dropdown>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Competitor PDF Pages 43-45 - Professional Document Preview & Print Modal */}
      <Modal open={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} title={`${label}: ${previewDoc?.number ?? ''}`}>
        {previewDoc ? (
          <div className="space-y-6 text-[13px]" id="printable-invoice">
            {/* Invoice Header */}
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <div className="text-[20px] font-bold text-ink uppercase tracking-wide">{label.slice(0, -1)}</div>
                <div className="font-mono text-muted">{previewDoc.number}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-[15px] text-accent">GoFox Cloud Platform</div>
                <div className="text-[11.5px] text-muted">enterprise@gofox.io</div>
              </div>
            </div>

            {/* Bill To & Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] font-semibold text-muted uppercase">Billed To:</span>
                <div className="font-semibold text-ink mt-0.5">
                  {meta?.contacts.find((c) => c.id === previewDoc.contact_id)?.first_name}{' '}
                  {meta?.contacts.find((c) => c.id === previewDoc.contact_id)?.last_name}
                </div>
                <div className="text-muted">{meta?.companies.find((c) => c.id === previewDoc.company_id)?.name}</div>
              </div>
              <div className="text-right space-y-1">
                <div><span className="text-muted">Issue Date:</span> <span className="font-medium text-ink">{formatDate(previewDoc.issue_date, 'day')}</span></div>
                <div><span className="text-muted">Due Date:</span> <span className="font-medium text-ink">{formatDate(previewDoc.due_date, 'day')}</span></div>
                <div><span className="text-muted">Status:</span> <StatusBadge value={previewDoc.status} /></div>
              </div>
            </div>

            {/* Line Items Table */}
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-muted font-semibold">
                  <th className="py-2 px-3">Item Description</th>
                  <th className="py-2 px-3 text-right">Qty</th>
                  <th className="py-2 px-3 text-right">Unit Price</th>
                  <th className="py-2 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(JSON.parse(previewDoc.lines ?? '[]') as any[]).map((line: any, idx: number) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 font-medium text-ink">{line.description || line.name || 'Product / Service Item'}</td>
                    <td className="py-2.5 px-3 text-right">{line.quantity ?? 1}</td>
                    <td className="py-2.5 px-3 text-right">{money(line.unit_price, previewDoc.currency ?? currency)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">{money(Number(line.quantity || 1) * Number(line.unit_price || 0), previewDoc.currency ?? currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end border-t border-line pt-3">
              <div className="w-60 space-y-1.5 text-[12.5px]">
                <div className="flex justify-between text-muted">
                  <span>Subtotal:</span>
                  <span>{money(previewDoc.subtotal ?? previewDoc.total, previewDoc.currency ?? currency)}</span>
                </div>
                {previewDoc.tax_rate ? (
                  <div className="flex justify-between text-muted">
                    <span>Tax ({previewDoc.tax_rate}%):</span>
                    <span>{money(previewDoc.tax ?? 0, previewDoc.currency ?? currency)}</span>
                  </div>
                ) : null}
                {previewDoc.discount ? (
                  <div className="flex justify-between text-muted">
                    <span>Discount:</span>
                    <span>-{money(previewDoc.discount, previewDoc.currency ?? currency)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[15px] font-bold text-ink border-t border-line pt-1.5">
                  <span>Total Due:</span>
                  <span className="text-accent">{money(previewDoc.total, previewDoc.currency ?? currency)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button size="sm" variant="ghost" onClick={() => setPreviewDoc(null)}>
                Close
              </Button>
              <Button size="sm" variant="primary" onClick={() => window.print()}>
                <Printer size={13} /> Print / Save PDF
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <DocumentEditor
        open={open}
        record={editing}
        docType={docType}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false)
          reload()
        }}
      />
    </div>
  )
}

function DocumentEditor({
  open,
  record,
  docType,
  onClose,
  onSaved,
}: {
  open: boolean
  record: Row | null
  docType: 'quote' | 'invoice' | 'proposal'
  onClose: () => void
  onSaved: () => void
}) {
  const { meta, toast } = useApp()
  const [form, setForm] = useState<Row>({})
  const [lines, setLines] = useState<Row[]>([])
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      record ?? {
        doc_type: docType,
        contact_id: '',
        company_id: '',
        deal_id: '',
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
        currency: meta?.currentUser.currency ?? 'USD',
        discount: 0,
        tax_rate: 0,
        status: 'draft',
        notes: '',
        title: '',
      },
    )
    setLines(record ? JSON.parse(record.lines ?? '[]') : [])
    setDirty(false)
  }, [open, record, docType, meta])

  const subtotal = lines.reduce((sum, line) => sum + Number(line.quantity ?? 0) * Number(line.unit_price ?? 0), 0)
  const taxed = subtotal - (subtotal * Number(form.discount ?? 0)) / 100
  const total = taxed + (taxed * Number(form.tax_rate ?? 0)) / 100
  const locked = Number(record?.locked) === 1

  const set = (key: string, value: unknown) => {
    setForm((current) => ({ ...current, [key]: value }))
    setDirty(true)
  }

  const save = async () => {
    setSaving(true)
    try {
      const payload: Row = { ...form, lines }
      delete payload.id
      delete payload.org_id
      delete payload.created_at
      delete payload.updated_at
      if (record) await patch(`/api/resources/documents/${record.id}`, payload)
      else await post('/api/resources/documents', payload)
      toast(`${titleCase(docType)} saved.`, 'good')
      setDirty(false)
      onSaved()
    } catch (error: any) {
      toast(error?.message ?? 'Could not save the document.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={record ? `${record.number}` : `New ${docType}`}
      subtitle="Totals are recomputed on the server from the line items"
      wide
      dirty={dirty}
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={() => void save()} loading={saving} disabled={locked}>
            Save {docType}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {locked ? (
          <div className="rounded-lg border border-transparent bg-warn-soft px-3 py-2 text-[12px] text-warn">
            This document is locked because it has been accepted or paid. Duplicate it to make changes.
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <FormRow label="Title" className="sm:col-span-2">
            <input className="gx-input" value={String(form.title ?? '')} onChange={(event) => set('title', event.target.value)} />
          </FormRow>
          <FormRow label="Customer">
            <select className="gx-select" value={String(form.contact_id ?? '')} onChange={(event) => set('contact_id', event.target.value)}>
              <option value="">Select contact…</option>
              {(meta?.contacts ?? []).map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.first_name} {contact.last_name}
                </option>
              ))}
            </select>
          </FormRow>
          <FormRow label="Company">
            <select className="gx-select" value={String(form.company_id ?? '')} onChange={(event) => set('company_id', event.target.value)}>
              <option value="">Select company…</option>
              {(meta?.companies ?? []).map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </FormRow>
          <FormRow label="Deal">
            <select className="gx-select" value={String(form.deal_id ?? '')} onChange={(event) => set('deal_id', event.target.value)}>
              <option value="">None</option>
              {(meta?.deals ?? []).map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.name}
                </option>
              ))}
            </select>
          </FormRow>
          <FormRow label="Currency">
            <select className="gx-select" value={String(form.currency ?? 'USD')} onChange={(event) => set('currency', event.target.value)}>
              {['USD', 'EUR', 'GBP', 'INR', 'AED'].map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </FormRow>
          <FormRow label="Issue date">
            <input className="gx-input" type="date" value={String(form.issue_date ?? '')} onChange={(event) => set('issue_date', event.target.value)} />
          </FormRow>
          <FormRow label="Due date">
            <input className="gx-input" type="date" value={String(form.due_date ?? '')} onChange={(event) => set('due_date', event.target.value)} />
          </FormRow>
          <FormRow label="Discount %">
            <input className="gx-input" type="number" value={String(form.discount ?? 0)} onChange={(event) => set('discount', Number(event.target.value))} />
          </FormRow>
          <FormRow label="Tax %">
            <input className="gx-input" type="number" value={String(form.tax_rate ?? 0)} onChange={(event) => set('tax_rate', Number(event.target.value))} />
          </FormRow>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12px] font-semibold">Line items</span>
            <Button
              size="sm"
              onClick={() =>
                setLines((current) => [...current, { description: '', quantity: 1, unit_price: 0, product_id: '' }])
              }
              disabled={locked}
            >
              <Plus size={13} /> Add line
            </Button>
          </div>
          <div className="space-y-2">
            {lines.map((line, index) => (
              <div key={index} className="grid grid-cols-12 gap-1.5">
                <select
                  className="gx-select col-span-5"
                  value={String(line.product_id ?? '')}
                  onChange={(event) => {
                    const product = meta?.products.find((p) => p.id === event.target.value)
                    setLines((current) =>
                      current.map((item, i) =>
                        i === index
                          ? { ...item, product_id: event.target.value, description: product?.name ?? item.description, unit_price: product?.unit_price ?? item.unit_price }
                          : item,
                      ),
                    )
                    setDirty(true)
                  }}
                >
                  <option value="">Custom line…</option>
                  {(meta?.products ?? []).map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
                <input
                  className="gx-input col-span-3"
                  placeholder="Description"
                  value={String(line.description ?? '')}
                  onChange={(event) => {
                    setLines((current) => current.map((item, i) => (i === index ? { ...item, description: event.target.value } : item)))
                    setDirty(true)
                  }}
                />
                <input
                  className="gx-input col-span-1"
                  type="number"
                  min={1}
                  value={Number(line.quantity ?? 1)}
                  onChange={(event) => {
                    setLines((current) => current.map((item, i) => (i === index ? { ...item, quantity: Number(event.target.value) } : item)))
                    setDirty(true)
                  }}
                  aria-label="Quantity"
                />
                <input
                  className="gx-input col-span-2"
                  type="number"
                  step="0.01"
                  value={Number(line.unit_price ?? 0)}
                  onChange={(event) => {
                    setLines((current) => current.map((item, i) => (i === index ? { ...item, unit_price: Number(event.target.value) } : item)))
                    setDirty(true)
                  }}
                  aria-label="Unit price"
                />
                <button
                  className="col-span-1 text-[15px] text-muted hover:text-danger"
                  onClick={() => {
                    setLines((current) => current.filter((_, i) => i !== index))
                    setDirty(true)
                  }}
                  aria-label="Remove line"
                  disabled={locked}
                >
                  ×
                </button>
              </div>
            ))}
            {lines.length === 0 ? <p className="text-[12px] text-muted">Add at least one line item.</p> : null}
          </div>
          <div className="mt-3 space-y-1 rounded-lg border border-line bg-surface-2 p-3 text-[12.5px]">
            <div className="flex justify-between text-muted"><span>Subtotal</span><span>{money(subtotal, form.currency)}</span></div>
            <div className="flex justify-between text-muted"><span>Discount</span><span>−{money(subtotal - taxed, form.currency)}</span></div>
            <div className="flex justify-between text-muted"><span>Tax</span><span>{money(total - taxed, form.currency)}</span></div>
            <div className="flex justify-between border-t border-line pt-1 font-semibold"><span>Total</span><span>{money(total, form.currency)}</span></div>
          </div>
        </div>

        <FormRow label="Notes">
          <textarea className="gx-textarea" value={String(form.notes ?? '')} onChange={(event) => set('notes', event.target.value)} />
        </FormRow>
      </div>
    </Drawer>
  )
}

/* ------------------------------------------------------------------- calls */
export function CallsPanel() {
  const { data, loading } = useFetch<{ data: Row[] }>('/api/resources/calls?limit=20')
  if (loading) return <Spinner />
  return (
    <Card>
      <CardHeader title="Recent calls" subtitle="Manual logs and provider callbacks" />
      <table className="gx-table">
        <thead>
          <tr>
            <th>Number</th>
            <th>Direction</th>
            <th>When</th>
            <th>Duration</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          {(data?.data ?? []).map((call) => (
            <tr key={call.id}>
              <td className="font-mono text-[11.5px]">{call.number}</td>
              <td className="capitalize">{call.direction}</td>
              <td>{formatDate(call.started_at, 'day')}</td>
              <td>{Math.round(Number(call.duration) / 60)}m</td>
              <td>{call.outcome ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

export function UnusedCalendarHeader() {
  return (
    <Fragment>
      <CalendarIcon size={14} />
      <span>{number(0)}</span>
    </Fragment>
  )
}

export function DealStageLegend() {
  const { meta } = useApp()
  const stages = useMemo(() => meta?.stages ?? [], [meta])
  return (
    <div className="flex gap-2">
      {stages.map((stage) => (
        <Badge key={stage.id}>{stage.name}</Badge>
      ))}
    </div>
  )
}

export function useEmptyState() {
  return <ArrowLeft size={14} />
}

export { ConfirmDialog, LineChart, Funnel }
