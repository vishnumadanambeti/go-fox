import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Archive,
  ArrowLeft,
  BarChart2,
  Bold,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FileText,
  Italic,
  List,
  ListOrdered,
  Mail,
  Maximize2,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Rss,
  Search,
  Send,
  Shield,
  SlidersHorizontal,
  Split,
  Trash2,
  Underline,
  Zap,
} from 'lucide-react'
import { del, patch, post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { formatDate, formatDateTime } from '../lib/format'
import {
  ConfirmDialog,
  ErrorState,
  Modal,
  Spinner,
  TableSkeleton,
  cx,
} from '../components/ui'

function dateTimeInZone(value: string, timeZone: string): Date | null {
  const [datePart, timePart] = value.split('T')
  if (!datePart || !timePart) return null
  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, minute] = timePart.split(':').map(Number)
  const wanted = Date.UTC(year, month - 1, day, hour, minute)
  let timestamp = wanted
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(new Date(timestamp))
      const part = (type: string) => Number(parts.find((item) => item.type === type)?.value)
      const represented = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'))
      timestamp += wanted - represented
    }
    const result = new Date(timestamp)
    const check = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(result)
    const part = (type: string) => Number(check.find((item) => item.type === type)?.value)
    if (part('year') !== year || part('month') !== month || part('day') !== day || part('hour') !== hour || part('minute') !== minute) return null
    return result
  } catch {
    return null
  }
}

function dateTimeInputInZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`
}

/* =========================================================================
   1. CAMPAIGNS HUB PAGE (Screenshots 1, 2, 11, 12)
   ========================================================================= */

export function CampaignsPage() {
  const { me, toast } = useApp()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'archived' | 'trash'>('active')
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState<'today' | 'all'>('all')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [sortField, setSortField] = useState<'created_at' | 'name'>('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  // Create Campaign Modal state (Screenshot 2)
  const [newChannel, setNewChannel] = useState<'email' | 'sms' | 'whatsapp'>('email')
  const [newType, setNewType] = useState<'regular' | 'ab' | 'rss'>('regular')
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState('Marketing')
  const [creating, setCreating] = useState(false)

  const campaignListParams = new URLSearchParams({
    page: String(page),
    limit: '25',
    sort: sortField,
    dir: sortDir,
    q: search,
    lifecycle: activeTab,
    date_preset: dateFilter,
  })
  if (activeTab === 'trash') campaignListParams.set('trash', '1')
  const { data, loading, error, reload } = useFetch<{ data: Row[]; total: number; page: number; limit: number }>(
    `/api/resources/campaigns?${campaignListParams.toString()}`,
  )
  const summary = useFetch<{ total_campaigns: number; total_attempted: number; total_opened: number; total_completed: number }>('/api/campaigns/summary')

  const campaigns = data?.data ?? []
  const listTotal = Number(data?.total ?? 0)
  const listLimit = Number(data?.limit ?? 25)
  const listPageCount = Math.max(1, Math.ceil(listTotal / listLimit))

  // Aggregate metrics for top cards (Screenshot 1 & 12)
  const totalCampaigns = Number(summary.data?.total_campaigns ?? 0)
  const totalSent = Number(summary.data?.total_attempted ?? 0)
  const totalOpened = Number(summary.data?.total_opened ?? 0)
  const totalCompleted = Number(summary.data?.total_completed ?? 0)
  const filteredCampaigns = campaigns

  const handleCreateSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!newName.trim()) {
      toast('Please enter a campaign name.', 'bad')
      return
    }
    setCreating(true)
    try {
      const payload: Row = {
        name: newName.trim(),
        channel: newChannel,
        type: newType === 'regular' ? 'broadcast' : newType,
        category: newCategory,
        sender: me?.email ? `${me?.name || me.email} <${me.email}>` : (me?.name || ''),
        subject: '',
        content: '',
        status: 'draft',
      }
      const res = await post<{ record: Row }>('/api/resources/campaigns', payload)
      toast('Campaign draft created.', 'good')
      setCreateModalOpen(false)
      setNewName('')
      navigate(`/marketing/campaigns/${res.record.id}/wizard?step=1`)
    } catch (err: any) {
      toast(err?.message ?? 'Failed to create campaign.', 'bad')
    } finally {
      setCreating(false)
    }
  }

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const handleStatusChange = async (id: string, status: 'draft' | 'archived') => {
    try {
      await post(`/api/campaigns/${id}/status`, { status })
      toast(status === 'archived' ? 'Campaign archived.' : 'Campaign restored to drafts.', 'good')
      setSelectedIds(new Set())
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not update campaign status.', 'bad')
    }
  }

  const handleRestoreTrash = async (id: string) => {
    try {
      await post(`/api/resources/campaigns/${id}/restore`, {})
      toast('Campaign restored from trash.', 'good')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not restore campaign.', 'bad')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await del(`/api/resources/campaigns/${id}`)
      toast('Campaign deleted successfully.', 'good')
      setDeletingId(null)
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to delete campaign.', 'bad')
    }
  }

  const handleBulkDelete = async () => {
    if (!selectedIds.size) return
    try {
      await post('/api/resources/campaigns/bulk', { action: 'delete', ids: Array.from(selectedIds) })
      toast(`${selectedIds.size} campaign(s) deleted.`, 'good')
      setSelectedIds(new Set())
      setBulkDeleting(false)
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to delete campaigns.', 'bad')
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface font-sans text-ink">
      {/* Top Breadcrumb & Title */}
      <div className="border-b border-line bg-surface px-6 py-4">
        <div className="flex items-center gap-2 text-[12px] text-muted">
          <Link to="/" className="hover:text-accent">Home</Link>
          <span>›</span>
          <span className="font-medium text-ink">Campaigns</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] font-bold tracking-tight text-ink">Campaigns</h1>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {listTotal}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => reload()}
              className="flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 hover:text-ink transition-colors"
              title="Refresh"
            >
              <RefreshCw size={14} />
            </button>
            <button
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen?.()
                } else {
                  document.exitFullscreen?.()
                }
              }}
              className="flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 hover:text-ink transition-colors"
              title="Toggle Fullscreen"
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto gx-scroll p-6">
        {/* Top 4 KPI Metrics Cards (Screenshots 1 & 12) */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {/* Card 1: Campaigns */}
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:shadow-md">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent">
              <Mail size={22} />
            </div>
            <div>
              <div className="text-[12px] font-medium text-muted">Campaigns</div>
              <div className="text-[22px] font-bold text-ink">{totalCampaigns}</div>
            </div>
          </div>

          {/* Card 2: Sent */}
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:shadow-md">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
              <Send size={20} />
            </div>
            <div>
              <div className="text-[12px] font-medium text-muted">Attempted</div>
              <div className="text-[22px] font-bold text-ink">{totalSent}</div>
            </div>
          </div>

          {/* Card 3: Opened */}
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:shadow-md">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
              <Eye size={22} />
            </div>
            <div>
              <div className="text-[12px] font-medium text-muted">Opened</div>
              <div className="text-[22px] font-bold text-ink">{totalOpened}</div>
            </div>
          </div>

          {/* Card 4: Completed */}
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:shadow-md">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <div className="text-[12px] font-medium text-muted">Completed</div>
              <div className="text-[22px] font-bold text-ink">{totalCompleted}</div>
            </div>
          </div>
        </div>

        {/* Tab Navigation (Screenshots 1 & 12) */}
        <div className="mt-6 flex border-b border-line text-[13px]">
          {(['active', 'completed', 'archived', 'trash'] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setActiveTab(t); setPage(1); setSelectedIds(new Set()) }}
              className={cx(
                'relative pb-3 pt-1 px-4 font-medium transition-colors capitalize',
                activeTab === t
                  ? 'border-b-2 border-accent font-semibold text-accent dark:text-accent'
                  : 'text-muted hover:text-ink',
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Toolbar: Search, Sort, Date, Filter, Create (Screenshots 1 & 12) */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[220px] max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                placeholder="Search campaigns"
                value={search}
                aria-label="Search campaign names, subjects, and categories"
                onChange={(e) => { setSearch(e.target.value); setPage(1); setSelectedIds(new Set()) }}
                className="w-full rounded-lg border border-line bg-surface py-1.5 pl-8 pr-3 text-[12.5px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            {/* Sort Dropdown */}
            <button
              onClick={() => {
                setSortField((f: 'created_at' | 'name') => (f === 'created_at' ? 'name' : 'created_at'))
                setSortDir((d: 'asc' | 'desc') => (d === 'desc' ? 'asc' : 'desc'))
                setPage(1)
                setSelectedIds(new Set())
              }}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] text-muted hover:bg-surface-2 hover:text-ink"
            >
              <SlidersHorizontal size={13} />
              <span>{sortField === 'created_at' ? 'Date' : 'Name'} · {sortDir === 'asc' ? 'Ascending' : 'Descending'}</span>
              <ChevronDown size={13} />
            </button>

            {/* Date Selector Pill */}
            <button
              onClick={() => { setDateFilter((d) => (d === 'today' ? 'all' : 'today')); setPage(1); setSelectedIds(new Set()) }}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] text-muted hover:bg-surface-2 hover:text-ink"
            >
              <span>{dateFilter === 'today' ? 'Today (UTC)' : 'All time'}</span>
              <ChevronDown size={13} />
            </button>

          </div>

          {/* Right Orange Create Campaign Button */}
          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-accent-hover active:scale-[0.98] transition"
          >
            <Plus size={15} />
            <span>Create campaign</span>
          </button>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.size > 0 && activeTab !== 'trash' ? (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-[12.5px]">
            <span className="font-semibold text-accent-hover dark:text-accent">
              {selectedIds.size} campaign{selectedIds.size === 1 ? '' : 's'} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="px-2.5 py-1 text-xs text-muted hover:text-ink font-medium"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setBulkDeleting(true)}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition"
              >
                <Trash2 size={12} />
                <span>Delete Selected</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Content Area: Table vs Empty State */}
        <div className="mt-4">
          {loading ? (
            <TableSkeleton />
          ) : error ? (
            <ErrorState message={error.message} onRetry={reload} />
          ) : filteredCampaigns.length === 0 ? (
            /* EXACT Empty State from Screenshot 1 & 11 */
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-6 py-20 text-center">
              {/* Concentric rings graphic */}
              <div className="relative mb-5 flex size-36 items-center justify-center rounded-full bg-accent-soft/50 dark:bg-accent-hover/20">
                <div className="flex size-24 items-center justify-center rounded-full bg-accent-soft/60 dark:bg-accent-hover/30">
                  <div className="flex size-14 items-center justify-center rounded-full bg-white dark:bg-slate-800 shadow-sm border border-accent-soft/50">
                    <Megaphone size={24} className="text-accent" />
                  </div>
                </div>
                {/* Green check badge at top left */}
                <div className="absolute left-2 top-2 flex size-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                  <Check size={13} />
                </div>
                {/* Accent envelope badge at bottom right */}
                <div className="absolute bottom-2 right-2 flex size-6 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                  <Mail size={12} />
                </div>
              </div>

              <h2 className="text-[17px] font-bold text-ink">
                {search.trim() ? 'No campaigns match this search' : dateFilter === 'today' ? 'No campaigns created today' : activeTab === 'active' ? 'No active campaigns' : `No ${activeTab} campaigns`}
              </h2>
              <p className="mt-1 text-[13px] text-muted">
                {totalCampaigns === 0 ? 'Create a draft to start planning an email campaign.' : 'Clear the search or date filter to view campaigns.'}
              </p>
              <button
                onClick={() => {
                  if (totalCampaigns === 0) setCreateModalOpen(true)
                  else { setSearch(''); setDateFilter('all'); setActiveTab('active'); setPage(1) }
                }}
                className="mt-5 flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-accent-hover transition"
              >
                {totalCampaigns === 0 ? <><Plus size={14} /> Create your first campaign</> : 'Show active campaigns'}
              </button>
            </div>
          ) : (
            /* Populated Campaigns Table (Screenshot 12) */
            <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
              <table className="w-full text-left text-[12.5px]">
                <thead className="border-b border-line bg-surface-2/60 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      {activeTab !== 'trash' ? <input
                        type="checkbox"
                        className="rounded border-line"
                        checked={filteredCampaigns.length > 0 && filteredCampaigns.every((campaign) => selectedIds.has(campaign.id))}
                        onChange={(e) => {
                          const next = new Set(selectedIds)
                          for (const campaign of filteredCampaigns) {
                            if (e.target.checked) next.add(campaign.id)
                            else next.delete(campaign.id)
                          }
                          setSelectedIds(next)
                        }}
                      /> : null}
                    </th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Progress</th>
                    <th className="px-4 py-3">Recipients</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="w-12 px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredCampaigns.map((c) => {
                    const isSelected = selectedIds.has(c.id)
                    const sentCount = Number(c.sent_count) || 0
                    const acceptedCount = Number(c.delivered) || 0
                    const openRate = acceptedCount > 0 ? `${(((Number(c.opened) || 0) / acceptedCount) * 100).toFixed(1)}%` : '—'
                    const clickRate = acceptedCount > 0 ? `${(((Number(c.clicked) || 0) / acceptedCount) * 100).toFixed(1)}%` : '—'
                    const status = String(c.status ?? 'draft').toLowerCase()
                    const statusLabel = status === 'sent' || status === 'completed'
                      ? 'Completed'
                      : status === 'sending'
                        ? 'Sending'
                        : status === 'scheduled'
                          ? 'Scheduled'
                          : status === 'paused'
                            ? 'Paused'
                            : status === 'cancelled'
                              ? 'Cancelled'
                              : status === 'archived'
                                ? 'Archived'
                                : 'Draft'
                    const statusTone = status === 'sent' || status === 'completed'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : status === 'sending' || status === 'scheduled'
                        ? 'bg-sky-500/10 text-sky-700 dark:text-sky-400'
                        : status === 'paused' || status === 'cancelled' || status === 'archived'
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                          : 'bg-slate-500/10 text-muted'

                    return (
                      <tr key={c.id} className={cx('hover:bg-surface-2/40 transition-colors', isSelected && 'bg-accent/5')}>
                        <td className="px-4 py-3.5">
                          {activeTab !== 'trash' ? <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              const next = new Set(selectedIds)
                              if (e.target.checked) next.add(c.id)
                              else next.delete(c.id)
                              setSelectedIds(next)
                            }}
                            className="rounded border-line"
                          /> : null}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <Link
                              to={`/marketing/campaigns/${c.id}`}
                              className="font-semibold text-ink hover:text-accent transition-colors line-clamp-1"
                            >
                              {c.name}
                            </Link>
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                              <span>{formatDate(c.created_at)}</span>
                              <span>·</span>
                              <span className="rounded bg-surface-2 px-1.5 py-0.5 font-medium text-muted">
                                {c.category || 'Marketing'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-[12px] font-medium text-ink capitalize">
                            {c.channel || 'Email'} - {c.type === 'broadcast' ? 'Regular' : c.type || 'Regular'}
                          </div>
                          <div className="text-[11px] text-muted">{c.category || 'Marketing'}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          {/* Metrics pill row matching Screenshot 12 */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-line bg-surface-2/70 px-2 py-0.5 text-[11px] font-semibold text-ink">
                              {sentCount} Attempted
                            </span>
                            <span className="rounded border border-line bg-surface-2/70 px-2 py-0.5 text-[11px] font-medium text-muted">
                              {openRate} Opened
                            </span>
                            <span className="rounded border border-line bg-surface-2/70 px-2 py-0.5 text-[11px] font-medium text-muted">
                              {acceptedCount} Accepted
                            </span>
                            <span className="rounded border border-line bg-surface-2/70 px-2 py-0.5 text-[11px] font-medium text-muted">
                              {clickRate} Clicked
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] text-muted">
                          {Number(c.audience_count) || 0} recipient{Number(c.audience_count) === 1 ? '' : 's'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium', statusTone)}>
                            <span className="size-1.5 rounded-full bg-current opacity-70" />
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {activeTab !== 'trash' ? <>
                              <Link
                                to={`/marketing/campaigns/${c.id}`}
                                className="flex size-7 items-center justify-center rounded hover:bg-surface-2 text-muted hover:text-ink"
                                title="View Analytics"
                              >
                                <Eye size={14} />
                              </Link>
                              <Link
                                to={`/marketing/campaigns/${c.id}/wizard?step=1`}
                                className="flex size-7 items-center justify-center rounded hover:bg-surface-2 text-muted hover:text-ink"
                                title="Edit in Wizard"
                              >
                                <FileText size={14} />
                              </Link>
                            </> : null}
                            {activeTab === 'trash' ? (
                              <button
                                type="button"
                                onClick={() => void handleRestoreTrash(c.id)}
                                className="flex h-7 items-center gap-1 rounded px-2 text-[11px] font-medium text-accent hover:bg-accent/10"
                                title="Restore from trash"
                              >
                                <Archive size={13} /> Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleStatusChange(c.id, c.status === 'archived' ? 'draft' : 'archived')}
                                className="flex size-7 items-center justify-center rounded hover:bg-surface-2 text-muted hover:text-ink"
                                title={c.status === 'archived' ? 'Restore to drafts' : 'Archive'}
                                aria-label={c.status === 'archived' ? 'Restore to drafts' : 'Archive campaign'}
                              >
                                <Archive size={14} />
                              </button>
                            )}
                            {activeTab !== 'trash' ? (
                            <button
                              onClick={() => setDeletingId(c.id)}
                              className="flex size-7 items-center justify-center rounded hover:bg-rose-50 text-muted hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <div className="border-t border-line bg-surface-2/40 px-4 py-2.5 text-[11.5px] text-muted">
                <div className="flex items-center justify-between gap-4">
                  <span>Showing {listTotal === 0 ? 0 : (page - 1) * listLimit + 1}–{Math.min(page * listLimit, listTotal)} of {listTotal} campaigns</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="rounded border border-line px-2 py-1 text-ink disabled:opacity-40">Previous</button>
                    <span>Page {page} of {listPageCount}</span>
                    <button type="button" onClick={() => setPage((current) => Math.min(listPageCount, current + 1))} disabled={page >= listPageCount || loading} className="rounded border border-line px-2 py-1 text-ink disabled:opacity-40">Next</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingId)}
        title="Delete this campaign?"
        message="This campaign and its recipient activity will be moved to trash. You can restore it from Trash if needed."
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && void handleDelete(deletingId)}
      />
      <ConfirmDialog
        open={bulkDeleting}
        title={`Delete ${selectedIds.size} selected campaign(s)?`}
        message="All selected campaigns will be moved to trash."
        confirmLabel="Delete Selected"
        onCancel={() => setBulkDeleting(false)}
        onConfirm={() => void handleBulkDelete()}
      />

      {/* CREATE CAMPAIGN MODAL (Screenshot 2) */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create campaign"
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="rounded-lg border border-line px-4 py-2 text-[12.5px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={creating || !newName.trim()}
              onClick={() => void handleCreateSubmit()}
              className="rounded-lg bg-accent px-5 py-2 text-[12.5px] font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-50 transition"
            >
              {creating ? 'Creating…' : 'Continue'}
            </button>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Channel Selection (Screenshot 2) */}
          <div>
            <label className="mb-2 block text-[13px] font-semibold text-ink">Channel</label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setNewChannel('email')}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                  newChannel === 'email'
                    ? 'border-accent bg-accent/10 text-accent dark:text-accent font-semibold ring-1 ring-accent'
                    : 'border-line bg-surface text-ink hover:bg-surface-2',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-white">
                  <Mail size={14} />
                </span>
                <span className="text-[13px]">Email</span>
              </button>

              <button
                type="button"
                onClick={() => setNewChannel('sms')}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                  newChannel === 'sms'
                    ? 'border-accent bg-accent/10 text-accent dark:text-accent font-semibold ring-1 ring-accent'
                    : 'border-line bg-surface text-ink hover:bg-surface-2',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500 text-white">
                  <MessageSquare size={14} />
                </span>
                <span className="text-[13px]">SMS</span>
              </button>

              <button
                type="button"
                onClick={() => setNewChannel('whatsapp')}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                  newChannel === 'whatsapp'
                    ? 'border-accent bg-accent/10 text-accent dark:text-accent font-semibold ring-1 ring-accent'
                    : 'border-line bg-surface text-ink hover:bg-surface-2',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500 text-white">
                  <MessageCircle size={14} />
                </span>
                <span className="text-[13px]">WhatsApp</span>
              </button>
            </div>
          </div>

          {/* Campaign Type Selection (Screenshot 2) */}
          <div>
            <label className="mb-2 block text-[13px] font-semibold text-ink">Campaign type</label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setNewType('regular')}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                  newType === 'regular'
                    ? 'border-accent bg-accent/10 text-accent dark:text-accent font-semibold ring-1 ring-accent'
                    : 'border-line bg-surface text-ink hover:bg-surface-2',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-white">
                  <Mail size={14} />
                </span>
                <span className="text-[13px]">Regular</span>
              </button>

              <button
                type="button"
                onClick={() => setNewType('ab')}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                  newType === 'ab'
                    ? 'border-accent bg-accent/10 text-accent dark:text-accent font-semibold ring-1 ring-accent'
                    : 'border-line bg-surface text-ink hover:bg-surface-2',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-purple-500 text-white">
                  <Split size={14} />
                </span>
                <span className="text-[13px]">A/B</span>
              </button>

              <button
                type="button"
                onClick={() => setNewType('rss')}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition',
                  newType === 'rss'
                    ? 'border-accent bg-accent/10 text-accent dark:text-accent font-semibold ring-1 ring-accent'
                    : 'border-line bg-surface text-ink hover:bg-surface-2',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500 text-white">
                  <Rss size={14} />
                </span>
                <span className="text-[13px]">RSS to Email</span>
              </button>
            </div>
          </div>

          {/* Campaign Name Input */}
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink">
              Campaign name <span className="text-rose-500">*</span>
            </label>
                  <input
                  type="email"
              placeholder="e.g. April product update"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <p className="mt-1 text-[11px] text-muted">Internal only — your recipients won't see this.</p>
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink">Category</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            >
              <option value="Marketing">Marketing</option>
              <option value="Product">Product</option>
              <option value="Sales">Sales</option>
              <option value="Newsletter">Newsletter</option>
              <option value="Announcement">Announcement</option>
            </select>
            <p className="mt-1 text-[11px] text-muted">Helps you filter campaigns later. You can change this anytime.</p>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* =========================================================================
   2. HIGH-END 5-STEP CAMPAIGN WIZARD (Screenshots 3 - 10)
   ========================================================================= */

const WIZARD_STEP_TITLES = [
  { step: 1, title: 'Details', subtitle: 'Name & sender' },
  { step: 2, title: 'Recipients', subtitle: 'Choose audience' },
  { step: 3, title: 'Content', subtitle: 'Configure & Write' },
  { step: 4, title: 'Review', subtitle: 'Review required details' },
  { step: 5, title: 'Send', subtitle: 'Launch batch' },
]

export function CampaignWizardPage({ campaignId }: { campaignId?: string } = {}) {
  const { me, meta, toast, refreshMeta } = useApp()
  const navigate = useNavigate()
  const emailTemplates = useFetch<{ data: Row[] }>('/api/resources/email_templates?limit=100')

  // Read step from URL query param ?step=1..5
  const [currentStep, setCurrentStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const [saveDraftBusy, setSaveDraftBusy] = useState(false)
  const [editorView, setEditorView] = useState<'preview' | 'source'>('source')
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [testEmailBusy, setTestEmailBusy] = useState(false)

  // Campaign Form State matching screenshots 3-10
  const [form, setForm] = useState<Row>({
    id: campaignId || '',
    name: '',
    category: 'Marketing',
    channel: 'email',
    from_name: me?.name || '',
    from_email: '',
    reply_to: '',
    list_id: '',
    include_all_contacts: false,
    selected_lists: [] as string[],
    selected_contacts: [] as string[],
    subject: '',
    preview_text: '',
    content: '',
    template_id: '',
    // Step 5 controls
    send_timing: 'now', // now | schedule
    scheduled_at: '',
    timezone: 'Asia/Calcutta',
    send_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    test_email: '',
  })

  // Load existing campaign if campaignId is passed
  const existing = useFetch<{ record: Row }>(campaignId ? `/api/resources/campaigns/${campaignId}` : null)
  useEffect(() => {
    if (existing.data?.record) {
      const rec = existing.data.record
      setForm((prev) => ({
        ...prev,
        ...rec,
        send_days: Array.isArray(rec.send_days)
          ? rec.send_days
          : typeof rec.send_days === 'string'
            ? (() => {
                try {
                  return JSON.parse(rec.send_days)
                } catch {
                  return prev.send_days
                }
              })()
            : prev.send_days,
        from_name: prev.from_name || (rec.sender?.split('<')[0]?.trim() ?? me?.name ?? ''),
        from_email: prev.from_email || (rec.sender?.match(/<([^>]+)>/)?.[1] ?? ''),
        reply_to: rec.reply_to ?? prev.reply_to,
        preview_text: rec.preview_text ?? prev.preview_text,
      }))
    }
  }, [existing.data, me?.email])

  // Sync step from window.location.search (?step=N)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const s = parseInt(params.get('step') || '1', 10)
    if (s >= 1 && s <= 5) setCurrentStep(s)
  }, [])

  const setStepParam = (s: number) => {
    setCurrentStep(s)
    const url = new URL(window.location.href)
    url.searchParams.set('step', String(s))
    window.history.pushState({}, '', url.toString())
  }

  const setField = (key: string, value: any) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const wrapSelectedContent = (opening: string, closing = '') => {
    const editor = contentTextareaRef.current
    const source = String(form.content ?? '')
    const start = editor && editorView === 'source' ? editor.selectionStart : source.length
    const end = editor && editorView === 'source' ? editor.selectionEnd : source.length
    const next = `${source.slice(0, start)}${opening}${source.slice(start, end)}${closing}${source.slice(end)}`
    setField('content', next)
    setEditorView('source')
    requestAnimationFrame(() => {
      const activeEditor = contentTextareaRef.current
      activeEditor?.focus()
      const cursor = start + opening.length
      activeEditor?.setSelectionRange(cursor, cursor + (end - start))
    })
  }

  const sendTestEmail = async () => {
    const recipient = String(form.test_email ?? '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      toast('Enter a valid test recipient email address.', 'bad')
      return
    }
    if (deliveryUnavailableReason) {
      toast(deliveryUnavailableReason, 'bad')
      return
    }
    if (!String(form.subject ?? '').trim() || !String(form.content ?? '').replace(/<[^>]*>/g, '').trim() || !String(form.from_name ?? '').trim()) {
      toast('Add a sender name, subject, and email content before sending a test.', 'bad')
      return
    }

    setTestEmailBusy(true)
    try {
      const result = await post<{ account: string }>('/api/email/send', {
        to: recipient,
        fromName: String(form.from_name ?? ''),
        replyTo: String(form.reply_to ?? '').trim() || undefined,
        previewText: String(form.preview_text ?? ''),
        subject: `[TEST] ${String(form.subject).trim()}`,
        html: String(form.content || ''),
        text: String(form.content || '').replace(/<[^>]*>/g, ' ').trim(),
      })
      toast(`Test email sent to ${recipient} via ${result.account}.`, 'good')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The test email could not be sent.', 'bad')
    } finally {
      setTestEmailBusy(false)
    }
  }

  // Campaign delivery currently uses Gmail only; don't present unrelated addresses as senders.
  const integrationsFetch = useFetch<{ integrations: Row[] }>('/api/integrations')
  const connectedGmailAccount = useMemo(
    () => (integrationsFetch.data?.integrations ?? []).find((item) => item.provider === 'gmail' && item.status === 'connected' && item.account),
    [integrationsFetch.data],
  )
  const connectedEmailAccounts = connectedGmailAccount?.account
    ? [{ email: String(connectedGmailAccount.account), label: `${connectedGmailAccount.account} (Connected via Gmail)` }]
    : []
  const deliveryUnavailableReason = form.channel !== 'email'
    ? 'Campaign delivery is currently supported for email through a connected Gmail account.'
    : !connectedGmailAccount
      ? 'Connect Gmail before sending, scheduling, or sending a test email.'
      : null

  useEffect(() => {
    if (connectedEmailAccounts.length > 0 && form.from_email !== connectedEmailAccounts[0].email) {
      setForm((prev) => ({
        ...prev,
        from_email: connectedEmailAccounts[0].email,
        from_name: prev.from_name || me?.name || 'Sender',
      }))
    }
  }, [connectedEmailAccounts, form.from_email, me?.name])

  // Live Audience Synchronization from real D1 database
  const [audienceSearch, setAudienceSearch] = useState('')
  const [listSearch, setListSearch] = useState('')
  const [inlineListName, setInlineListName] = useState('')
  const [inlineListBusy, setInlineListBusy] = useState(false)
  const audienceSources = useFetch<{
    lists: Row[]
    contacts: Row[]
    total_contacts: number
    eligible_contacts: number
  }>(`/api/campaigns/audience-sources?search=${encodeURIComponent(audienceSearch)}&limit=100`)

  const [audiencePreview, setAudiencePreview] = useState<{
    selected_count: number
    unique_count: number
    eligible_count: number
    excluded_count: number
    exclusions: { duplicates: number; invalid_email: number; opted_out: number; unsubscribed: number }
    preview: Row[]
  } | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)

  const lists = audienceSources.data?.lists ?? meta?.lists ?? []
  const liveContacts = audienceSources.data?.contacts ?? []
  const totalContactsCount = audienceSources.data?.total_contacts ?? (meta?.contacts?.length ?? 0)

  const effectiveListIds: string[] = useMemo(() => {
    const arr = Array.isArray(form.selected_lists) ? [...form.selected_lists] : []
    if (form.list_id && form.list_id !== 'all-contacts' && !arr.includes(String(form.list_id))) {
      arr.push(String(form.list_id))
    }
    return arr
  }, [form.selected_lists, form.list_id])

  const includeAll = Boolean(form.include_all_contacts || form.list_id === 'all-contacts')

  useEffect(() => {
    const contactIds = Array.isArray(form.selected_contacts) ? form.selected_contacts : []
    if (!includeAll && effectiveListIds.length === 0 && contactIds.length === 0) {
      setAudiencePreview(null)
      return
    }
    let alive = true
    setPreviewBusy(true)
    post<{
      selected_count: number
      unique_count: number
      eligible_count: number
      excluded_count: number
      exclusions: { duplicates: number; invalid_email: number; opted_out: number; unsubscribed: number }
      preview: Row[]
    }>('/api/campaigns/audience-preview', {
      include_all: includeAll,
      list_ids: effectiveListIds,
      contact_ids: contactIds,
    })
      .then((res) => {
        if (alive) setAudiencePreview(res)
      })
      .catch(() => {
        if (alive) setAudiencePreview(null)
      })
      .finally(() => {
        if (alive) setPreviewBusy(false)
      })
    return () => {
      alive = false
    }
  }, [includeAll, effectiveListIds, form.selected_contacts])

  const selectedListObj = useMemo(() => {
    if (includeAll) {
      return { id: 'all-contacts', name: 'All Workspace Contacts', contact_count: totalContactsCount }
    }
    if (effectiveListIds.length === 1) {
      return lists.find((l) => l.id === effectiveListIds[0]) || { id: effectiveListIds[0], name: 'Contact List', contact_count: audiencePreview?.eligible_count ?? 0 }
    }
    if (effectiveListIds.length > 1) {
      return { id: effectiveListIds[0], name: `${effectiveListIds.length} Selected Lists`, contact_count: audiencePreview?.eligible_count ?? 0 }
    }
    return { id: '', name: 'Selected Audience', contact_count: audiencePreview?.eligible_count ?? 0 }
  }, [includeAll, effectiveListIds, lists, totalContactsCount, audiencePreview?.eligible_count])

  const audienceCount = audiencePreview?.eligible_count ?? (includeAll ? (audienceSources.data?.eligible_contacts ?? totalContactsCount) : 0)

  // Handle Launch Campaign (Step 5)
  const campaignPayload = (): Row => ({
    name: String(form.name ?? '').trim(),
    category: form.category,
    channel: form.channel,
    sender: form.from_email ? `${form.from_name} <${form.from_email}>` : String(form.from_name ?? ''),
    reply_to: form.reply_to,
    subject: form.subject,
    preview_text: form.preview_text,
    content: form.content,
    template_id: form.template_id || null,
    timezone: form.timezone,
    send_days: form.send_days,
    list_id: includeAll ? 'all-contacts' : (effectiveListIds[0] || ''),
    audience_config: JSON.stringify({
      include_all: includeAll,
      list_ids: effectiveListIds,
      contact_ids: Array.isArray(form.selected_contacts) ? form.selected_contacts : [],
    }),
    status: 'draft',
    deleted_at: null,
  })

  const saveDraft = async (): Promise<boolean> => {
    if (!String(form.name ?? '').trim()) {
      toast('Add a campaign name before saving this draft.', 'bad')
      return false
    }
    setSaveDraftBusy(true)
    try {
      const targetId = String(form.id || campaignId || '')
      if (targetId) {
        await patch(`/api/resources/campaigns/${targetId}`, campaignPayload())
      } else {
        const created = await post<{ record: Row }>('/api/resources/campaigns', campaignPayload())
        setForm((prev) => ({ ...prev, id: created.record.id }))
      }
      toast('Campaign draft saved.', 'good')
      return true
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save campaign draft.', 'bad')
      return false
    } finally {
      setSaveDraftBusy(false)
    }
  }

  const handleLaunchCampaign = async () => {
    if (deliveryUnavailableReason) {
      toast(deliveryUnavailableReason, 'bad')
      return
    }
    if (!form.from_name.trim() || !form.from_email.trim() || !form.subject.trim() || !String(form.content || '').trim()) {
      toast('Add a sender name, sender address, subject, and email content before continuing.', 'bad')
      return
    }
    if (!String(form.name ?? '').trim()) {
      toast('Add a campaign name before sending.', 'bad')
      return
    }
    if (previewBusy || audienceCount === 0) {
      toast('Choose an audience with eligible email recipients before continuing.', 'bad')
      return
    }
    setBusy(true)
    try {
      if (form.send_timing === 'schedule') {
        const scheduledAt = dateTimeInZone(String(form.scheduled_at || ''), String(form.timezone || 'UTC'))
        if (!scheduledAt || scheduledAt.getTime() <= Date.now()) {
          throw new Error('Choose a future date and time to schedule this campaign.')
        }
        if (!Array.isArray(form.send_days) || form.send_days.length === 0) {
          throw new Error('Select at least one sending day.')
        }
      }
      // 1. Ensure campaign record is saved
      let targetId = form.id || campaignId
      const payload = campaignPayload()
      if (targetId) {
        await patch(`/api/resources/campaigns/${targetId}`, payload)
      } else {
        const created = await post<{ record: Row }>('/api/resources/campaigns', payload)
        targetId = created.record.id
        setForm((prev) => ({ ...prev, id: targetId }))
      }

      if (form.send_timing === 'schedule') {
        await post(`/api/campaigns/${targetId}/schedule`, {
          scheduled_at: dateTimeInZone(String(form.scheduled_at), String(form.timezone || 'UTC'))?.toISOString(),
          timezone: form.timezone,
        })
        toast(`Campaign scheduled for ${form.scheduled_at} (${form.timezone}).`, 'good')
        navigate(`/marketing/campaigns/${targetId}`)
        return
      }

      // 2. Dispatch the campaign
      const sendRes = await post<{ audience: number; suppressed: number; delivered?: number; failed?: number }>(`/api/campaigns/${targetId}/send`)

      toast(
        `Campaign dispatch finished: ${sendRes.delivered ?? 0} accepted by Gmail, ${sendRes.failed ?? 0} failed, ${sendRes.suppressed ?? 0} excluded.`,
        (sendRes.failed ?? 0) > 0 ? 'info' : 'good',
      )
      navigate(`/marketing/campaigns/${targetId}`)
    } catch (err: any) {
      toast(err?.message ?? 'Could not launch campaign.', 'bad')
      setBusy(false)
    }
  }

  const senderReady = Boolean(connectedGmailAccount && form.from_name.trim() && form.from_email.trim())
  const subjectReady = Boolean(String(form.subject ?? '').trim())
  const audienceReady = !previewBusy && audienceCount > 0
  const contentReady = Boolean(String(form.content ?? '').replace(/<[^>]*>/g, '').trim())
  const wordCount = String(form.content ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim().split(/\s+/).filter(Boolean).length
  const readingMinutes = wordCount > 0 ? Math.ceil(wordCount / 200) : 0
  const reviewStatus = (ready: boolean) => (
    <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', ready ? 'bg-emerald-500 text-white' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300')}>
      {ready ? <Check size={13} /> : '!'}
    </span>
  )

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-surface font-sans text-ink">
      {/* Top Bar: Back, Name, Breadcrumb, Exit, Fullscreen (Screenshots 3-10) */}
      <div className="border-b border-line bg-surface px-6 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/marketing/campaigns')}
              className="flex size-8 items-center justify-center rounded-lg bg-accent text-white shadow-sm hover:bg-accent-hover transition"
              title="Back to Campaigns"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 className="text-[17px] font-bold text-ink leading-tight">{form.name || 'Untitled Campaign'}</h1>
              <div className="flex items-center gap-1.5 text-[11px] text-muted">
                <span>Home</span>
                <span>›</span>
                <span>Campaigns</span>
                <span>›</span>
                <span>{form.name}</span>
                <span>·</span>
                <span className="capitalize">{form.channel}</span>
                <span>·</span>
                <span>Regular</span>
                <span>·</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Saved</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/marketing/campaigns')}
              className="rounded-lg bg-accent px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-accent-hover transition"
            >
              Exit
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex size-7 items-center justify-center rounded-lg border border-line text-muted hover:bg-surface-2 hover:text-ink"
              title="Refresh"
            >
              <RefreshCw size={13} />
            </button>
            <button
              onClick={() => {
                if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()
                else document.exitFullscreen?.()
              }}
              className="flex size-7 items-center justify-center rounded-lg border border-line text-muted hover:bg-surface-2 hover:text-ink"
              title="Fullscreen"
            >
              <Maximize2 size={13} />
            </button>
          </div>
        </div>

        {/* 5-Step Stepper Cards (Screenshots 3-10) */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {WIZARD_STEP_TITLES.map((item) => {
            const isCompleted = item.step < currentStep
            const isActive = item.step === currentStep
            return (
              <button
                key={item.step}
                onClick={() => setStepParam(item.step)}
                className={cx(
                  'flex items-center gap-3 rounded-xl border p-3 text-left transition',
                  isActive
                    ? 'border-accent bg-accent/10 shadow-sm ring-1 ring-accent'
                    : isCompleted
                    ? 'border-line bg-surface text-ink hover:bg-surface-2'
                    : 'border-line/60 bg-surface-2/40 text-muted opacity-80',
                )}
              >
                <span
                  className={cx(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold',
                    isActive
                      ? 'bg-accent text-white'
                      : isCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-surface-3 text-muted',
                  )}
                >
                  {isCompleted ? <Check size={14} /> : item.step}
                </span>
                <div className="min-w-0">
                  <div className={cx('text-[12.5px] font-semibold truncate', isActive ? 'text-accent dark:text-accent' : 'text-ink')}>
                    {item.step}. {item.title} {isActive ? '·' : ''}
                  </div>
                  <div className="text-[10.5px] text-muted truncate">
                    {isCompleted ? 'Configured' : item.subtitle}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="min-h-0 flex-1 overflow-auto gx-scroll p-6">
        <div className="mx-auto max-w-4xl">
          {/* STEP 1: DETAILS (Screenshot 3) */}
          {currentStep === 1 && (
            <div className="space-y-6 rounded-2xl border border-line bg-surface p-7 shadow-sm">
              <div>
                <h2 className="text-[17px] font-bold text-ink">Campaign details</h2>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-ink">
                    Campaign name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setField('name', e.target.value)}
                    placeholder="e.g. Followup Campaign"
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-ink">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setField('category', e.target.value)}
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    <option value="Marketing">Marketing</option>
                    <option value="Product">Product</option>
                    <option value="Sales">Sales</option>
                    <option value="Newsletter">Newsletter</option>
                    <option value="Onboarding">Onboarding</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-ink">
                    Who is it from? <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.from_name}
                    onChange={(e) => setField('from_name', e.target.value)}
                    placeholder="Your name or team name"
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-ink">
                    Sender email <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={form.from_email}
                    onChange={(e) => setField('from_email', e.target.value)}
                    disabled={connectedEmailAccounts.length === 0}
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    {connectedEmailAccounts.length === 0 ? <option value="">Connect Gmail to choose a sender</option> : null}
                    {connectedEmailAccounts.map((opt) => (
                      <option key={opt.email} value={opt.email}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {connectedEmailAccounts.length === 0 ? (
                    <Link to="/settings/apps/gmail" className="mt-1 inline-block text-[11px] font-semibold text-accent hover:underline">
                      Connect Gmail
                    </Link>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-ink">Reply to</label>
                <input
                  type="email"
                  value={form.reply_to}
                  onChange={(e) => setField('reply_to', e.target.value)}
                  placeholder="Replies go here (optional)"
                  maxLength={254}
                  className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div className="rounded-xl border border-line bg-surface-2/40 p-4 text-[12.5px] text-muted">
                Campaign emails include an unsubscribe link and automatically record tracked opens and link clicks. This cannot be disabled for this sender.
              </div>
            </div>
          )}

          {/* STEP 2: RECIPIENTS (Screenshots 4 & 5) */}
          {currentStep === 2 && (
            <div className="space-y-6 rounded-2xl border border-line bg-surface p-7 shadow-sm">
              <div>
                <h2 className="text-[17px] font-bold text-ink">Who should get this?</h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  Select primary target buckets or custom contact lists, and exclude suppressed segments.
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {/* Left Column: Send to */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-ink">
                      Send to <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setField('list_id', '')
                        setField('include_all_contacts', false)
                        setField('selected_lists', [])
                        setField('selected_contacts', [])
                      }}
                      className="text-[11.5px] font-medium text-accent hover:underline"
                    >
                      Clear
                    </button>
                  </div>

                  {/* CONTACT & SMART LISTS (Live Synchronized) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Lists &amp; Smart Segments ({lists.length})
                      </label>
                      <button
                        type="button"
                        onClick={() => audienceSources.reload()}
                        className="text-[11px] font-medium text-accent hover:underline"
                      >
                        Refresh audience
                      </button>
                    </div>

                    <label className="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 text-[12.5px] cursor-pointer hover:border-line-strong">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={includeAll}
                          onChange={(e) => {
                            setField('include_all_contacts', e.target.checked)
                            if (e.target.checked) setField('list_id', 'all-contacts')
                            else if (form.list_id === 'all-contacts') setField('list_id', '')
                          }}
                          className="accent-[var(--color-accent)]"
                        />
                        <span className="font-medium text-ink">All Workspace Contacts</span>
                      </div>
                      <span className="text-[11px] text-muted tabular-nums">{totalContactsCount} total</span>
                    </label>

                    <input
                      type="text"
                      value={listSearch}
                      onChange={(e) => setListSearch(e.target.value)}
                      placeholder="Search Static & Smart Lists..."
                      className="gx-input text-[12px] h-8"
                    />

                    <div className="max-h-40 overflow-y-auto gx-scroll space-y-1.5 rounded-xl border border-line bg-surface p-2">
                      {audienceSources.loading && !audienceSources.data ? (
                        <div className="py-4 text-center text-[12px] text-muted">Loading lists...</div>
                      ) : lists.filter((l) => !listSearch.trim() || String(l.name).toLowerCase().includes(listSearch.toLowerCase())).length === 0 ? (
                        <div className="py-3 text-center text-[12px] text-muted">
                          No matching lists. Create one below or in <a href="/lists" className="text-accent underline">Lists</a>.
                        </div>
                      ) : (
                        lists
                          .filter((l) => !listSearch.trim() || String(l.name).toLowerCase().includes(listSearch.toLowerCase()))
                          .map((l) => {
                            const checked = effectiveListIds.includes(String(l.id))
                            const isSmart = l.type === 'dynamic' || l.type === 'smart'
                            return (
                              <label
                                key={String(l.id)}
                                className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[12px] hover:bg-surface-2 cursor-pointer"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      const next = e.target.checked
                                        ? [...new Set([...effectiveListIds, String(l.id)])]
                                        : effectiveListIds.filter((id) => id !== String(l.id))
                                      setField('selected_lists', next)
                                      setField('list_id', next[0] || (includeAll ? 'all-contacts' : ''))
                                    }}
                                    className="accent-[var(--color-accent)] shrink-0"
                                  />
                                  <span className="truncate font-medium text-ink">{String(l.name)}</span>
                                  <span className="rounded bg-surface-2 px-1.5 py-0.2 text-[10px] text-muted shrink-0">
                                    {isSmart ? 'Smart' : 'Static'}
                                  </span>
                                </div>
                                <span className="text-[11px] text-muted tabular-nums shrink-0">
                                  {Number(l.contact_count ?? 0)}
                                </span>
                              </label>
                            )
                          })
                      )}
                    </div>
                  </div>

                  {/* INDIVIDUAL CONTACTS (Live Searchable) */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Individual Contacts ({Array.isArray(form.selected_contacts) ? form.selected_contacts.length : 0} selected)
                    </label>
                    <input
                      type="text"
                      value={audienceSearch}
                      onChange={(e) => setAudienceSearch(e.target.value)}
                      placeholder="Search contacts by name, email, or company..."
                      className="gx-input text-[12px] h-8"
                    />
                    <div className="max-h-36 overflow-y-auto gx-scroll space-y-1 rounded-xl border border-line bg-surface p-2">
                      {liveContacts.length === 0 ? (
                        <div className="py-3 text-center text-[12px] text-muted">No contacts found.</div>
                      ) : (
                        liveContacts.slice(0, 30).map((c) => {
                          const selectedIds: string[] = Array.isArray(form.selected_contacts) ? form.selected_contacts : []
                          const checked = selectedIds.includes(String(c.id))
                          return (
                            <label key={String(c.id)} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-[12px] hover:bg-surface-2 cursor-pointer">
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    const next = e.target.checked
                                      ? [...new Set([...selectedIds, String(c.id)])]
                                      : selectedIds.filter((id) => id !== String(c.id))
                                    setField('selected_contacts', next)
                                  }}
                                  className="accent-[var(--color-accent)] shrink-0"
                                />
                                <span className="truncate font-medium text-ink">
                                  {`${c.first_name ?? ''} ${c.last_name ?? ''}`.trim() || String(c.email)}
                                </span>
                              </div>
                              <span className="truncate text-[11px] text-faint">{String(c.email ?? 'No email')}</span>
                            </label>
                          )
                        })
                      )}
                    </div>
                  </div>

                  {/* Inline Add Static List (Persisted to D1) */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={inlineListName}
                      onChange={(e) => setInlineListName(e.target.value)}
                      placeholder="Create new static list..."
                      className="gx-input flex-1 text-[12px] h-8"
                    />
                    <button
                      type="button"
                      disabled={inlineListBusy || !inlineListName.trim()}
                      onClick={async () => {
                        setInlineListBusy(true)
                        try {
                          const created = await post<{ record: Row }>('/api/resources/lists', {
                            name: inlineListName.trim(),
                            type: 'static',
                            category: 'Marketing',
                          })
                          setInlineListName('')
                          await audienceSources.reload()
                          await refreshMeta()
                          if (created?.record?.id) {
                            setField('selected_lists', [...effectiveListIds, String(created.record.id)])
                          }
                          toast('Static list created.', 'good')
                        } catch (err: any) {
                          toast(err?.message ?? 'Could not create list.', 'bad')
                        } finally {
                          setInlineListBusy(false)
                        }
                      }}
                      className="gx-btn gx-btn-primary gx-btn-sm disabled:opacity-50"
                    >
                      Add list
                    </button>
                  </div>
                </div>

                {/* Right Column: Live Audience Eligibility Preview & Safeguards */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-ink">Live Audience Resolution</span>
                      {previewBusy ? <span className="text-[11px] text-muted">Calculating...</span> : null}
                    </div>
                    {audiencePreview ? (
                      <>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-lg bg-surface-2 p-2">
                            <div className="text-[10.5px] text-muted">Selected</div>
                            <div className="text-base font-bold text-ink tabular-nums">{audiencePreview.unique_count}</div>
                          </div>
                          <div className="rounded-lg bg-emerald-500/10 p-2">
                            <div className="text-[10.5px] text-emerald-500">Eligible</div>
                            <div className="text-base font-bold text-emerald-500 tabular-nums">{audiencePreview.eligible_count}</div>
                          </div>
                          <div className="rounded-lg bg-rose-500/10 p-2">
                            <div className="text-[10.5px] text-rose-500">Excluded</div>
                            <div className="text-base font-bold text-rose-500 tabular-nums">{audiencePreview.excluded_count}</div>
                          </div>
                        </div>
                        {audiencePreview.excluded_count > 0 && (
                          <div className="text-[11px] text-muted">
                            Excluded reasons: {audiencePreview.exclusions.opted_out} opted out · {audiencePreview.exclusions.unsubscribed} unsubscribed · {audiencePreview.exclusions.invalid_email} missing/invalid email
                          </div>
                        )}
                        {audiencePreview.preview.length > 0 && (
                          <div className="max-h-32 overflow-y-auto gx-scroll divide-y divide-line border-t border-line pt-2">
                            {audiencePreview.preview.slice(0, 8).map((r) => (
                              <div key={String(r.id)} className="flex items-center justify-between py-1 text-[11.5px]">
                                <span className="truncate font-medium text-ink">
                                  {`${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || String(r.email)}
                                </span>
                                <span className="truncate text-faint ml-2">{String(r.email)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-[12px] text-muted">
                        Select All Workspace Contacts, a Static/Smart List, or individual Contacts to preview eligible recipients.
                      </p>
                    )}
                  </div>

                  {/* Deliverability Safeguards Box (Screenshot 4) */}
                  <div className="rounded-xl border border-line bg-surface-2/40 p-4 space-y-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Deliverability Safeguards
                    </div>

                    <label className="flex items-start gap-2.5 text-[12px] cursor-pointer">
                      <input type="checkbox" defaultChecked className="mt-0.5 rounded border-line" />
                      <div>
                        <div className="font-semibold text-ink">Skip people who unsubscribed</div>
                        <div className="text-[11px] text-muted">
                          Always on. Contacts with Unsubscribe or Not interested tags, plus the blocked list, are never emailed until an owner or admin unblocks them.
                        </div>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 text-[12px] cursor-pointer">
                      <input type="checkbox" defaultChecked className="mt-0.5 rounded border-line" />
                      <div>
                        <div className="font-semibold text-ink">Skip bounced addresses</div>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 text-[12px] cursor-pointer">
                      <input type="checkbox" defaultChecked className="mt-0.5 rounded border-line" />
                      <div>
                        <div className="font-semibold text-ink">Skip suppressed addresses</div>
                        <div className="text-[11px] text-muted">Always on. Blocked emails are never sent campaigns.</div>
                      </div>
                    </label>

                    <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-2.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                      <Shield size={14} className="shrink-0" />
                      <span>Automated compliance protection is active to prevent domain reputation damage.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: CONTENT (Screenshots 6 & 7) */}
          {currentStep === 3 && (
            <div className="space-y-6 rounded-2xl border border-line bg-surface p-7 shadow-sm">
              <div>
                <h2 className="text-[17px] font-bold text-ink">Write your email</h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  Define your subject line, preview text, and compose or customize your email template.
                </p>
              </div>

              {/* Subject line input with Personalize dropdown */}
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-ink">
                  Subject line <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setField('subject', e.target.value)}
                    placeholder="Hey {{firstName}} {{lastName}}"
                    className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setField('subject', `${form.subject || ''} {{firstName}}`)}
                    className="flex items-center gap-1 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[12px] font-medium text-ink hover:border-accent hover:text-accent"
                  >
                    <Plus size={13} /> Personalize <ChevronDown size={12} />
                  </button>
                </div>
              </div>

              {/* Preview text */}
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-ink">Preview text</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.preview_text}
                    onChange={(e) => setField('preview_text', e.target.value)}
                    placeholder="Summarize your email message..."
                    className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setField('preview_text', `${form.preview_text || ''} {{firstName}}`)}
                    className="flex items-center gap-1 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[12px] font-medium text-ink hover:border-accent hover:text-accent"
                  >
                    <Plus size={13} /> Personalize <ChevronDown size={12} />
                  </button>
                </div>
                  <p className="mt-1 text-[11px] text-muted">Added as hidden preheader text at the start of the email.</p>
              </div>

              {/* Write your email Composer Box (Screenshots 6 & 7) */}
              <div className="rounded-2xl border border-line bg-surface overflow-hidden">
                <div className="flex items-center justify-between border-b border-line bg-surface-2/40 px-4 py-3">
                  <div className="text-[13px] font-semibold text-ink">Write your email</div>
                  <div className="text-[11px] text-muted">Choose a published template above if you want to start from one.</div>
                </div>

                {/* Top formatting modes and action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2 text-[12px]">
                  <div className="flex items-center gap-2">
                    <select
                      value={editorView}
                      onChange={(event) => setEditorView(event.target.value as 'preview' | 'source')}
                      aria-label="Email content view"
                      className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink"
                    >
                      <option value="preview">HTML Preview</option>
                      <option value="source">HTML Code</option>
                    </select>
                    <select
                      value={form.template_id}
                      onChange={(e) => {
                        setField('template_id', e.target.value)
                        const t = (emailTemplates.data?.data ?? meta?.templates ?? []).find((tmp) => tmp.id === e.target.value)
                        if (t) {
                          setField('subject', String(t.subject || t.name || form.subject))
                          setField('content', String(t.html || t.body || t.content || form.content))
                        }
                      }}
                      className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink"
                    >
                      <option value="">Choose published template...</option>
                      {(emailTemplates.data?.data ?? meta?.templates ?? []).map((tmp) => (
                        <option key={tmp.id} value={tmp.id}>
                          {tmp.name}{tmp.status ? ` · ${tmp.status}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void (async () => { if (await saveDraft()) navigate('/marketing/emails') })()}
                      className="rounded-lg bg-accent px-3.5 py-1 text-[12px] font-semibold text-white hover:bg-accent-hover"
                    >
                      Design email
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorView('source')}
                      className="rounded-lg border border-line px-3 py-1 text-[12px] font-medium text-ink hover:bg-surface-2"
                    >
                      Write HTML
                    </button>
                  </div>
                </div>

                {/* Rich text formatting bar (Screenshot 7) */}
                <div className="flex flex-wrap items-center gap-1 border-b border-line bg-surface-2/20 px-3 py-1.5 text-muted">
                  <button type="button" aria-label="Bold selected text" title="Bold selected text" onClick={() => wrapSelectedContent('<strong>', '</strong>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><Bold size={13} /></button>
                  <button type="button" aria-label="Italicize selected text" title="Italicize selected text" onClick={() => wrapSelectedContent('<em>', '</em>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><Italic size={13} /></button>
                  <button type="button" aria-label="Underline selected text" title="Underline selected text" onClick={() => wrapSelectedContent('<u>', '</u>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><Underline size={13} /></button>
                  <span className="mx-1 h-3.5 w-px bg-line" />
                  <button type="button" aria-label="Align left" title="Align left" onClick={() => wrapSelectedContent('<p style="text-align:left">', '</p>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><AlignLeft size={13} /></button>
                  <button type="button" aria-label="Align center" title="Align center" onClick={() => wrapSelectedContent('<p style="text-align:center">', '</p>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><AlignCenter size={13} /></button>
                  <button type="button" aria-label="Align right" title="Align right" onClick={() => wrapSelectedContent('<p style="text-align:right">', '</p>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><AlignRight size={13} /></button>
                  <button type="button" aria-label="Justify text" title="Justify text" onClick={() => wrapSelectedContent('<p style="text-align:justify">', '</p>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><AlignJustify size={13} /></button>
                  <span className="mx-1 h-3.5 w-px bg-line" />
                  <button type="button" aria-label="Create bulleted list" title="Create bulleted list" onClick={() => wrapSelectedContent('<ul><li>', '</li></ul>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><List size={13} /></button>
                  <button type="button" aria-label="Create numbered list" title="Create numbered list" onClick={() => wrapSelectedContent('<ol><li>', '</li></ol>')} className="rounded p-1 hover:bg-surface-2 hover:text-ink"><ListOrdered size={13} /></button>
                  <span className="mx-1 h-3.5 w-px bg-line" />
                  <button
                    type="button"
                    onClick={() => wrapSelectedContent('{{firstName}}')}
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium hover:bg-surface-2 hover:text-ink"
                  >
                    <span>+ Personalize</span>
                    <ChevronDown size={11} />
                  </button>
                </div>

                {/* Editor Content Area */}
                <div className="p-4">
                  {editorView === 'preview' ? (
                    <iframe
                      title="Rendered email preview"
                      sandbox=""
                      srcDoc={String(form.content || '')}
                      className="min-h-[320px] w-full rounded-lg border border-line bg-white"
                    />
                  ) : (
                    <textarea
                      rows={14}
                      ref={contentTextareaRef}
                      value={form.content}
                      onChange={(e) => setField('content', e.target.value)}
                      placeholder="Write your email HTML..."
                      spellCheck={false}
                      className="w-full resize-y rounded-lg border border-line bg-surface-2 p-3 font-mono text-[12px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                    />
                  )}
                </div>

                {/* Editor Footer */}
                <div className="flex items-center justify-between border-t border-line bg-surface-2/30 px-4 py-2 text-[11px] text-muted">
                  <div>{wordCount} words{wordCount > 0 ? ` · about ${readingMinutes} min read` : ''}</div>
                  <div>Personalization uses contact details available in your audience.</div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW (Screenshot 8) */}
          {currentStep === 4 && (
            <div className="space-y-6 rounded-2xl border border-line bg-surface p-7 shadow-sm">
              <div>
                <h2 className="text-[17px] font-bold text-ink">Review before sending</h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  Review your sender identity, audience, subject line, and content before scheduling or sending.
                </p>
              </div>

              <div className="divide-y divide-line rounded-xl border border-line bg-surface">
                {/* 1. From */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-start gap-3">
                    {reviewStatus(senderReady)}
                    <div>
                      <div className="text-[12px] font-semibold text-muted">From</div>
                      <div className="text-[13px] font-medium text-ink">{senderReady ? `${form.from_name} <${form.from_email}>` : 'Connect Gmail and confirm a sender name.'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStepParam(1)}
                    className="text-[12px] font-semibold text-accent hover:underline"
                  >
                    Change
                  </button>
                </div>

                {/* 2. Subject */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-start gap-3">
                    {reviewStatus(subjectReady)}
                    <div>
                      <div className="text-[12px] font-semibold text-muted">Subject</div>
                      <div className="text-[13px] font-medium text-ink">{form.subject || 'Add a subject line.'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStepParam(3)}
                    className="text-[12px] font-semibold text-accent hover:underline"
                  >
                    Change
                  </button>
                </div>

                {/* 3. Recipients */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-start gap-3">
                    {reviewStatus(audienceReady)}
                    <div>
                      <div className="text-[12px] font-semibold text-muted">Recipients</div>
                      <div className="text-[13px] font-medium text-ink">
                        {selectedListObj.name} ({audienceCount} contact{audienceCount === 1 ? '' : 's'})
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStepParam(2)}
                    className="text-[12px] font-semibold text-accent hover:underline"
                  >
                    Change
                  </button>
                </div>

                {/* 4. Email */}
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-start gap-3">
                    {reviewStatus(contentReady)}
                    <div>
                      <div className="text-[12px] font-semibold text-muted">Email</div>
                      <div className="text-[13px] font-medium text-ink">{contentReady ? `${wordCount} words · about ${readingMinutes} min read` : 'Add email content before sending.'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStepParam(3)}
                    className="text-[12px] font-semibold text-accent hover:underline"
                  >
                    Change
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: SEND & SCHEDULE (Screenshots 9 & 10) */}
          {currentStep === 5 && (
            <div className="space-y-6">
              {/* Header Box (Screenshot 9) */}
              <div className="rounded-2xl border border-line bg-surface p-7 shadow-sm space-y-6">
                <div>
                  <h2 className="text-[17px] font-bold text-ink">Send & Schedule</h2>
                  <p className="mt-0.5 text-[13px] text-muted">
                    Confirm the audience and schedule. Gmail reports whether it accepted each message; inbox delivery is not available in this workflow.
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface-2/30 p-5 space-y-4">
                  <div>
                    <h3 className="text-[13px] font-bold text-ink">Delivery readiness</h3>
                    <p className="mt-1 text-[11.5px] text-muted">
                      {connectedGmailAccount
                        ? `Connected Gmail sender: ${connectedGmailAccount.account}. Gmail acceptance is recorded; inbox delivery, provider quota, and sender reputation are not measured in this workflow.`
                        : deliveryUnavailableReason}
                    </p>
                    {!connectedGmailAccount ? (
                      <Link to="/settings/apps/gmail" className="mt-2 inline-block text-[11.5px] font-semibold text-accent hover:underline">
                        Connect Gmail
                      </Link>
                    ) : null}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-line bg-surface p-3.5">
                      <div className="text-[10px] font-medium uppercase tracking-wider text-muted">Eligible recipients</div>
                      <div className="mt-1 text-[18px] font-bold text-ink">
                        {previewBusy ? 'Calculating…' : audienceCount.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-line bg-surface p-3.5">
                      <div className="text-[10px] font-medium uppercase tracking-wider text-muted">Excluded in preview</div>
                      <div className="mt-1 text-[18px] font-bold text-ink">
                        {previewBusy ? 'Calculating…' : (audiencePreview?.excluded_count ?? '—')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* When should this go out? */}
                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-ink">When should this go out?</label>
                  <div className="grid grid-cols-2 gap-3 max-w-md">
                    <button
                      type="button"
                      onClick={() => setField('send_timing', 'now')}
                      disabled={Boolean(deliveryUnavailableReason)}
                      className={cx(
                        'flex items-center gap-2 rounded-xl border p-3 text-left transition',
                        form.send_timing === 'now'
                          ? 'border-accent bg-accent/10 text-accent font-semibold ring-1 ring-accent'
                          : 'border-line bg-surface text-ink hover:bg-surface-2',
                      )}
                    >
                      <Zap size={15} />
                      <span className="text-[13px]">Send now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setField('send_timing', 'schedule')}
                      disabled={Boolean(deliveryUnavailableReason)}
                      className={cx(
                        'flex items-center gap-2 rounded-xl border p-3 text-left transition',
                        form.send_timing === 'schedule'
                          ? 'border-accent bg-accent/10 text-accent font-semibold ring-1 ring-accent'
                          : 'border-line bg-surface text-ink hover:bg-surface-2',
                      )}
                    >
                      <Clock size={15} />
                      <span className="text-[13px]">Schedule for later</span>
                    </button>
                  </div>
                  {form.send_timing === 'schedule' ? (
                    <div className="mt-3 max-w-md">
                      <label className="mb-1 block text-[12px] font-medium text-muted" htmlFor="campaign-scheduled-at">
                        Date and time ({form.timezone})
                      </label>
                      <input
                        id="campaign-scheduled-at"
                        type="datetime-local"
                        min={dateTimeInputInZone(new Date(Date.now() + 60_000), form.timezone)}
                        value={form.scheduled_at}
                        onChange={(event) => setField('scheduled_at', event.target.value)}
                        className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-[12.5px] text-ink"
                      />
                    </div>
                  ) : null}
                </div>

                {/* Pace the send (optional) (Screenshot 10) */}
                <div className="space-y-4 border-t border-line pt-5">
                  <div className="text-[13px] font-bold text-ink">Pace the send (optional)</div>

                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-muted">Sending timezone</label>
                    <select
                      value={form.timezone}
                      onChange={(e) => setField('timezone', e.target.value)}
                      className="max-w-md w-full rounded-xl border border-line bg-surface px-3 py-2 text-[12.5px] text-ink"
                    >
                      <option value="Asia/Calcutta">Asia/Calcutta (GMT+05:30)</option>
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                    </select>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between max-w-md">
                      <label className="text-[12px] font-medium text-muted">Send on these days</label>
                      <div className="space-x-2 text-[11px] font-semibold text-accent">
                        <button type="button" onClick={() => setField('send_days', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])} className="hover:underline">Any day</button>
                        <button type="button" onClick={() => setField('send_days', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])} className="hover:underline">Weekdays</button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                        const active = form.send_days?.includes(day)
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              const curr = form.send_days || []
                              if (active) setField('send_days', curr.filter((d: string) => d !== day))
                              else setField('send_days', [...curr, day])
                            }}
                            className={cx(
                              'size-9 rounded-lg text-[12px] font-semibold transition',
                              active
                                ? 'bg-accent text-white shadow-sm'
                                : 'border border-line bg-surface text-muted hover:bg-surface-2',
                            )}
                          >
                            {day}
                          </button>
                        )
                      })}
                    </div>
                    <p className="mt-1 text-[11px] text-muted">Scheduled campaigns run only on selected days. “Send now” dispatches immediately.</p>
                  </div>

                  {/* Send a test */}
                  <div className="border-t border-line pt-4">
                    <label className="mb-1 block text-[13px] font-bold text-ink">Send a test</label>
                    <div className="flex items-center gap-2 max-w-md">
                      <input
                        type="email"
                        aria-label="Test email recipient"
                        placeholder="you@company.com"
                        value={form.test_email}
                        onChange={(e) => setField('test_email', e.target.value)}
                        className="flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-[12.5px] text-ink"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEditorView('preview')
                          setStepParam(3)
                        }}
                        className="rounded-xl border border-line px-3 py-2 text-[12px] font-medium text-ink hover:bg-surface-2"
                      >
                        Preview here
                      </button>
                      <button
                        type="button"
                        disabled={testEmailBusy || Boolean(deliveryUnavailableReason) || !String(form.subject ?? '').trim() || !String(form.content ?? '').replace(/<[^>]*>/g, '').trim() || !String(form.from_name ?? '').trim()}
                        onClick={() => void sendTestEmail()}
                        className="rounded-xl bg-accent px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-accent-hover"
                      >
                        {testEmailBusy ? 'Sending…' : 'Send test'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Navigation (Screenshots 3-10) */}
      <div className="border-t border-line bg-surface px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="text-[12px] text-muted">Draft changes are saved when you choose Save draft.</div>
          <div className="flex items-center gap-3">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setStepParam(currentStep - 1)}
                className="rounded-xl border border-line px-4 py-2 text-[12.5px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
              >
                Back
              </button>
            )}
            <button
              type="button"
              disabled={busy || saveDraftBusy}
              onClick={() => void saveDraft()}
              className="rounded-xl border border-line px-4 py-2 text-[12.5px] font-semibold text-ink hover:bg-surface-2 disabled:opacity-50"
            >
              {saveDraftBusy ? 'Saving…' : 'Save draft'}
            </button>
            {currentStep < 4 && (
              <button
                type="button"
                onClick={() => setStepParam(currentStep + 1)}
                className="flex items-center gap-1 rounded-xl bg-accent px-5 py-2 text-[12.5px] font-semibold text-white shadow-sm hover:bg-accent-hover transition"
              >
                <span>Next</span>
                <ChevronDown size={14} className="-rotate-90" />
              </button>
            )}
            {currentStep === 4 && (
              <button
                type="button"
                onClick={() => setStepParam(5)}
                className="flex items-center gap-1 rounded-xl bg-accent px-5 py-2 text-[12.5px] font-semibold text-white shadow-sm hover:bg-accent-hover transition"
              >
                <span>Continue to send</span>
                <ChevronDown size={14} className="-rotate-90" />
              </button>
            )}
            {currentStep === 5 && (
              <button
                type="button"
                disabled={busy || Boolean(deliveryUnavailableReason) || previewBusy || audienceCount === 0}
                onClick={() => void handleLaunchCampaign()}
                className="flex items-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-[13px] font-semibold text-white shadow-md hover:bg-accent-hover disabled:opacity-50 transition"
              >
                <Send size={14} />
                <span>{busy ? (form.send_timing === 'schedule' ? 'Scheduling…' : 'Sending…') : deliveryUnavailableReason ? 'Connect Gmail to send' : previewBusy ? 'Checking audience…' : audienceCount === 0 ? 'Choose eligible recipients' : form.send_timing === 'schedule' ? 'Schedule campaign' : 'Send now'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   3. HIGH-END 16-METRIC CAMPAIGN DETAIL / ANALYTICS SCREEN (Screenshot 13)
   ========================================================================= */

export function CampaignDetailPage({ id }: { id: string }) {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [activeMetricTab, setActiveMetricTab] = useState<'accepted' | 'opened' | 'clicked' | 'failed' | 'attempted'>('accepted')
  const [searchRecipients, setSearchRecipients] = useState('')
  const [recipientPage, setRecipientPage] = useState(1)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const { data, loading, error, reload } = useFetch<{
    record: Row
    activity: Row[]
    recipients?: Row[]
  }>(`/api/resources/campaigns/${id}`)
  const recipientParams = new URLSearchParams({
    page: String(recipientPage),
    limit: '25',
    status: activeMetricTab,
    q: searchRecipients,
  })
  const recipientResult = useFetch<{ data: Row[]; total: number; page: number; limit: number }>(
    `/api/campaigns/${id}/recipients?${recipientParams.toString()}`,
  )

  useEffect(() => {
    if (document.visibilityState === 'visible') {
      void reload()
      void recipientResult.reload()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void reload()
        void recipientResult.reload()
      }
    }
    const timer = window.setInterval(onVisible, 15000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reload, recipientResult.reload])

  if (loading) return <Spinner label="Loading campaign analytics…" />
  if (error || !data?.record) return <ErrorState message={error?.message ?? 'Campaign not found.'} onRetry={reload} />

  const c = data.record
  const recipients = recipientResult.data?.data ?? []
  const recipientTotal = Number(recipientResult.data?.total ?? 0)
  const recipientLimit = Number(recipientResult.data?.limit ?? 25)
  const recipientPageCount = Math.max(1, Math.ceil(recipientTotal / recipientLimit))

  // Report only stored counters and tracked recipient events. Gmail acceptance does not
  // prove that a message reached the recipient's inbox.
  const sent = Number(c.sent_count) || 0
  const accepted = Number(c.delivered) || 0
  const opened = Number(c.opened) || 0
  const clicked = Number(c.clicked) || 0
  const openRate = accepted > 0 ? ((opened / accepted) * 100).toFixed(1) : '—'
  const clickRate = accepted > 0 ? ((clicked / accepted) * 100).toFixed(1) : '—'
  const audience = Number(c.audience_count) || 0
  const failed = Number(c.failed_count) || 0
  const skipped = Number(c.suppressed_count || 0)

  // These values are backed by campaign counters or tracked recipient events.
  const metricCards = [
    { label: 'ATTEMPTED', value: sent, color: 'text-accent bg-accent/10 border-accent/20' },
    { label: 'ACCEPTED BY PROVIDER', value: accepted, color: 'text-blue-600 bg-blue-500/10 border-blue-500/20' },
    { label: 'OPENED', value: opened, color: 'text-rose-600 bg-rose-500/10 border-rose-500/20' },
    { label: 'CLICKED LINK', value: clicked, color: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20' },
    { label: 'OPEN RATE', value: `${openRate}%`, color: 'text-amber-600 bg-amber-500/10 border-amber-500/20' },
    { label: 'CLICK RATE', value: `${clickRate}%`, color: 'text-blue-600 bg-blue-500/10 border-blue-500/20' },
    { label: 'AUDIENCE', value: audience, color: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20' },
    { label: 'FAILED', value: failed, color: 'text-amber-600 bg-amber-500/10 border-amber-500/20' },
    { label: 'EXCLUDED AT SEND', value: skipped, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' },
  ]

  const filteredRecipients = recipients

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface font-sans text-ink">
      {/* Top Header & Breadcrumb */}
      <div className="border-b border-line bg-surface px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-bold text-ink leading-tight">{c.name}</h1>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
              <Link to="/" className="hover:text-accent">Home</Link>
              <span>›</span>
              <Link to="/marketing/campaigns" className="hover:text-accent">Campaigns</Link>
              <span>›</span>
              <span className="font-medium text-ink">{c.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/marketing/email-analytics"
              className="flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 text-[12px] font-bold text-accent hover:bg-accent/20 transition"
              title="Global Email Analytics"
            >
              <BarChart2 size={13} />
              <span>Email Analytics</span>
            </Link>
            <button
              onClick={() => reload()}
              className="flex size-8 items-center justify-center rounded-lg border border-line text-muted hover:bg-surface-2 hover:text-ink"
              title="Refresh"
            >
              <RefreshCw size={14} />
            </button>
            <button
              onClick={() => navigate('/marketing/campaigns')}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
            >
              Back to campaigns
            </button>
            <button
              onClick={() => setDeleteConfirmOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[12px] font-medium text-red-600 hover:bg-red-500/20 dark:text-red-400 transition"
              title="Delete campaign"
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto gx-scroll p-6 space-y-6">
        {/* Campaign metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {metricCards.map((m) => (
            <div
              key={m.label}
              className="flex flex-col justify-between rounded-xl border border-line bg-surface p-3 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider uppercase text-muted">
                  {m.label}
                </span>
                <span className={cx('size-2 rounded-full', m.color.split(' ')[0].replace('text-', 'bg-'))} />
              </div>
              <div className="mt-2 text-[20px] font-black text-ink">{m.value}</div>
            </div>
          ))}
        </div>

        {/* Summary from stored campaign counters */}
        <div className="text-[12px] text-muted">
          {sent} recipient{sent === 1 ? '' : 's'} attempted; the email provider accepted {accepted}; {failed} failed; {skipped} excluded at send time. Inbox delivery confirmation and replies are not tracked in this view.
        </div>

        {/* Filters for tracked recipient statuses */}
        <div className="flex flex-wrap items-center gap-1 border-b border-line text-[12.5px]">
          <button
            onClick={() => { setActiveMetricTab('accepted'); setRecipientPage(1) }}
            className={cx(
              'pb-2.5 px-3 font-semibold transition border-b-2',
              activeMetricTab === 'accepted'
                ? 'border-accent text-accent dark:text-accent'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            Accepted ({accepted})
          </button>
          <button
            onClick={() => { setActiveMetricTab('opened'); setRecipientPage(1) }}
            className={cx(
              'pb-2.5 px-3 font-medium transition border-b-2',
              activeMetricTab === 'opened'
                ? 'border-accent text-accent dark:text-accent'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            Opened ({opened})
          </button>
          <button
            onClick={() => { setActiveMetricTab('clicked'); setRecipientPage(1) }}
            className={cx(
              'pb-2.5 px-3 font-medium transition border-b-2',
              activeMetricTab === 'clicked'
                ? 'border-accent text-accent dark:text-accent'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            Clicked link ({clicked})
          </button>
          <button
            onClick={() => { setActiveMetricTab('failed'); setRecipientPage(1) }}
            className={cx(
              'pb-2.5 px-3 font-medium transition border-b-2',
              activeMetricTab === 'failed'
                ? 'border-accent text-accent dark:text-accent'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            Failed ({failed})
          </button>
          <button
            onClick={() => { setActiveMetricTab('attempted'); setRecipientPage(1) }}
            className={cx(
              'pb-2.5 px-3 font-medium transition border-b-2',
              activeMetricTab === 'attempted'
                ? 'border-accent text-accent dark:text-accent'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            Attempted ({sent})
          </button>
        </div>

        {/* Search input for recipients */}
        <div className="relative max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search name or email..."
            aria-label="Search campaign recipients by name or email"
            value={searchRecipients}
            onChange={(e) => { setSearchRecipients(e.target.value); setRecipientPage(1) }}
            className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-[12.5px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        {/* Recipients Activity Breakdown Table (Screenshot 13) */}
        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-line bg-surface-2/60 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input type="checkbox" className="rounded border-line" />
                </th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Provider timestamp</th>
                <th className="px-4 py-3 text-right">Tracked activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredRecipients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[13px] text-muted">
                    {recipientResult.loading ? 'Loading recipient records…' : recipientResult.error ? recipientResult.error.message : 'No recipients match this filter.'}
                  </td>
                </tr>
              ) : (
                filteredRecipients.map((r, i) => (
                  <tr key={r.id || i} className="hover:bg-surface-2/40 transition-colors">
                    <td className="px-4 py-3.5">
                      <input type="checkbox" className="rounded border-line" />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-7 items-center justify-center rounded-full bg-accent/15 text-[11px] font-bold text-accent dark:text-accent uppercase">
                          {String(r.contact_name || r.email || 'C').slice(0, 2)}
                        </span>
                        <span>{r.contact_name || 'Contact'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted">{r.email}</td>
                    <td className="px-4 py-3.5">
                      {r.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                          <span className="size-1.5 rounded-full bg-red-500" />
                          Failed
                        </span>
                      ) : r.status === 'clicked' || r.clicked_at ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Clicked
                        </span>
                      ) : r.status === 'opened' || r.opened_at ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          <span className="size-1.5 rounded-full bg-rose-500" />
                          Opened
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Accepted by provider
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {formatDateTime(r.opened_at || r.clicked_at || r.delivered_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {r.opened_at ? <span className="text-[11px] font-medium text-rose-600">Opened</span> : null}
                        {r.clicked_at ? <span className="text-[11px] font-medium text-emerald-600">Clicked</span> : null}
                        {!r.opened_at && !r.clicked_at ? <span className="text-[11px] text-muted">—</span> : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="border-t border-line bg-surface-2/40 px-4 py-2.5 text-[11.5px] text-muted">
            <div className="flex items-center justify-between gap-4">
              <span>
                Showing {recipientTotal === 0 ? 0 : (recipientPage - 1) * recipientLimit + 1}–{Math.min(recipientPage * recipientLimit, recipientTotal)} of {recipientTotal} recipient records
              </span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setRecipientPage((page) => Math.max(1, page - 1))} disabled={recipientPage <= 1 || recipientResult.loading} className="rounded border border-line px-2 py-1 text-ink disabled:opacity-40">Previous</button>
                <span>Page {recipientPage} of {recipientPageCount}</span>
                <button type="button" onClick={() => setRecipientPage((page) => Math.min(recipientPageCount, page + 1))} disabled={recipientPage >= recipientPageCount || recipientResult.loading} className="rounded border border-line px-2 py-1 text-ink disabled:opacity-40">Next</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title={`Delete campaign "${c.name}"?`}
        message="This campaign and its analytics will be moved to trash. You can restore it from Trash if needed."
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={async () => {
          setDeleting(true)
          try {
            await del(`/api/resources/campaigns/${c.id}`)
            toast('Campaign deleted successfully.', 'good')
            navigate('/marketing/campaigns')
          } catch (err: any) {
            toast(err?.message ?? 'Failed to delete campaign.', 'bad')
            setDeleting(false)
          }
        }}
        loading={deleting}
      />
    </div>
  )
}
