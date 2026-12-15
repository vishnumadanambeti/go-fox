import { useState } from 'react'
import { Building2, Download, Target, TrendingUp, Users } from 'lucide-react'
import { useFetch } from '../lib/app-context'
import { Link } from '../lib/router'
import { number, titleCase } from '../lib/format'
import { Badge, ErrorState, Skeleton } from '../components/ui'
import { BarChart, Donut, Funnel, LineChart } from '../components/charts'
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

type PeriodPreset = '7d' | '30d' | '90d' | 'this_year'

const PRESET_OPTIONS: { id: PeriodPreset; label: string }[] = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'this_year', label: 'YTD' },
]

export function CRMAnalyticsDashboardPage() {
  const [preset, setPreset] = useState<PeriodPreset>('30d')
  const { data, loading, error, reload } = useFetch<any>(`/api/analytics/crm?period=${preset}`)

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
    return <ErrorState message={error?.message ?? 'CRM Analytics temporarily unavailable.'} onRetry={reload} />
  }

  const kpis: any[] = data.kpis ?? []
  const charts = data.charts ?? {}
  const leaderboard: any[] = data.leaderboard ?? []
  const dateRange = data.dateRange ?? {}

  const findKpi = (keys: string[], idxFallback: number) =>
    kpis.find((k) => keys.some((key) => String(k.id || k.label || '').toLowerCase().includes(key))) ?? kpis[idxFallback]

  const contactsKpi = findKpi(['contact'], 0)
  const companiesKpi = findKpi(['compan', 'account'], 1)
  const leadsKpi = findKpi(['lead'], 2)
  const qualifiedKpi = findKpi(['qualif', 'conver', 'rate'], 3)

  const contactGrowth = (charts.contactGrowthTrend ?? []).map((p: any) => ({
    label: String(p.day ?? p.label ?? '').slice(-5),
    value: Number(p.value ?? p.count ?? 0),
  }))

  const sourceData = (charts.contactsBySource ?? []).map((s: any) => ({
    label: titleCase(s.source ?? s.label ?? 'Direct'),
    value: Number(s.value ?? s.count ?? 0),
  }))

  const funnelSteps = (charts.leadFunnelStatus ?? []).map((f: any) => ({
    label: titleCase(f.status ?? f.label ?? ''),
    value: Number(f.value ?? f.count ?? 0),
  }))

  const agingData = (charts.leadAgingBreakdown ?? []).map((a: any) => ({
    label: String(a.bucket ?? a.label ?? ''),
    value: Number(a.value ?? a.count ?? 0),
  }))

  const activityBreakdown = (charts.activityTypeBreakdown ?? []).map((a: any) => ({
    label: titleCase(a.type ?? a.label ?? ''),
    value: Number(a.value ?? a.count ?? 0),
  }))

  const formatChange = (kpi: any) => {
    if (!kpi || kpi.deltaPct === undefined || kpi.deltaPct === null) return undefined
    const pct = Number(kpi.deltaPct)
    return `${pct >= 0 ? '+' : ''}${pct}%`
  }

  const trendDir = (kpi: any): 'up' | 'down' | 'neutral' => {
    const pct = Number(kpi?.deltaPct ?? 0)
    return pct > 0 ? 'up' : pct < 0 ? 'down' : 'neutral'
  }

  const crmCards: DashboardCardConfig[] = [
    {
      id: 'contact_growth',
      title: 'Contact Growth & Acquisition',
      subtitle: 'Daily newly created contacts across selected period',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'chart',
      exportData: () => contactGrowth,
    },
    {
      id: 'source_distribution',
      title: 'Lead & Contact Source Distribution',
      subtitle: 'Attribution breakdown across acquisition channels',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'marketing',
      exportData: () => sourceData,
    },
    {
      id: 'lead_funnel',
      title: 'Lead Qualification Funnel',
      subtitle: 'Progression across lifecycle stages',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'executive',
      exportData: () => funnelSteps,
    },
    {
      id: 'team_leaderboard',
      title: 'Team Execution Leaderboard',
      subtitle: 'Logged activities, calls, meetings, and tasks',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'team',
      exportData: () => leaderboard,
    },
    {
      id: 'lead_aging',
      title: 'Lead Aging Breakdown',
      subtitle: 'Open leads by age bucket',
      defaultSpan: 2,
      defaultHeight: 'compact',
      category: 'chart',
      exportData: () => agingData,
    },
    {
      id: 'activity_breakdown',
      title: 'Activity Distribution',
      subtitle: 'Omnichannel touchpoints logged',
      defaultSpan: 2,
      defaultHeight: 'compact',
      category: 'operations',
      exportData: () => activityBreakdown,
    },
  ]

  return (
    <DashboardShell>
      <DashboardHeader
        meta={<span>CRM Intelligence · {dateRange.label || 'Last 30 Days'}</span>}
        title="CRM Analytics"
        subtitle="Customer relationship growth, lead qualification, and team execution."
        onRefresh={reload}
        refreshing={loading}
        actions={
          <>
            <PeriodPills options={PRESET_OPTIONS} value={preset} onChange={setPreset} />
            <button
              type="button"
              onClick={() => window.open(`/api/analytics/crm/export?period=${preset}`, '_blank')}
              className="gx-btn gx-btn-sm"
            >
              <Download size={13} /> Export CSV
            </button>
          </>
        }
      />

      <KpiGrid>
        <EnterpriseKpiCard
          label={contactsKpi?.label ?? 'Total Contacts'}
          value={number(contactsKpi?.value ?? 0)}
          change={formatChange(contactsKpi)}
          trend={trendDir(contactsKpi)}
          hint={contactsKpi?.subtitle ?? 'Active CRM records'}
          icon={<Users size={15} />}
          to="/contacts"
        />
        <EnterpriseKpiCard
          label={companiesKpi?.label ?? 'Total Companies'}
          value={number(companiesKpi?.value ?? 0)}
          change={formatChange(companiesKpi)}
          trend={trendDir(companiesKpi)}
          hint={companiesKpi?.subtitle ?? 'Organizations'}
          icon={<Building2 size={15} />}
          to="/companies"
        />
        <EnterpriseKpiCard
          label={leadsKpi?.label ?? 'New Leads'}
          value={number(leadsKpi?.value ?? 0)}
          change={formatChange(leadsKpi)}
          trend={trendDir(leadsKpi)}
          hint={leadsKpi?.subtitle ?? 'Captured in period'}
          icon={<Target size={15} />}
          to="/leads"
        />
        <EnterpriseKpiCard
          label={qualifiedKpi?.label ?? 'Qualified Leads'}
          value={typeof qualifiedKpi?.value === 'string' ? qualifiedKpi.value : number(qualifiedKpi?.value ?? 0)}
          change={formatChange(qualifiedKpi)}
          trend={trendDir(qualifiedKpi)}
          hint={qualifiedKpi?.subtitle ?? 'Conversion velocity'}
          icon={<TrendingUp size={15} />}
          to="/leads"
        />
      </KpiGrid>

      <DashboardGrid
        dashboardId="crm"
        dashboardLabel="CRM"
        cards={crmCards}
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
            onExportCsv: () => exportCardToCsv(`GoFox_CRM_${card.id}`, card.exportData?.() || []),
            onExportJson: () => exportCardToJson(`GoFox_CRM_${card.id}`, card.exportData?.() || []),
          }

          if (card.id === 'contact_growth') {
            return (
              <DashboardCard key={card.id} {...common}>
                <LineChart data={contactGrowth} height={180} />
              </DashboardCard>
            )
          }
          if (card.id === 'source_distribution') {
            return (
              <DashboardCard key={card.id} {...common}>
                <Donut
                  data={sourceData}
                  centerLabel="sources"
                  centerValue={number(sourceData.reduce((s: number, x: any) => s + x.value, 0))}
                />
              </DashboardCard>
            )
          }
          if (card.id === 'lead_funnel') {
            return (
              <DashboardCard key={card.id} {...common}>
                <Funnel steps={funnelSteps} />
              </DashboardCard>
            )
          }
          if (card.id === 'team_leaderboard') {
            return (
              <DashboardCard key={card.id} {...common}>
                {leaderboard.length === 0 ? (
                  <div className="py-8 text-center text-[12.5px] text-muted">No team activity recorded in this period.</div>
                ) : (
                  <div className="divide-y divide-line">
                    {leaderboard.slice(0, 6).map((rep: any) => (
                      <div key={String(rep.id ?? rep.name)} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-ink">{rep.name ?? 'Team Member'}</div>
                          <div className="text-[11px] text-faint">
                            {number(rep.calls ?? 0)} calls · {number(rep.meetings ?? 0)} meetings · {number(rep.tasks_done ?? 0)} tasks
                          </div>
                        </div>
                        <Badge tone="default">{number(rep.activities ?? 0)} activities</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }
          if (card.id === 'lead_aging') {
            return (
              <DashboardCard key={card.id} {...common}>
                <BarChart data={agingData} height={150} />
              </DashboardCard>
            )
          }
          if (card.id === 'activity_breakdown') {
            return (
              <DashboardCard key={card.id} {...common}>
                <BarChart data={activityBreakdown} height={150} />
              </DashboardCard>
            )
          }
          return null
        }}
      />
    </DashboardShell>
  )
}
