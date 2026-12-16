import { useEffect, useState } from 'react'
import { Download, FileText, Folder, Inbox as InboxIcon, RefreshCw, RotateCcw, Save, Trash2, Upload } from 'lucide-react'
import { post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { formatDateTime, money, number, titleCase } from '../lib/format'
import { LineChart } from '../components/charts'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  FormRow,
  Kpi,
  PageHeader,
  Spinner,
  TableSkeleton,
  Tabs,
} from '../components/ui'

/* ------------------------------------------------------------------ reports */
const DOMAINS = [
  { key: 'revenue', label: 'Revenue' },
  { key: 'deals', label: 'Pipeline' },
  { key: 'leads', label: 'Lead sources' },
  { key: 'campaigns', label: 'Campaigns' },
  { key: 'forms', label: 'Forms' },
  { key: 'tickets', label: 'Support' },
  { key: 'contacts', label: 'Contacts' },
  { key: 'activities', label: 'Activity' },
]

type RevenueDashboard = {
  totals: Row
  byOwner: Row[]
  revenueTrend: Row[]
  revenueBySource: Row[]
  bestDeal: Row[]
}

export function ReportsPage() {
  const { toast, meta } = useApp()
  const [domain, setDomain] = useState('revenue')
  const [range, setRange] = useState<'30d' | '90d' | 'quarter' | 'all'>('30d')
  const reportPath = domain === 'revenue' ? null : `/api/reports/${domain}?range=${range}`
  const { data, loading, error, reload } = useFetch<{ domain: string; range: string; rows: Row[] }>(reportPath)
  const salesRange = range === '30d' ? '30' : range === '90d' ? '90' : range
  const revenuePath = domain === 'revenue' ? `/api/dashboards/sales?range=${salesRange}` : null
  const revenue = useFetch<RevenueDashboard>(revenuePath)
  const savedViews = useFetch<{ data: Row[] }>('/api/resources/reports?limit=100')
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState('')
  const [selectedSavedView, setSelectedSavedView] = useState('')
  const [savingView, setSavingView] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        if (domain === 'revenue') revenue.reload()
        else reload()
      }
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [domain, reload, revenue.reload])

  const rows = data?.rows ?? []
  const revenueRows = revenue.data?.revenueBySource ?? []
  const exportRows = domain === 'revenue' ? revenueRows : rows
  const columns = exportRows.length ? Object.keys(exportRows[0]) : []
  const sum = (key: string) => rows.reduce((total, row) => total + (Number.isFinite(Number(row[key])) ? Number(row[key]) : 0), 0)
  let reportMetrics: [string, string | number][]
  if (domain === 'deals') {
    reportMetrics = [['Pipeline stages', rows.length], ['Open deals', sum('deals')], ['Pipeline value', money(sum('value'), meta?.currentUser.currency)], ['Weighted value', money(sum('weighted'), meta?.currentUser.currency)]]
  } else if (domain === 'leads') {
    reportMetrics = [['Lead sources', rows.length], ['Total leads', sum('leads')], ['Converted', sum('converted')], ['Conversion rate', `${sum('leads') ? (sum('converted') / sum('leads') * 100).toFixed(1) : '0.0'}%`]]
  } else if (domain === 'campaigns') {
    reportMetrics = [['Campaigns', rows.length], ['Sent', sum('sent')], ['Opened', sum('opened')], ['Clicked', sum('clicked')]]
  } else if (domain === 'forms') {
    reportMetrics = [['Forms', rows.length], ['Public loads', sum('loads')], ['Submissions', sum('submissions')], ['Submit / load', `${sum('loads') ? (sum('submissions') / sum('loads') * 100).toFixed(1) : '0.0'}%`]]
  } else if (domain === 'tickets') {
    reportMetrics = [['Priority groups', rows.length], ['Total tickets', sum('tickets')], ['Open tickets', sum('open_tickets')], ['SLA breaches', sum('breached')]]
  } else if (domain === 'contacts') {
    reportMetrics = [['Sources', rows.length], ['Contacts', sum('contacts')], ['Opted out', sum('opted_out')], ['Opt-out rate', `${sum('contacts') ? (sum('opted_out') / sum('contacts') * 100).toFixed(1) : '0.0'}%`]]
  } else {
    reportMetrics = [['Activity types', rows.length], ['Events', sum('events')], ['Period', range === 'all' ? 'All time' : range === 'quarter' ? 'This quarter' : `Last ${range === '30d' ? '30' : '90'} days`], ['Data source', 'CRM activity']]
  }
  const chartKeys: Record<string, [string, string]> = {
    deals: ['stage', 'deals'],
    leads: ['source', 'leads'],
    campaigns: ['name', 'sent'],
    forms: ['name', 'submissions'],
    tickets: ['priority', 'tickets'],
    contacts: ['source', 'contacts'],
    activities: ['type', 'events'],
  }
  const [barLabelKey, barValueKey] = chartKeys[domain] ?? chartKeys.activities
  const maxBarValue = Math.max(1, ...rows.map((row) => Number(row[barValueKey]) || 0))
  const rangeLabel = range === 'all' ? 'all time' : range === 'quarter' ? 'this quarter' : `the last ${range === '30d' ? '30' : '90'} days`
  const currency = meta?.currentUser.currency ?? 'USD'
  const revenueTotals = revenue.data?.totals ?? {}
  const wonValue = Number(revenueTotals.won_value) || 0
  const wonCount = Number(revenueTotals.won_count) || 0
  const lostCount = Number(revenueTotals.lost_count) || 0
  const decidedCount = wonCount + lostCount
  const winRate = decidedCount ? (wonCount / decidedCount) * 100 : 0
  const leaders = (revenue.data?.byOwner ?? []).slice().sort((a, b) => Number(b.won_value) - Number(a.won_value))
  const topSeller = leaders.find((rep) => Number(rep.won_value) > 0)
  const bestDeal = revenue.data?.bestDeal?.[0]
  const reportRangeLabel = range === 'all' ? 'All time' : range === 'quarter' ? 'This quarter' : `Last ${range === '30d' ? '30' : '90'} days`
  const revenueTrend = (revenue.data?.revenueTrend ?? []).map((point) => {
    const period = String(point.period ?? '')
    let label = period
    if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
      label = new Date(`${period}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    } else if (range === '90d') {
      label = `W${period.slice(-2)}`
    } else if (/^\d{4}-\d{2}$/.test(period)) {
      label = new Date(`${period}-01T00:00:00`).toLocaleDateString(undefined, { month: 'short' })
    }
    return { label, value: Number(point.revenue) || 0 }
  })

  const loadSavedView = (id: string) => {
    setSelectedSavedView(id)
    if (!id) return
    const view = savedViews.data?.data.find((item) => String(item.id) === id)
    if (!view) return
    try {
      const filters = JSON.parse(String(view.filters ?? '{}')) as { range?: string }
      const nextRange = filters.range
      if (!DOMAINS.some((item) => item.key === view.domain)) throw new Error('This saved view uses an unsupported report.')
      if (!['30d', '90d', 'quarter', 'all'].includes(String(nextRange))) throw new Error('This saved view has an unsupported date range.')
      setDomain(String(view.domain))
      setRange(nextRange as typeof range)
    } catch (error: any) {
      toast(error?.message ?? 'Could not load this saved view.', 'bad')
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title={domain === 'revenue' ? 'Revenue Intelligence' : 'Reports & Analytics'}
        subtitle={domain === 'revenue' ? `Closed-won performance, pipeline context, and team dynamics · ${reportRangeLabel}` : 'Live source-backed business intelligence'}
      >
        <div className="flex items-center gap-2">
          {savedViews.data?.data?.length ? (
            <select
              className="gx-select w-auto max-w-40 text-xs"
              aria-label="Load saved report"
              value={selectedSavedView}
              onChange={(event) => loadSavedView(event.target.value)}
            >
              <option value="">Saved views</option>
              {(savedViews.data?.data ?? []).map((view) => (
                <option key={String(view.id)} value={String(view.id)}>{String(view.name)}</option>
              ))}
            </select>
          ) : null}
          <select className="gx-select w-auto text-xs" aria-label="Report date range" value={range} onChange={(event) => setRange(event.target.value as typeof range)}>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="quarter">This quarter</option>
            <option value="all">All time</option>
          </select>
          <Button size="sm" onClick={domain === 'revenue' ? revenue.reload : reload} title="Refresh report">
            <RefreshCw size={13} /> Refresh
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              try {
                if (!exportRows.length) throw new Error('There is no report data to export.')
                const cell = (value: unknown) => {
                  const text = String(value ?? '')
                  const safeText = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
                  return `"${safeText.replace(/"/g, '""')}"`
                }
                const csv = [
                  columns.map(cell).join(','),
                  ...exportRows.map((row) => columns.map((column) => cell(row[column])).join(',')),
                ].join('\r\n')
                const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = `${domain}-${range}.csv`
                link.click()
                window.setTimeout(() => URL.revokeObjectURL(url), 0)
              } catch (err: any) {
                toast(err?.message ?? 'Export failed', 'bad')
              }
            }}
            disabled={!meta?.permissions.canExport || !exportRows.length}
            title="Export to CSV"
          >
            <Download size={13} /> Export
          </Button>
          <Button size="sm" variant="primary" onClick={() => setSaved(true)}>
            <Save size={13} /> Save view
          </Button>
        </div>
      </PageHeader>
      <div className="border-b border-line px-5 bg-surface/50">
        <Tabs tabs={DOMAINS.map((item) => ({ key: item.key, label: item.label }))} active={domain} onChange={setDomain} />
      </div>
      <div className="min-h-0 flex-1 overflow-auto gx-scroll">
        {domain === 'revenue' ? (
          revenue.loading && !revenue.data ? (
            <TableSkeleton />
          ) : revenue.error && !revenue.data ? (
            <ErrorState message={revenue.error.message} onRetry={revenue.reload} />
          ) : (
            <div className="space-y-6 bg-canvas p-4 sm:p-6 lg:p-7">
              {revenue.error ? (
                <p role="status" className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-2.5 text-[12px] text-danger">
                  Refresh failed; showing the last loaded data. {revenue.error.message}
                </p>
              ) : null}

              {/* ----------------- Section 1: Main Revenue Overview (Codename Target Design) ----------------- */}
              <div className="rounded-[28px] border border-line bg-surface p-6 sm:p-7 shadow-[0_4px_20px_rgba(23,23,23,0.03)]">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  {/* Left: Big KPI Revenue */}
                  <div>
                    <div className="text-[12px] font-semibold uppercase tracking-wider text-muted">Revenue</div>
                    <div className="mt-2 flex flex-wrap items-baseline gap-3">
                      <div className="text-4xl sm:text-[44px] font-black tracking-tight text-ink">
                        {money(wonValue, currency, true).split('.')[0]}
                        <span className="text-2xl sm:text-3xl font-semibold text-muted">
                          .{wonValue.toFixed(2).split('.')[1] || '00'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {wonCount > 0 ? `${wonCount} Won` : 'Live'}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs shadow-indigo-500/25">
                          Avg: {money(wonCount > 0 ? wonValue / wonCount : 0, currency, true)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 text-[12px] text-muted flex items-center gap-1">
                      <span>{wonCount} closed-won deals in this period</span>
                    </div>
                  </div>

                  {/* Right: Stat Widgets Row */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Top Sales Rep */}
                    {topSeller ? (
                      <div className="flex min-w-[145px] flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 shadow-2xs transition hover:border-accent">
                        <div className="text-[11px] font-medium text-muted">Top sales</div>
                        <div className="mt-1 text-2xl font-bold text-ink">{Number(topSeller.won_count || topSeller.deals || wonCount)}</div>
                        <div className="mt-2 flex items-center gap-2">
                          <Avatar name={topSeller.name || 'Sales Rep'} hue={325} size={22} />
                          <span className="truncate text-[12px] font-medium text-ink">{topSeller.name || 'Sales Rep'}</span>
                          <span className="ml-auto text-muted text-[11px]">›</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex min-w-[145px] flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 shadow-2xs">
                        <div className="text-[11px] font-medium text-muted">Top sales</div>
                        <div className="mt-1 text-lg font-bold text-muted">Awaiting wins</div>
                        <div className="mt-2 text-[11.5px] text-muted">No closed deals</div>
                      </div>
                    )}

                    {/* Best Deal Card (Codename Dark Highlight Card) */}
                    {bestDeal ? (
                      <div className="flex min-w-[170px] flex-col justify-between rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-3.5 text-white shadow-md transition hover:scale-[1.02] hover:border-indigo-500/40 hover:shadow-indigo-500/10">
                        <div className="flex items-center justify-between text-[11px] font-medium text-white/70">
                          <span>Best deal</span>
                          <span className="text-amber-400">★</span>
                        </div>
                        <div className="mt-1 text-2xl font-bold text-white">
                          {money(Number(bestDeal.value) || 0, currency, true)}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-white/80">
                          <span className="truncate">{bestDeal.company || bestDeal.name || 'Deal'}</span>
                          <span>›</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex min-w-[170px] flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 text-ink shadow-2xs">
                        <div className="text-[11px] font-medium text-muted">Best deal</div>
                        <div className="mt-1 text-lg font-bold text-muted">No deals won</div>
                        <div className="mt-2 text-[11.5px] text-muted">Pipeline active</div>
                      </div>
                    )}

                    {/* Quick Metric Pills */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3 py-1.5 text-[11px] font-medium text-muted">
                        <span>Deals</span>
                        <span className="font-bold text-ink">{number(wonCount + lostCount)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3 py-1.5 text-[11px] font-medium text-muted">
                        <span>Value</span>
                        <span className="font-bold text-accent">{money(wonValue, currency, true)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3 py-1.5 text-[11px] font-medium text-muted">
                        <span>Win rate</span>
                        <span className="font-bold text-good">{winRate.toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Team Contribution Bar with Avatars */}
                {leaders.length > 0 && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/50 p-2.5 sm:px-4">
                    <div className="flex flex-wrap items-center gap-4 text-[12px]">
                      {leaders.slice(0, 4).map((rep, idx) => {
                        const repVal = Number(rep.won_value || rep.value || 0)
                        const pct = wonValue > 0 ? ((repVal / wonValue) * 100).toFixed(1) : '0.0'
                        return (
                          <div key={String(rep.id || idx)} className="flex items-center gap-2">
                            <Avatar name={rep.name} size={24} hue={idx === 0 ? 205 : idx === 1 ? 325 : idx === 2 ? 150 : 265} />
                            <span className="font-semibold text-ink">{money(repVal, currency, true)}</span>
                            <span className="text-[11px] text-muted">{pct}%</span>
                          </div>
                        )
                      })}
                    </div>
                    <Link
                      to="/sales/deals"
                      className="inline-flex items-center rounded-full bg-[#171717] px-4 py-1.5 text-[11.5px] font-semibold text-white shadow-2xs transition hover:bg-black"
                    >
                      Details
                    </Link>
                  </div>
                )}
              </div>

              {/* ----------------- Section 2: Platform & Referrer Breakdown ----------------- */}
              <div className="grid gap-6 lg:grid-cols-3">
                {/* Card 1: Platform Inbound Attribution */}
                <div className="rounded-[28px] border border-line bg-surface p-5 sm:p-6 shadow-[0_4px_20px_rgba(23,23,23,0.03)]">
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <div className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                      <span>Acquisition Sources</span>
                    </div>
                    <span className="rounded-lg bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-muted">
                      {revenueRows.length} {revenueRows.length === 1 ? 'channel' : 'channels'}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {revenueRows.length > 0 ? (
                      revenueRows.slice(0, 5).map((row) => {
                        const val = Number(row.revenue || 0)
                        const pct = wonValue > 0 ? Math.round((val / wonValue) * 100) : 0
                        const name = String(row.source || 'Direct Outreach')
                        const lower = name.toLowerCase()
                        const icon = lower.includes('website') || lower.includes('web') || lower.includes('form') ? '🌐'
                          : lower.includes('outbound') || lower.includes('cold') || lower.includes('call') ? '📞'
                          : lower.includes('email') || lower.includes('campaign') ? '✉️'
                          : lower.includes('referral') || lower.includes('partner') ? '🤝'
                          : lower.includes('search') || lower.includes('google') ? '🔍'
                          : lower.includes('social') || lower.includes('linkedin') ? '🎯'
                          : '⚡'
                        return (
                          <div key={name} className="flex items-center justify-between rounded-xl p-2 hover:bg-surface-2/60 transition-colors">
                            <div className="flex items-center gap-2.5">
                              <span className="flex size-7 items-center justify-center rounded-lg bg-surface-2 text-[14px]">
                                {icon}
                              </span>
                              <span className="text-[12.5px] font-medium text-ink">{name}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-[13px] font-bold text-ink">{money(val, currency, true)}</span>
                              <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-semibold text-muted">
                                {pct}%
                              </span>
                            </div>
                          </div>
                        )
                      })
                    ) : (
                      <div className="py-6 text-center text-xs text-muted">
                        No acquisition channels registered yet. Deal sources will attribute here automatically.
                      </div>
                    )}
                  </div>
                </div>

                {/* Card 2: Deals Amount by Channel */}
                <div className="rounded-[28px] border border-line bg-surface p-5 sm:p-6 shadow-[0_4px_20px_rgba(23,23,23,0.03)] flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <div className="text-[13px] font-bold text-ink">Channel Volume Distribution</div>
                    <span className="rounded-lg bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-muted">
                      Attribution
                    </span>
                  </div>
                  <div className="my-6 flex items-end justify-around gap-2 px-2 min-h-[140px]">
                    {revenueRows.length > 0 ? (
                      (() => {
                        const maxVal = Math.max(1, ...revenueRows.map((r) => Number(r.revenue || 0)))
                        const colors = ['bg-[#3867F5]', 'bg-[#12A89D]', 'bg-[#FF641E]', 'bg-[#4F46E5]', 'bg-[#16A36A]']
                        return revenueRows.slice(0, 4).map((row, idx) => {
                          const val = Number(row.revenue || 0)
                          const h = Math.max(20, Math.round((val / maxVal) * 100))
                          const name = String(row.source || 'Channel')
                          return (
                            <div key={name} className="flex flex-col items-center gap-2">
                              <div
                                className={`w-12 rounded-2xl ${colors[idx % colors.length]} transition-all duration-300 flex items-end justify-center pb-2 shadow-xs`}
                                style={{ height: `${h}%` }}
                              >
                                <span className="text-[10px] font-bold text-white">${Math.round(val / 1000)}k</span>
                              </div>
                              <span className="max-w-14 truncate text-[10px] font-semibold text-muted" title={name}>{name}</span>
                            </div>
                          )
                        })
                      })()
                    ) : (
                      <div className="w-full py-8 text-center text-xs text-muted">
                        Awaiting closed-won contracts across pipeline channels.
                      </div>
                    )}
                  </div>
                  <div className="text-center text-[11px] font-medium text-muted">
                    {revenueRows.length > 0 ? 'Deal volume across active channels' : 'No channel metrics recorded'}
                  </div>
                </div>

                {/* Card 3: Sales Reps & Platform Dynamics */}
                <div className="rounded-[28px] border border-line bg-surface p-5 sm:p-6 shadow-[0_4px_20px_rgba(23,23,23,0.03)] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-line pb-3">
                      <span className="text-[13px] font-bold text-ink">Sales Rep Dynamics</span>
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-bold text-accent">
                        {money(wonValue, currency, true)}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {leaders.slice(0, 2).map((rep, idx) => (
                        <div key={String(rep.id)} className="rounded-xl border border-line bg-surface-2/40 p-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Avatar name={rep.name} size={24} hue={idx === 0 ? 205 : 325} />
                              <span className="text-[12px] font-bold text-ink">{rep.name}</span>
                            </div>
                            <span className="text-[12px] font-bold text-ink">
                              {money(Number(rep.won_value || 0), currency, true)}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <span className="rounded-md bg-accent-soft px-1.5 py-0.2 text-[9.5px] font-semibold text-accent">
                              Top sales 💪
                            </span>
                            <span className="rounded-md bg-good-soft px-1.5 py-0.2 text-[9.5px] font-semibold text-good">
                              Streak 🔥
                            </span>
                          </div>
                        </div>
                      ))}
                      {leaders.length === 0 && (
                        <div className="py-4 text-center text-xs text-muted">
                          No sales rep closed deals recorded for this period.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dynamic Trend Line */}
                  <div className="mt-4 pt-3 border-t border-line">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-muted mb-2">
                      <span>Sales dynamic</span>
                      <span className="text-accent font-bold">
                        {wonCount > 0 ? `${wonCount} closed contracts` : '0 contracts'}
                      </span>
                    </div>
                    <LineChart data={revenueTrend.slice(-7)} height={100} format={(v) => money(v, currency, true)} />
                  </div>
                </div>
              </div>

              {/* ----------------- Section 3: Platform Value & Monthly Benchmark ----------------- */}
              <div className="rounded-[28px] border border-line bg-surface p-6 sm:p-7 shadow-[0_4px_20px_rgba(23,23,23,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-xl bg-accent-soft text-accent font-bold">
                      {revenueRows[0] ? '🎯' : '📊'}
                    </span>
                    <div>
                      <div className="text-[13px] font-bold text-ink">
                        {revenueRows[0]?.source ? `Top Channel Attribution: ${revenueRows[0].source}` : 'Acquisition Attribution Analysis'}
                      </div>
                      <div className="text-[11px] text-muted">
                        {revenueRows[0]?.source ? 'Highest-yielding customer acquisition channel' : 'Revenue telemetry benchmarking'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-1 text-[11.5px] font-semibold">
                    <span className="rounded-lg bg-surface px-3 py-1 text-ink shadow-2xs">Revenue</span>
                    <span className="px-3 py-1 text-muted">Leads</span>
                    <span className="px-3 py-1 text-muted">W/L</span>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
                  {/* Rose Summary Accent Card */}
                  <div className="rounded-2xl bg-accent p-5 text-white shadow-md flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">Average monthly</div>
                      <div className="mt-3 text-3xl font-black">{money(wonValue > 0 ? wonValue / 3 : 0, currency, true)}</div>
                    </div>
                    <div className="mt-6 space-y-2 border-t border-white/20 pt-4 text-[12px]">
                      <div className="flex justify-between">
                        <span className="text-white/80">Closed Deals</span>
                        <span className="font-bold">{wonCount} won</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/80">Win / Loss</span>
                        <span className="font-bold">{winRate.toFixed(0)}% ({wonCount} / {wonCount + lostCount})</span>
                      </div>
                    </div>
                  </div>

                  {/* Monthly Trend Columns */}
                  <div className="flex items-end justify-around gap-4 pt-4 min-h-[160px]">
                    {(revenueTrend.length > 0
                      ? revenueTrend.slice(-4).map((pt) => {
                          const maxVal = Math.max(1, ...revenueTrend.map((x) => Number(x.value || 0)))
                          const pct = Math.max(20, Math.round(((Number(pt.value || 0)) / maxVal) * 100))
                          return {
                            month: pt.label,
                            val: money(pt.value, currency, true),
                            height: `${pct}%`,
                          }
                        })
                      : [
                          { month: 'Current', val: money(wonValue, currency, true), height: '85%' },
                        ]
                    ).map((col) => (
                      <div key={col.month} className="flex flex-col items-center gap-2">
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                          {col.val}
                        </span>
                        <div
                          className="w-16 rounded-2xl bg-surface-2 border border-line transition-all duration-300"
                          style={{ height: col.height }}
                        />
                        <span className="text-[11px] font-bold text-muted">{col.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        ) : loading && !data ? (
          <TableSkeleton />
        ) : error && !data ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : rows.length === 0 ? (
          <EmptyState title="No data for this report" description="The report is empty because there are no matching records — never padded with placeholder figures." />
        ) : (
          <div className="space-y-6 bg-canvas p-4 sm:p-6 lg:p-7">
            {error ? <p role="status" className="rounded-2xl border border-danger/20 bg-danger/5 px-4 py-2.5 text-[12px] text-danger">Refresh failed; showing the last loaded data. {error.message}</p> : null}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {reportMetrics.map(([label, value], index) => (
                <div key={String(label)} className="rounded-[24px] border border-line bg-surface p-4 sm:p-5 shadow-[0_4px_20px_rgba(23,23,23,0.03)]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</div>
                  <div className={`mt-2 truncate text-2xl font-black tracking-tight tabular-nums ${index === 0 ? 'text-ink' : 'text-accent'}`}>
                    {typeof value === 'number' ? number(value) : value}
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-[28px] border border-line bg-surface p-6 shadow-[0_4px_20px_rgba(23,23,23,0.03)]">
              <div className="border-b border-line pb-4">
                <h2 className="text-[16px] font-bold text-ink">{titleCase(domain)} Overview</h2>
                <p className="text-[12px] text-muted">
                  {domain === 'deals'
                    ? `Current pipeline state for deals created in ${rangeLabel}`
                    : `Breakdown by ${titleCase(barLabelKey)} · ${rangeLabel} · database source values`}
                </p>
              </div>
              <div className="mt-5 space-y-4">
                {rows.slice(0, 8).map((row, index) => {
                  const value = Number(row[barValueKey]) || 0
                  const label = String(row[barLabelKey] ?? 'Unknown')
                  return (
                    <div key={`${label}-${index}`} className="grid grid-cols-[minmax(90px,180px)_1fr_60px] items-center gap-3 text-[12.5px]">
                      <span className="truncate font-bold text-ink" title={label}>{label}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-surface-2 p-0.5">
                        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-500" style={{ width: `${Math.max(value > 0 ? 2 : 0, value / maxBarValue * 100)}%` }} />
                      </div>
                      <span className="text-right font-black tabular-nums text-ink">{number(value)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="rounded-[28px] border border-line bg-surface p-6 shadow-[0_4px_20px_rgba(23,23,23,0.03)] overflow-hidden">
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-semibold text-ink">Detailed records</h2>
                <p className="mt-0.5 text-[11px] text-muted">{number(rows.length)} source groups · filtered to {rangeLabel}</p>
              </div>
              <table className="gx-table">
                <thead>
                  <tr>{columns.map((column) => <th key={column}>{titleCase(column)}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      {columns.map((column) => (
                        <td key={column} className={Number.isFinite(Number(row[column])) && row[column] !== null ? 'tabular-nums' : ''}>
                          {typeof row[column] === 'number' ? number(row[column]) : row[column] === null ? '—' : String(row[column])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <div className="border-t border-line px-5 py-2 text-[11px] text-muted">
        {domain === 'revenue'
          ? 'Reports refresh every 30 seconds while this page is visible. Deal values are shown as recorded; no currency conversion is applied.'
          : 'Reports refresh every 30 seconds while this page is visible. Values come from CRM records.'}
      </div>

      {saved ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center">
          <div className="gx-scrim" onClick={() => setSaved(false)} />
          <div className="gx-modal p-5">
            <h2 className="text-sm font-semibold">Save this report</h2>
            <div className="mt-3">
              <FormRow label="Report name"><input className="gx-input" value={name} onChange={(event) => setName(event.target.value)} placeholder={`${titleCase(domain)} report`} /></FormRow>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <Button size="sm" onClick={() => setSaved(false)}>Cancel</Button>
              <Button
                size="sm"
                variant="primary"
                loading={savingView}
                disabled={savingView}
                onClick={async () => {
                  setSavingView(true)
                  try {
                    const result = await post<{ record: Row }>('/api/resources/reports', {
                      name: name.trim() || `${titleCase(domain)} report`,
                      domain,
                      metrics: columns.join(','),
                      filters: JSON.stringify({ range }),
                    })
                    toast('Report saved.', 'good')
                    setSelectedSavedView(String(result.record.id ?? ''))
                    savedViews.reload()
                    setSaved(false)
                    setName('')
                  } catch (err: any) {
                    toast(err?.message ?? 'Could not save the report.', 'bad')
                  } finally {
                    setSavingView(false)
                  }
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------- files */
export function FilesPage() {
  const { toast, meta } = useApp()
  const { data, loading, error, reload } = useFetch<{ data: Row[]; total: number }>('/api/resources/files?limit=100')
  const [folder, setFolder] = useState('All files')
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const rows = (data?.data ?? []).filter((file) => {
    const folderMatches = folder === 'All files' ? true : file.folder === folder
    const searchMatches = !search.trim() || String(file.name ?? '').toLowerCase().includes(search.toLowerCase())
    return folderMatches && searchMatches
  })
  const folders = ['All files', ...new Set((data?.data ?? []).map((file) => String(file.folder)))]

  const upload = async (file: File) => {
    if (file.size > 600_000) {
      toast('Files over 600 KB cannot be stored in this build (D1 row limit). Connect object storage for larger uploads.', 'bad')
      return
    }
    setBusy(true)
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
        reader.onerror = () => reject(new Error('Could not read the file'))
        reader.readAsDataURL(file)
      })
      await post('/api/files/upload', { name: file.name, folder, mime: file.type || 'application/octet-stream', data: base64 })
      toast('File uploaded.', 'good')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Upload failed.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title="Files repository" subtitle={`${data?.total ?? 0} files · tenant-scoped downloads`}>
        <input className="gx-input h-9 w-48 text-[12px]" placeholder="Search files…" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="gx-select w-auto" value={folder} onChange={(event) => setFolder(event.target.value)}>
          {folders.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <label className="gx-btn gx-btn-primary gx-btn-sm cursor-pointer">
          <Upload size={13} /> {busy ? 'Uploading…' : 'Upload file'}
          <input type="file" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file) }} />
        </label>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 border-b border-line bg-surface p-4 sm:grid-cols-4">
        {[
          ['All files', data?.total ?? 0],
          ['Folders', Math.max(0, folders.length - 1)],
          ['Visible', rows.length],
          ['Storage used', `${Math.round((data?.data ?? []).reduce((sum, file) => sum + Number(file.size || 0), 0) / 1024)} KB`],
        ].map(([label, value]) => (
          <Card key={String(label)} className="p-3">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</div>
            <div className="mt-1 text-[17px] font-bold text-ink tabular-nums">{value}</div>
          </Card>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-auto gx-scroll">
        {loading ? <TableSkeleton /> : error ? <ErrorState message={error.message} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState icon={<Folder size={18} />} title="No files in this folder" description="Upload a PDF, image or document up to 600 KB. Metadata and content are stored per tenant." />
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((file) => (
              <Card key={file.id} className="group p-4 transition hover:-translate-y-0.5 hover:border-accent/30">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <FileText size={18} />
                  </div>
                  <a className="gx-icon-btn opacity-70 group-hover:opacity-100" href={`/api/files/${file.id}/download`} title="Download" aria-label={`Download ${file.name}`}>
                    <Download size={14} />
                  </a>
                </div>
                <div className="mt-3 truncate text-[13px] font-semibold text-ink" title={String(file.name)}>{file.name}</div>
                <div className="mt-1 flex items-center justify-between text-[10.5px] text-muted">
                  <span className="truncate">{String(file.folder || 'All files')}</span>
                  <span>{Math.round(Number(file.size) / 1024)} KB</span>
                </div>
                <div className="mt-3 border-t border-line pt-2 text-[10.5px] text-faint">{formatDateTime(file.created_at)}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-line px-5 py-2 text-[11px] text-muted">
        Uploads are stored in the workspace database; there is no public bucket. External storage adapters (Drive, S3) show Not Connected in Connected Apps.
        {meta ? '' : ''}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------- trash */
export function TrashPage() {
  const { toast } = useApp()
  const { data, loading, error, reload } = useFetch<{ groups: { entity: string; label: string; items: Row[] }[] }>('/api/trash')

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title="Trash" subtitle="Soft-deleted records, restorable while the retention window is open" />
      <div className="min-h-0 flex-1 overflow-auto gx-scroll p-4">
        {loading ? <Spinner /> : error ? <ErrorState message={error.message} onRetry={reload} /> : (data?.groups ?? []).length === 0 ? (
          <EmptyState icon={<Trash2 size={18} />} title="Trash is empty" description="Deleted records appear here with the time they were removed. Restoring returns them to their list." />
        ) : (
          <div className="space-y-4">
            {(data?.groups ?? []).map((group) => (
              <Card key={group.entity}>
                <CardHeader title={`${group.label} · ${group.items.length}`} subtitle={`Entity: ${group.entity}`} />
                <table className="gx-table">
                  <thead><tr><th>Record</th><th>Deleted</th><th className="w-24" /></tr></thead>
                  <tbody>
                    {group.items.map((item) => (
                      <tr key={item.id}>
                        <td className="font-medium">{String(item.label ?? item.id)}</td>
                        <td className="text-[11.5px] text-muted">{formatDateTime(item.deleted_at)}</td>
                        <td>
                          <Button
                            size="sm"
                            onClick={async () => {
                              try {
                                await post(`/api/resources/${group.entity}/${item.id}/restore`)
                                toast('Record restored.', 'good')
                                reload()
                              } catch (err: any) {
                                toast(err?.message ?? 'Could not restore the record.', 'bad')
                              }
                            }}
                          >
                            <RotateCcw size={12} /> Restore
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------- inbox */
export function InboxPage() {
  const { data } = useFetch<{ data: Row[] }>('/api/activities?limit=40&type=email')
  const [compose, setCompose] = useState(false)
  const [form, setForm] = useState({ to: '', subject: '', body: '' })
  const { toast } = useApp()

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title="Inbox" subtitle="Mailbox sync and sending require a connected Gmail or Microsoft 365 account">
        <Button size="sm" variant="primary" onClick={() => setCompose((v) => !v)}>Compose</Button>
      </PageHeader>
      <div className="min-h-0 flex-1 overflow-auto gx-scroll p-5">
        {compose ? (
          <Card className="mb-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormRow label="To"><input className="gx-input" value={form.to} onChange={(event) => setForm({ ...form, to: event.target.value })} placeholder="customer@example.com" /></FormRow>
              <FormRow label="Subject"><input className="gx-input" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /></FormRow>
              <FormRow label="Message" className="sm:col-span-2"><textarea className="gx-textarea" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} /></FormRow>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Button
                size="sm"
                variant="primary"
                onClick={async () => {
                  try {
                    await post('/api/inbox/send', form)
                    toast('Message accepted by the provider.', 'good')
                  } catch (error: any) {
                    toast(error?.message ?? 'The mailbox did not accept the message.', 'bad')
                  }
                }}
              >
                Send
              </Button>
              <span className="text-[11px] text-muted">No mailbox is connected, so the server will refuse to claim a send.</span>
            </div>
          </Card>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <Card className="p-6 text-center">
            <InboxIcon size={24} className="mx-auto text-faint" />
            <h2 className="mt-2 text-[14px] font-semibold">No mailbox connected</h2>
            <p className="mt-1 text-[12.5px] text-muted">
              Connect Gmail or Microsoft 365 in Connected Apps to sync folders, threads and attachments. This list stays empty rather than showing
              invented messages.
            </p>
            <Link to="/settings/apps" className="gx-btn gx-btn-primary gx-btn-sm mt-3">Open Connected Apps</Link>
          </Card>
          <Card>
            <CardHeader title="Recent email activity" subtitle="From campaigns, sequences and test sends" />
            <ul className="divide-y divide-line">
              {(data?.data ?? []).length === 0 ? <li className="px-4 py-4 text-[12px] text-muted">No email activity recorded yet.</li> : null}
              {(data?.data ?? []).map((item) => (
                <li key={item.id} className="px-4 py-2.5 text-[12px]">
                  <div>{item.summary}</div>
                  <div className="text-[10.5px] text-muted">{formatDateTime(item.created_at)}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- public pages */
export function PublicFormPage({ slug, orgId }: { slug: string; orgId?: string }) {
  const endpoint = orgId ? `/api/public/forms/${orgId}/${slug}` : `/api/public/forms/${slug}`
  const { data, loading, error } = useFetch<{ form: Row }>(endpoint)
  const [values, setValues] = useState<Row>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) return <PublicShell><Spinner label="Loading form" /></PublicShell>
  if (error || !data) return <PublicShell><p className="text-sm text-muted">This form is not published.</p></PublicShell>

  const fields = JSON.parse(String(data.form.fields ?? '[]')) as Row[]
  const hasConsentField = fields.some((field) => String(field.key ?? field.id ?? '') === 'consent' && field.type === 'checkbox')
  const effectiveOrgId = orgId ?? (data.form.org_id ? String(data.form.org_id) : undefined)
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const submitUrl = effectiveOrgId ? `/api/public/forms/${effectiveOrgId}/${slug}/submit` : `/api/public/forms/${slug}/submit`
      const response = await fetch(submitUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      })
      const payload: any = await response.json().catch(() => ({}))
      if (!response.ok) {
        const fieldErrors = payload?.error?.fields ?? {}
        setErrors(Object.keys(fieldErrors).length ? fieldErrors : { _: payload?.error?.message ?? 'Submission failed' })
        return
      }
      setDone(payload.message ?? 'Thanks!')
    } catch (err: any) {
      setErrors({ _: err?.message ?? 'Submission failed' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <PublicShell>
      {done ? (
        <div className="text-center">
          <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-good-soft text-good">✓</div>
          <h1 className="text-[18px] font-semibold">{done}</h1>
          <p className="mt-1 text-[12.5px] text-muted">A record was created in the workspace and the submission was stored.</p>
        </div>
      ) : (
        <>
          <h1 className="text-[20px] font-semibold">{data.form.name}</h1>
          <p className="mt-1 text-[12.5px] text-muted">Fields marked with * are required.</p>
          <form className="mt-4 space-y-3" onSubmit={submit}>
            {fields.map((field) => {
              const key = String(field.key ?? field.id ?? '')
              return (
                <label key={key || String(field.label)} className="block">
                  <span className="mb-1 block text-[12px] font-medium text-muted">
                    {field.label} {field.required ? <span className="text-danger">*</span> : null}
                  </span>
                  {field.type === 'textarea' ? (
                    <textarea required={Boolean(field.required)} className="gx-textarea" value={String(values[key] ?? '')} onChange={(event) => setValues({ ...values, [key]: event.target.value })} />
                  ) : field.type === 'select' ? (
                    <select required={Boolean(field.required)} className="gx-select" value={String(values[key] ?? '')} onChange={(event) => setValues({ ...values, [key]: event.target.value })}>
                      <option value="">Select…</option>
                      {(Array.isArray(field.options) ? field.options : []).map((option: string) => <option key={option}>{option}</option>)}
                    </select>
                  ) : field.type === 'checkbox' ? (
                    <input type="checkbox" required={Boolean(field.required)} className="size-4 accent-[var(--color-accent)]" checked={Boolean(values[key])} onChange={(event) => setValues({ ...values, [key]: event.target.checked })} />
                  ) : (
                    <input required={Boolean(field.required)} className="gx-input" type={String(field.type ?? 'text')} value={String(values[key] ?? '')} onChange={(event) => setValues({ ...values, [key]: event.target.value })} />
                  )}
                  {errors[key] ? <span className="mt-0.5 block text-[11px] text-danger">{errors[key]}</span> : null}
                </label>
              )
            })}
            {errors._ ? <p className="text-[12px] text-danger">{errors._}</p> : null}
            {data.form.consent_text ? hasConsentField ? (
              <p className="text-[10.5px] leading-snug text-faint">{String(data.form.consent_text)}</p>
            ) : (
              <label className="flex items-start gap-2 text-[10.5px] leading-snug text-faint">
                <input
                  type="checkbox"
                  className="mt-0.5 size-3.5 accent-[var(--color-accent)]"
                  checked={Boolean(values.consent)}
                  onChange={(event) => setValues({ ...values, consent: event.target.checked })}
                />
                <span>{String(data.form.consent_text)}</span>
              </label>
            ) : null}
            <Button variant="primary" type="submit" loading={busy} className="w-full">Submit</Button>
          </form>
        </>
      )}
    </PublicShell>
  )
}

export function PublicLandingPage({ slug, orgId }: { slug: string; orgId?: string }) {
  const endpoint = orgId ? `/api/public/pages/${orgId}/${slug}` : `/api/public/pages/${slug}`
  const { data, loading, error } = useFetch<{ page: Row; form: Row | null }>(endpoint)
  const [values, setValues] = useState<Row>({})
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (loading) return <PublicShell><Spinner label="Loading page" /></PublicShell>
  if (error || !data) return <PublicShell><p className="text-sm text-muted">This page is not published.</p></PublicShell>
  const rawHtml = String(data.page.html ?? '')
  if (rawHtml) {
    const css = `${String(data.page.css ?? '')}\n${String(data.page.css_custom ?? '')}`
    const doc = rawHtml.includes('</head>')
      ? rawHtml.replace('</head>', `<style>${css}</style></head>`)
      : `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${rawHtml}</body></html>`
    return (
      <iframe
        title={String(data.page.name ?? 'Landing page')}
        srcDoc={doc}
        className="fixed inset-0 h-screen w-screen border-0 bg-white"
      />
    )
  }
  const blocks = JSON.parse(String(data.page.blocks ?? '[]')) as Row[]

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!data.form) return
    setBusy(true)
    setErrorMessage(null)
    try {
      const formOrg = orgId ?? (data.page.org_id ? String(data.page.org_id) : undefined)
      const submitUrl = formOrg ? `/api/public/forms/${formOrg}/${data.form.slug}/submit` : `/api/public/forms/${data.form.slug}/submit`
      const response = await fetch(submitUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      })
      const payload: any = await response.json()
      if (!response.ok) throw new Error((payload as any)?.error?.message ?? 'Submission failed')
      setDone(true)
    } catch (err: any) {
      setErrorMessage(err?.message ?? 'Submission failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PublicShell>
      <div className="space-y-6">
        {blocks.map((block) => (
          <div key={String(block.id)}>
            {block.type === 'hero' ? (
              <div className="rounded-2xl bg-gradient-to-br from-accent-soft to-surface-2 p-6">
                <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{block.title}</h1>
                <p className="mt-2 text-[13.5px] text-muted">{block.subtitle}</p>
              </div>
            ) : null}
            {block.type === 'text' ? <p className="text-[13.5px] leading-relaxed text-muted">{block.body}</p> : null}
            {block.type === 'form' && data.form ? (
              done ? (
                <div className="rounded-xl bg-good-soft p-4 text-center text-[13px] text-good">Thanks — your details were saved.</div>
              ) : (
                <form className="space-y-2.5 rounded-xl border border-line p-4" onSubmit={submit}>
                  {(JSON.parse(String(data.form.fields ?? '[]')) as Row[]).map((field) => (
                    <label key={String(field.key)} className="block">
                      <span className="mb-1 block text-[11.5px] font-medium text-muted">{field.label}{field.required ? ' *' : ''}</span>
                      {field.type === 'textarea' ? (
                        <textarea className="gx-textarea" value={String(values[String(field.key)] ?? '')} onChange={(event) => setValues({ ...values, [String(field.key)]: event.target.value })} />
                      ) : field.type === 'checkbox' ? (
                        <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={Boolean(values[String(field.key)])} onChange={(event) => setValues({ ...values, [String(field.key)]: event.target.checked })} />
                      ) : (
                        <input className="gx-input" type={String(field.type ?? 'text')} value={String(values[String(field.key)] ?? '')} onChange={(event) => setValues({ ...values, [String(field.key)]: event.target.value })} />
                      )}
                    </label>
                  ))}
                  {errorMessage ? <p className="text-[11.5px] text-danger">{errorMessage}</p> : null}
                  <Button variant="primary" type="submit" loading={busy} className="w-full">Request a demo</Button>
                </form>
              )
            ) : null}
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-[10.5px] text-faint">Powered by GoFox CRM · submissions are stored in the tenant workspace.</p>
    </PublicShell>
  )
}

function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas px-4 py-10">
      <div className="mx-auto max-w-[560px] rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="mb-5 flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-white">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6c0 6 2 9 8 9V9c0-2 2-3 4-3h4" />
              <circle cx="18" cy="6" r="2" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="text-[13px] font-semibold">GoFox CRM</span>
        </div>
        {children}
      </div>
    </div>
  )
}

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="text-[46px] font-semibold text-faint">404</div>
      <h1 className="mt-1 text-[17px] font-semibold">This page does not exist</h1>
      <p className="mt-1 max-w-sm text-[12.5px] text-muted">The link may be out of date, or the record was removed. Nothing was changed.</p>
      <Button size="sm" variant="primary" className="mt-4" onClick={() => navigate('/')}>Back to home</Button>
    </div>
  )
}

export function ReportsSummary() {
  const { data } = useFetch<{ data: Row[] }>('/api/resources/reports')
  return (
    <Card>
      <CardHeader title="Saved reports" subtitle={`${data?.data.length ?? 0} saved views`} />
      <ul className="divide-y divide-line">
        {(data?.data ?? []).map((report) => (
          <li key={report.id} className="flex items-center justify-between px-4 py-2 text-[12.5px]">
            <span>{report.name}</span>
            <Badge>{report.domain}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function ReportKpis({ values }: { values: { label: string; value: number; currency?: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {values.map((item) => (
        <Kpi key={item.label} label={item.label} value={item.currency ? money(item.value, item.currency) : number(item.value)} />
      ))}
    </div>
  )
}
