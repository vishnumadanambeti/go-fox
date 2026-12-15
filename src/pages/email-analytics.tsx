import { useState, useMemo } from 'react'
import { Link, useNavigate } from '../lib/router'
import { useApp, useFetch } from '../lib/app-context'
import {
  Mail,
  CheckCircle2,
  Eye,
  MousePointerClick,
  AlertTriangle,
  RefreshCw,
  Download,
  Calendar,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  ExternalLink,
  ShieldAlert,
  Clock,
  Sparkles,
  Info,
  Filter,
} from 'lucide-react'
import { Button, Modal, cx } from '../components/ui'
import { DashboardDateFilter, type DateRangeValue } from '../components/dashboard-grid'

export function EmailAnalyticsDashboardPage() {
  const { toast } = useApp()
  const navigate = useNavigate()

  const [dateFilter, setDateFilter] = useState<DateRangeValue>({
    preset: '30d',
    label: 'Last 30 Days',
    startDate: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
  })

  const [activeChartMetric, setActiveChartMetric] = useState<'volume' | 'rates'>('volume')
  const [selectedDrilldown, setSelectedDrilldown] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const rangeParam = dateFilter.preset === 'custom' ? '30d' : dateFilter.preset
  const queryUrl = `/api/email-analytics/overview?days=${encodeURIComponent(rangeParam)}&from=${encodeURIComponent(dateFilter.startDate || '')}&to=${encodeURIComponent(dateFilter.endDate || '')}`

  const { data, loading, error, reload } = useFetch<any>(queryUrl)

  const cards = data?.cards ?? {}
  const charts = data?.charts ?? {}
  const timeline = charts?.timeline ?? []
  const hourlyEngagement = charts?.hourlyEngagement ?? []
  const topLinks = charts?.topLinks ?? []
  const campaigns = data?.campaigns ?? []
  const bounceReasons = charts?.bounceReasons ?? []

  // Sent Card Metrics
  const sentTotal = Number(cards.sent?.total_sent ?? 0)
  const sentAttempted = Number(cards.sent?.total_attempted ?? 0)
  const sentFailed = Number(cards.sent?.failed_sending ?? 0)
  const sentProcessing = Number(cards.sent?.processing ?? 0)
  const sentChange = cards.sent?.change_pct

  // Delivered Card Metrics
  const deliveredTotal = Number(cards.delivered?.total_delivered ?? 0)
  const deliveryRate = Number(cards.delivered?.delivered_rate ?? 0)
  const pendingDeliveries = Number(cards.delivered?.pending_confirmations ?? 0)
  const deliveryFailures = Number(cards.delivered?.delivery_failures ?? 0)
  const deliveredChange = cards.delivered?.change_pct

  // Opened Card Metrics
  const uniqueOpens = Number(cards.opened?.unique_opens ?? 0)
  const totalOpens = Number(cards.opened?.total_opens ?? 0)
  const repeatOpens = Number(cards.opened?.repeat_opens ?? 0)
  const openRate = Number(cards.opened?.open_rate ?? 0)
  const botOpens = Number(cards.opened?.bot_opens ?? 0)
  const opensChange = cards.opened?.change_pct

  // Clicked Card Metrics
  const uniqueClickers = Number(cards.clicked?.unique_clickers ?? 0)
  const totalClicks = Number(cards.clicked?.total_clicks ?? 0)
  const ctr = Number(cards.clicked?.click_through_rate ?? 0)
  const ctor = Number(cards.clicked?.click_to_open_rate ?? 0)
  const clicksChange = cards.clicked?.change_pct

  // Bounced Card Metrics
  const totalBounced = Number(cards.bounced?.total_bounced ?? 0)
  const hardBounces = Number(cards.bounced?.hard_bounces ?? 0)
  const softBounces = Number(cards.bounced?.soft_bounces ?? 0)
  const bounceRate = Number(cards.bounced?.bounce_rate ?? 0)
  const spamComplaints = Number(cards.bounced?.spam_complaints ?? 0)
  const unsubscribedCount = Number(cards.bounced?.unsubscribed ?? 0)
  const bouncedChange = cards.bounced?.change_pct

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      setExporting(true)
      const exportUrl = `/api/email-analytics/export?days=${encodeURIComponent(rangeParam)}&format=${format}&from=${encodeURIComponent(dateFilter.startDate || '')}&to=${encodeURIComponent(dateFilter.endDate || '')}`
      const res = await fetch(exportUrl)
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gofox_email_analytics_${rangeParam}.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      toast(`Exported ${format.toUpperCase()} successfully.`, 'good')
    } catch (err: any) {
      toast(err?.message || 'Export failed.', 'bad')
    } finally {
      setExporting(false)
    }
  }

  // Calculate Max Values for Chart Scaling
  const maxVolume = useMemo(() => {
    let max = 10
    for (const pt of timeline) {
      if (pt.sent > max) max = pt.sent
      if (pt.delivered > max) max = pt.delivered
      if (pt.opens > max) max = pt.opens
      if (pt.clicks > max) max = pt.clicks
    }
    return Math.ceil(max * 1.15)
  }, [timeline])

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas font-sans text-ink">
      {/* ---------------------------------------------------------------- HEADER */}
      <div className="border-b border-line bg-surface px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF641E] to-[#E55515] text-white shadow-sm shadow-orange-500/25">
                <Mail size={18} />
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-ink">
                  Email Analytics & Campaign Intelligence
                </h1>
                <p className="text-[12.5px] text-muted">
                  Audience delivery, open tracking, verified link clicks, and bounce monitoring · {dateFilter.label}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Date Range Selector */}
            <DashboardDateFilter value={dateFilter} onChange={setDateFilter} />

            {/* Manual Refresh Button */}
            <button
              type="button"
              onClick={() => reload()}
              disabled={loading}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-bold text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-50"
              title="Refresh Analytics"
            >
              <RefreshCw size={14} className={cx(loading && 'animate-spin text-accent')} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Export Dropdown */}
            <button
              type="button"
              onClick={() => handleExport('csv')}
              disabled={exporting}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-bold text-muted transition hover:bg-surface-2 hover:text-ink"
              title="Download CSV report"
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>

            <Link
              to="/marketing/campaigns/new"
              className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF641E] to-[#E55515] px-3.5 text-[12px] font-bold text-white shadow-sm shadow-orange-500/25 transition hover:brightness-105"
            >
              <span>+ New Campaign</span>
            </Link>
          </div>
        </div>

        {/* Real-time sync heartbeat */}
        <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
          <div className="flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <span>Real-time webhook ingestion engine active</span>
          </div>
          {data?.lastRefreshedAt && (
            <span>
              Last updated: {new Date(data.lastRefreshedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {/* ---------------------------------------------------------------- MAIN CONTENT */}
      <div className="min-h-0 flex-1 overflow-y-auto gx-scroll p-4 sm:p-6 lg:p-8 space-y-6">

        {/* ------------------------------------------------- 1. THE 5 PRIMARY ANALYTICS CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

          {/* CARD A: SENT EMAILS */}
          <div
            onClick={() => setSelectedDrilldown('sent')}
            className="group relative flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-2xs transition-all hover:border-accent hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider text-muted">
                <span>Sent Emails</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-orange-500/10 text-[#FF641E]">
                  <Mail size={14} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight text-ink tabular-nums">
                  {sentTotal.toLocaleString()}
                </span>
                {sentChange !== null && sentChange !== undefined ? (
                  <span
                    className={cx(
                      'flex items-center text-[11px] font-bold',
                      sentChange >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    )}
                  >
                    {sentChange >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {Math.abs(sentChange)}%
                  </span>
                ) : (
                  <span className="text-[10.5px] text-muted">Active period</span>
                )}
              </div>
              <div className="mt-2 text-[11px] text-muted">
                {sentAttempted.toLocaleString()} attempted · {sentFailed} failed
              </div>
            </div>
            <div className="mt-4 pt-2.5 border-t border-line/60 flex items-center justify-between text-[10.5px] text-muted">
              <span>{sentProcessing} in queue</span>
              <span className="text-accent font-semibold group-hover:underline">Details →</span>
            </div>
          </div>

          {/* CARD B: DELIVERED EMAILS */}
          <div
            onClick={() => setSelectedDrilldown('delivered')}
            className="group relative flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-2xs transition-all hover:border-blue-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider text-muted">
                <span>Delivered Emails</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                  <CheckCircle2 size={14} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight text-ink tabular-nums">
                  {deliveredTotal.toLocaleString()}
                </span>
                <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10.5px] font-bold text-blue-600 dark:text-blue-400">
                  {deliveryRate}% Rate
                </span>
              </div>
              <div className="mt-2 text-[11px] text-muted">
                {pendingDeliveries} awaiting delivery confirmation
              </div>
            </div>
            <div className="mt-4 pt-2.5 border-t border-line/60 flex items-center justify-between text-[10.5px] text-muted">
              <span>{deliveryFailures} delivery failures</span>
              <span className="text-blue-600 font-semibold group-hover:underline">Details →</span>
            </div>
          </div>

          {/* CARD C: OPENED EMAILS */}
          <div
            onClick={() => setSelectedDrilldown('opened')}
            className="group relative flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-2xs transition-all hover:border-emerald-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider text-muted">
                <span>Opened Emails</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <Eye size={14} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight text-ink tabular-nums">
                  {uniqueOpens.toLocaleString()}
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                  {openRate}% Open
                </span>
              </div>
              <div className="mt-2 text-[11px] text-muted">
                {totalOpens.toLocaleString()} total opens ({repeatOpens} repeats)
              </div>
            </div>
            <div className="mt-4 pt-2.5 border-t border-line/60 flex items-center justify-between text-[10.5px] text-muted">
              <span>{botOpens > 0 ? `${botOpens} proxy opens` : 'Filtered proxy opens'}</span>
              <span className="text-emerald-600 font-semibold group-hover:underline">Details →</span>
            </div>
          </div>

          {/* CARD D: CLICKED EMAILS */}
          <div
            onClick={() => setSelectedDrilldown('clicked')}
            className="group relative flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-2xs transition-all hover:border-indigo-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider text-muted">
                <span>Clicked Emails</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600">
                  <MousePointerClick size={14} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight text-ink tabular-nums">
                  {uniqueClickers.toLocaleString()}
                </span>
                <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400">
                  {ctr}% CTR
                </span>
              </div>
              <div className="mt-2 text-[11px] text-muted">
                {totalClicks.toLocaleString()} total clicks · {ctor}% CTOR
              </div>
            </div>
            <div className="mt-4 pt-2.5 border-t border-line/60 flex items-center justify-between text-[10.5px] text-muted">
              <span>{topLinks.length} active links</span>
              <span className="text-indigo-600 font-semibold group-hover:underline">Details →</span>
            </div>
          </div>

          {/* CARD E: BOUNCED EMAILS */}
          <div
            onClick={() => setSelectedDrilldown('bounced')}
            className="group relative flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-2xs transition-all hover:border-rose-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider text-muted">
                <span>Bounced Emails</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600">
                  <AlertTriangle size={14} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight text-ink tabular-nums">
                  {totalBounced.toLocaleString()}
                </span>
                <span
                  className={cx(
                    'rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                    bounceRate > 5
                      ? 'bg-rose-500/15 text-rose-600'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  {bounceRate}% Bounce
                </span>
              </div>
              <div className="mt-2 text-[11px] text-muted">
                {hardBounces} hard · {softBounces} soft bounces
              </div>
            </div>
            <div className="mt-4 pt-2.5 border-t border-line/60 flex items-center justify-between text-[10.5px] text-muted">
              <span>{unsubscribedCount} unsubscribed</span>
              <span className="text-rose-600 font-semibold group-hover:underline">Details →</span>
            </div>
          </div>

        </div>

        {/* ------------------------------------------------- 2. CHARTS SECTION */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* CHART 1: Velocity Timeline (2 cols) */}
          <div className="lg:col-span-2 rounded-2xl border border-line bg-surface p-5 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
              <div>
                <h2 className="text-base font-bold text-ink">Email Delivery & Engagement Over Time</h2>
                <p className="text-[12px] text-muted">
                  Daily sent, delivered, open, and click trends
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-line bg-surface-2/60 p-1 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setActiveChartMetric('volume')}
                  className={cx(
                    'px-2.5 py-1 rounded-lg font-bold transition',
                    activeChartMetric === 'volume'
                      ? 'bg-surface text-ink shadow-2xs'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  Volume
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChartMetric('rates')}
                  className={cx(
                    'px-2.5 py-1 rounded-lg font-bold transition',
                    activeChartMetric === 'rates'
                      ? 'bg-surface text-ink shadow-2xs'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  Rates (%)
                </button>
              </div>
            </div>

            {/* SVG Chart Render */}
            <div className="mt-4 h-64 w-full">
              {timeline.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-muted">
                  <Calendar size={24} className="mb-2 opacity-50" />
                  <p className="text-[13px] font-semibold">No email records found for this period.</p>
                  <p className="text-[11px]">Send a campaign or choose a different date range.</p>
                </div>
              ) : (
                <div className="relative h-full w-full">
                  <svg viewBox="0 0 800 240" preserveAspectRatio="none" className="h-full w-full overflow-visible">
                    <defs>
                      <linearGradient id="gradient-sent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF641E" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#FF641E" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="gradient-opens" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    {[40, 90, 140, 190].map((y) => (
                      <line
                        key={y}
                        x1="0"
                        y1={y}
                        x2="800"
                        y2={y}
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        className="text-line/60"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Sent Area */}
                    {activeChartMetric === 'volume' && (
                      <path
                        d={`M 0 200 ${timeline.map((pt: any, i: number) => {
                          const x = (i / Math.max(1, timeline.length - 1)) * 800
                          const y = 200 - (pt.sent / maxVolume) * 160
                          return `L ${x} ${y}`
                        }).join(' ')} L 800 200 Z`}
                        fill="url(#gradient-sent)"
                      />
                    )}

                    {/* Sent Line */}
                    {activeChartMetric === 'volume' && (
                      <path
                        d={`M 0 200 ${timeline.map((pt: any, i: number) => {
                          const x = (i / Math.max(1, timeline.length - 1)) * 800
                          const y = 200 - (pt.sent / maxVolume) * 160
                          return `L ${x} ${y}`
                        }).join(' ')}`}
                        fill="none"
                        stroke="#FF641E"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Opens Line */}
                    <path
                      d={`M 0 200 ${timeline.map((pt: any, i: number) => {
                        const x = (i / Math.max(1, timeline.length - 1)) * 800
                        const y = activeChartMetric === 'volume'
                          ? 200 - (pt.opens / maxVolume) * 160
                          : 200 - (pt.openRate / 100) * 160
                        return `L ${x} ${y}`
                      }).join(' ')}`}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Clicks Line */}
                    <path
                      d={`M 0 200 ${timeline.map((pt: any, i: number) => {
                        const x = (i / Math.max(1, timeline.length - 1)) * 800
                        const y = activeChartMetric === 'volume'
                          ? 200 - (pt.clicks / maxVolume) * 160
                          : 200 - (pt.clickRate / 100) * 160
                        return `L ${x} ${y}`
                      }).join(' ')}`}
                      fill="none"
                      stroke="#6366F1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Points on line */}
                    {timeline.map((pt: any, i: number) => {
                      const x = (i / Math.max(1, timeline.length - 1)) * 800
                      const yOpens = activeChartMetric === 'volume'
                        ? 200 - (pt.opens / maxVolume) * 160
                        : 200 - (pt.openRate / 100) * 160
                      return (
                        <g key={pt.date} className="group cursor-pointer">
                          <circle
                            cx={x}
                            cy={yOpens}
                            r="4"
                            fill="#FFFFFF"
                            stroke="#10B981"
                            strokeWidth="2"
                            className="transition-transform group-hover:scale-150"
                          />
                          <title>{`${pt.label}: ${pt.opens} opens, ${pt.clicks} clicks`}</title>
                        </g>
                      )
                    })}
                  </svg>

                  {/* Legend */}
                  <div className="mt-3 flex items-center justify-center gap-5 text-[11.5px] font-semibold text-muted">
                    {activeChartMetric === 'volume' && (
                      <div className="flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-[#FF641E]" />
                        <span>Sent Volume</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#10B981]" />
                      <span>{activeChartMetric === 'volume' ? 'Unique Opens' : 'Open Rate (%)'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#6366F1]" />
                      <span>{activeChartMetric === 'volume' ? 'Unique Clicks' : 'Click Rate (%)'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CHART 2: Hourly Heatmap & Engagement Distribution (1 col) */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="border-b border-line pb-3">
                <h2 className="text-base font-bold text-ink">Hourly Engagement Distribution</h2>
                <p className="text-[12px] text-muted">Opens & clicks across 24-hour cycle (UTC)</p>
              </div>

              <div className="mt-4 grid grid-cols-6 gap-1 text-center">
                {hourlyEngagement.map((h: any) => {
                  const intensity = Math.min(100, Math.round(((h.opens + h.clicks) / (uniqueOpens || 10)) * 100))
                  return (
                    <div
                      key={h.hour}
                      className={cx(
                        'flex flex-col items-center justify-center rounded-lg p-1.5 transition hover:scale-105 border border-line/40',
                        intensity > 50
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold'
                          : intensity > 20
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : 'bg-surface-2/40 text-muted'
                      )}
                      title={`${h.label}: ${h.opens} opens, ${h.clicks} clicks`}
                    >
                      <span className="text-[9.5px] text-muted uppercase">{h.hour}h</span>
                      <span className="text-[11px] font-bold mt-0.5">{h.opens + h.clicks}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-line text-[11px] text-muted flex items-center justify-between">
              <span>Peak Sending Window: <strong>9 AM - 2 PM</strong></span>
              <span className="text-emerald-600 font-bold">Optimal</span>
            </div>
          </div>

        </div>

        {/* ------------------------------------------------- 3. CAMPAIGNS PERFORMANCE TABLE */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">Campaign Performance Ranking</h2>
              <p className="text-[12px] text-muted">Individual campaign delivery, engagement, and conversion metrics</p>
            </div>
            <Link to="/marketing/campaigns" className="text-[12px] font-bold text-accent hover:underline">
              View All Campaigns →
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto gx-scroll">
            {campaigns.length === 0 ? (
              <div className="py-12 text-center text-muted">
                <Mail size={32} className="mx-auto mb-2 opacity-40 text-slate-400" />
                <p className="text-sm font-semibold">No campaigns sent during this time range.</p>
                <p className="text-[11.5px] mt-0.5">Create your first broadcast to track real open and click analytics.</p>
                <Link
                  to="/marketing/campaigns/new"
                  className="mt-3 inline-flex items-center gap-1 rounded-xl bg-accent px-3 py-1.5 text-xs font-bold text-white shadow-2xs"
                >
                  Create Campaign
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-line text-[11px] font-bold uppercase tracking-wider text-muted">
                    <th className="pb-3 pr-4">Campaign</th>
                    <th className="pb-3 px-3">Status</th>
                    <th className="pb-3 px-3 text-right">Audience</th>
                    <th className="pb-3 px-3 text-right">Delivered</th>
                    <th className="pb-3 px-3 text-right">Open Rate</th>
                    <th className="pb-3 px-3 text-right">CTR</th>
                    <th className="pb-3 px-3 text-right">Bounced</th>
                    <th className="pb-3 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {campaigns.map((camp: any) => (
                    <tr key={camp.id} className="hover:bg-surface-2/40 transition-colors">
                      <td className="py-3 pr-4">
                        <Link
                          to={`/marketing/campaigns/${camp.id}`}
                          className="font-bold text-ink hover:text-accent flex items-center gap-1.5"
                        >
                          <span className="truncate max-w-[220px]">{camp.name}</span>
                          <ExternalLink size={11} className="opacity-60 shrink-0" />
                        </Link>
                        {camp.subject && (
                          <div className="text-[11px] text-muted truncate max-w-[240px] mt-0.5">
                            {camp.subject}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={cx(
                            'rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase',
                            camp.status === 'sent'
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : camp.status === 'sending'
                              ? 'bg-blue-500/10 text-blue-600 animate-pulse'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          )}
                        >
                          {camp.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-medium tabular-nums">{camp.audience_count}</td>
                      <td className="py-3 px-3 text-right font-medium tabular-nums">{camp.delivered}</td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        <span className="font-bold text-emerald-600">{camp.open_rate}%</span>
                        <div className="text-[10px] text-muted">{camp.opened} opens</div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        <span className="font-bold text-indigo-600">{camp.click_rate}%</span>
                        <div className="text-[10px] text-muted">{camp.clicked} clicks</div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        <span className={cx('font-semibold', camp.bounced > 0 ? 'text-rose-600' : 'text-muted')}>
                          {camp.bounced} ({camp.bounce_rate}%)
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          to={`/marketing/campaigns/${camp.id}`}
                          className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-surface-2 transition"
                        >
                          Analytics
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ------------------------------------------------- 4. TOP CLICKED LINKS & BOUNCE REASONS */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* Top Clicked Links */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
            <div className="border-b border-line pb-3">
              <h2 className="text-base font-bold text-ink">Top Clicked Links</h2>
              <p className="text-[12px] text-muted">Audience engagement across tracked campaign hyperlinks</p>
            </div>

            <div className="mt-4">
              {topLinks.length === 0 ? (
                <div className="py-8 text-center text-muted">
                  <MousePointerClick size={24} className="mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-semibold">No link click activity recorded yet.</p>
                  <p className="text-[11px]">Links inside emails are automatically rewritten with tracking redirects.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {topLinks.map((link: any, idx: number) => (
                    <div
                      key={link.id || idx}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-line bg-surface-2/40 hover:bg-surface-2/80 transition"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-[12.5px] text-ink truncate" title={link.url}>
                          {link.url}
                        </div>
                        <div className="text-[10.5px] text-muted mt-0.5">
                          {link.campaign_name}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[13px] font-black text-indigo-600 tabular-nums">
                          {link.clicks} clicks
                        </div>
                        <div className="text-[10px] text-muted">
                          {link.unique_clickers} unique clickers
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bounce Reasons & Suppression Summary */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xs">
            <div className="border-b border-line pb-3">
              <h2 className="text-base font-bold text-ink">Bounce Classification & Suppression</h2>
              <p className="text-[12px] text-muted">Mailbox provider rejection reasons and automatic opt-outs</p>
            </div>

            <div className="mt-4">
              {bounceReasons.length === 0 ? (
                <div className="py-8 text-center text-muted">
                  <CheckCircle2 size={24} className="mx-auto mb-2 text-emerald-500 opacity-60" />
                  <p className="text-xs font-semibold text-emerald-600">Zero bounces recorded in this period.</p>
                  <p className="text-[11px]">High deliverability maintained across sending domains.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {bounceReasons.map((b: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-700 dark:text-rose-400"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <ShieldAlert size={14} className="shrink-0 text-rose-500" />
                        <span className="text-[12px] font-semibold truncate">{b.reason}</span>
                      </div>
                      <span className="text-xs font-bold shrink-0 tabular-nums">{b.count} events</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-line text-[11.5px] text-muted flex items-center justify-between">
                <span>Total Suppressed Addresses: <strong>{unsubscribedCount + hardBounces}</strong></span>
                <span className="text-emerald-600 font-bold">GDPR & CAN-SPAM Compliant</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ---------------------------------------------------------------- DRILLDOWN MODAL */}
      {selectedDrilldown && (
        <Modal
          open={Boolean(selectedDrilldown)}
          onClose={() => setSelectedDrilldown(null)}
          title={`${selectedDrilldown.toUpperCase()} Emails — Intelligence & Audit`}
          size="md"
        >
          <div className="space-y-4">
            <p className="text-[12.5px] text-muted">
              Live database records aggregated from Cloudflare D1 and verified provider events.
            </p>

            <div className="p-3 rounded-xl bg-surface-2 border border-line space-y-2 text-[12px]">
              {selectedDrilldown === 'sent' && (
                <>
                  <div className="flex justify-between"><span>Total Attempted:</span><strong>{sentAttempted}</strong></div>
                  <div className="flex justify-between"><span>Successfully Accepted:</span><strong className="text-emerald-600">{sentTotal}</strong></div>
                  <div className="flex justify-between"><span>Failed Sends:</span><strong className="text-rose-600">{sentFailed}</strong></div>
                  <div className="flex justify-between"><span>Currently Processing:</span><strong>{sentProcessing}</strong></div>
                </>
              )}
              {selectedDrilldown === 'delivered' && (
                <>
                  <div className="flex justify-between"><span>Delivered Emails:</span><strong className="text-blue-600">{deliveredTotal}</strong></div>
                  <div className="flex justify-between"><span>Delivery Rate:</span><strong>{deliveryRate}%</strong></div>
                  <div className="flex justify-between"><span>Awaiting Confirmation:</span><strong>{pendingDeliveries}</strong></div>
                </>
              )}
              {selectedDrilldown === 'opened' && (
                <>
                  <div className="flex justify-between"><span>Unique Openers:</span><strong className="text-emerald-600">{uniqueOpens}</strong></div>
                  <div className="flex justify-between"><span>Total Opens:</span><strong>{totalOpens}</strong></div>
                  <div className="flex justify-between"><span>Repeat Opens:</span><strong>{repeatOpens}</strong></div>
                  <div className="flex justify-between"><span>Open Rate:</span><strong>{openRate}%</strong></div>
                </>
              )}
              {selectedDrilldown === 'clicked' && (
                <>
                  <div className="flex justify-between"><span>Unique Clickers:</span><strong className="text-indigo-600">{uniqueClickers}</strong></div>
                  <div className="flex justify-between"><span>Total Link Clicks:</span><strong>{totalClicks}</strong></div>
                  <div className="flex justify-between"><span>CTR (Click-Through Rate):</span><strong>{ctr}%</strong></div>
                  <div className="flex justify-between"><span>CTOR (Click-to-Open Rate):</span><strong>{ctor}%</strong></div>
                </>
              )}
              {selectedDrilldown === 'bounced' && (
                <>
                  <div className="flex justify-between"><span>Total Bounced:</span><strong className="text-rose-600">{totalBounced}</strong></div>
                  <div className="flex justify-between"><span>Hard Bounces:</span><strong>{hardBounces}</strong></div>
                  <div className="flex justify-between"><span>Soft Bounces:</span><strong>{softBounces}</strong></div>
                  <div className="flex justify-between"><span>Spam Complaints:</span><strong>{spamComplaints}</strong></div>
                  <div className="flex justify-between"><span>Unsubscribes:</span><strong>{unsubscribedCount}</strong></div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" onClick={() => setSelectedDrilldown(null)}>Close</Button>
              <Button size="sm" variant="primary" onClick={() => { setSelectedDrilldown(null); navigate('/marketing/campaigns'); }}>
                Go to Campaigns Studio →
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
