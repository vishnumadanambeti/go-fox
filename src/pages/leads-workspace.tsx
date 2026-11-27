import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Check,
  ChevronDown,
  Download,
  Edit3,
  ExternalLink,
  Filter,
  GitBranch,
  GripVertical,
  LayoutGrid,
  List as ListIcon,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
  X,
  Zap,
} from 'lucide-react'
import { DragDropProvider, useDraggable, useDroppable } from '@dnd-kit/react'
import { del, get, patch, post, put, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { Avatar, BrandCheckbox, Button, Drawer, EmptyState, Modal, Spinner, StatusBadge, cx } from '../components/ui'
import { AddLeadDrawer } from './crm'

type LeadStage = {
  id: string
  name: string
  slug: string
  outcome: 'OPEN' | 'WON' | 'LOST'
  position: number
  is_active: number
  is_system: number
  color: string
}

type LeadBucket = {
  id: string
  name: string
  type: 'static' | 'dynamic'
  description?: string | null
  criteria?: string | null
  lead_count: number
}

const ALL_CHANNELS = ['Embedded forms', 'Landing pages', 'Meta ads', 'Google ads', 'LinkedIn ads', 'Website']

function KanbanLeadCard({
  lead,
  onOpen,
  onEdit,
  onDelete,
}: {
  lead: Row
  onOpen: (lead: Row) => void
  onEdit: (lead: Row) => void
  onDelete: (lead: Row) => void
}) {
  const { ref, isDragging } = useDraggable({ id: String(lead.id), data: { lead } })
  const fullName = `${lead.first_name ?? ''} ${lead.last_name ?? ''}`.trim() || 'Unnamed Lead'
  const initials = fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      ref={ref}
      onClick={() => onOpen(lead)}
      className={cx(
        'group rounded-2xl border border-line bg-surface p-3.5 shadow-2xs transition-all hover:border-accent/40 hover:shadow-md cursor-pointer select-none',
        isDragging && 'opacity-50 scale-[0.98] shadow-xl ring-2 ring-accent/30',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-bold text-ink">
            {initials || 'LD'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold text-ink">{fullName}</div>
            {lead.job_title ? <div className="truncate text-[11px] text-muted">{String(lead.job_title)}</div> : null}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 border border-amber-200/70">
          {Number(lead.score ?? 55)}
        </span>
      </div>

      {lead.email && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-muted truncate">
          <Mail size={12} className="shrink-0 text-faint" />
          <span className="truncate">{String(lead.email)}</span>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-line/60">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted truncate max-w-[120px]">
          <Briefcase size={11} className="shrink-0 text-faint" />
          <span className="truncate">{String(lead.company_name || 'No company')}</span>
        </div>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {lead.phone ? (
            <a
              href={`tel:${lead.phone}`}
              title={`Call ${lead.phone}`}
              className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-ink transition"
            >
              <Phone size={12} />
            </a>
          ) : null}
          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              title={`Email ${lead.email}`}
              className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-ink transition"
            >
              <Mail size={12} />
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => onEdit(lead)}
            title="Edit lead"
            className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-ink transition cursor-pointer"
          >
            <Edit3 size={12} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(lead)}
            title="Delete lead"
            className="rounded-md p-1 text-muted hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  )
}

function KanbanStageColumn({
  stage,
  leads,
  onAddLead,
  onOpenLead,
  onEditLead,
  onDeleteLead,
}: {
  stage: LeadStage
  leads: Row[]
  onAddLead: (stageSlug: string) => void
  onOpenLead: (lead: Row) => void
  onEditLead: (lead: Row) => void
  onDeleteLead: (lead: Row) => void
}) {
  const { ref, isDropTarget } = useDroppable({ id: stage.slug })

  return (
    <div
      ref={ref}
      className={cx(
        'flex w-[272px] shrink-0 flex-col rounded-2xl border border-line bg-surface-2/40 p-3 transition-colors',
        isDropTarget && 'border-accent bg-accent-soft/30 ring-2 ring-accent/20',
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ backgroundColor: stage.color || '#FF5A1F' }} />
          <span className="text-[12.5px] font-bold text-ink">{stage.name}</span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-muted border border-line">
            {leads.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAddLead(stage.slug)}
          title={`Add lead in ${stage.name}`}
          className="rounded-lg p-1 text-muted hover:bg-surface hover:text-accent transition cursor-pointer"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 space-y-2.5 min-h-[260px]">
        {leads.map((lead) => (
          <KanbanLeadCard
            key={String(lead.id)}
            lead={lead}
            onOpen={onOpenLead}
            onEdit={onEditLead}
            onDelete={onDeleteLead}
          />
        ))}
        {leads.length === 0 && (
          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-line text-[11.5px] text-faint">
            Drop lead here
          </div>
        )}
      </div>
    </div>
  )
}

export function LeadsWorkspace() {
  const { toast } = useApp()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<'all' | 'raw' | 'primary' | 'qualified'>('all')
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>(() => {
    return (localStorage.getItem('gofox_leads_view_mode') as 'kanban' | 'list') || 'kanban'
  })
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'created_at' | 'score' | 'first_name'>('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [datePreset, setDatePreset] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Drawers & Modals
  const [addLeadOpen, setAddLeadOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Row | null>(null)
  const [stagesOpen, setStagesOpen] = useState(false)
  const [bucketsOpen, setBucketsOpen] = useState(false)
  const [automationOpen, setAutomationOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<Row | null>(null)

  // Stage management state
  const [newStageName, setNewStageName] = useState('')
  const [stageBusy, setStageBusy] = useState(false)

  // Bucket management state
  const [createBucketOpen, setCreateBucketOpen] = useState(false)
  const [bucketName, setBucketName] = useState('')
  const [bucketType, setBucketType] = useState<'static' | 'dynamic'>('static')
  const [bucketStatus, setBucketStatus] = useState('all')
  const [bucketSource, setBucketSource] = useState('all')
  const [bucketBusy, setBucketBusy] = useState(false)

  // Automation state
  const [autoRules, setAutoRules] = useState<Record<string, any> | null>(null)
  const [autoBusy, setAutoBusy] = useState(false)
  const [addChannelOpen, setAddChannelOpen] = useState<'convert' | 'promote' | null>(null)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 280)
    return () => clearTimeout(t)
  }, [searchInput])

  const tabStatusMap: Record<string, string | undefined> = {
    all: undefined,
    raw: 'new',
    primary: 'contacted',
    qualified: 'qualified',
  }

  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  queryParams.set('limit', viewMode === 'kanban' ? '100' : '25')
  queryParams.set('sort', sortBy)
  queryParams.set('dir', sortDir)
  if (debouncedSearch) queryParams.set('q', debouncedSearch)
  const effectiveStatus = tabStatusMap[activeTab] ?? (statusFilter !== 'all' ? statusFilter : undefined)
  if (effectiveStatus) queryParams.set('status', effectiveStatus)
  if (datePreset !== 'all') queryParams.set('date_preset', datePreset)

  const { data: leadsData, loading, reload: reloadLeads } = useFetch<{ rows: Row[]; total: number }>(
    `/api/resources/leads?${queryParams.toString()}`,
    [page, viewMode, sortBy, sortDir, debouncedSearch, activeTab, statusFilter, datePreset],
  )
  const { data: allCountData, reload: reloadCounts } = useFetch<{ rows: Row[]; total: number }>(
    '/api/resources/leads?limit=100',
    [],
  )
  const { data: stagesData, reload: reloadStages } = useFetch<{ stages: LeadStage[] }>('/api/leads/stages', [])
  const { data: bucketsData, reload: reloadBuckets } = useFetch<{ buckets: LeadBucket[] }>(
    bucketsOpen ? '/api/leads/buckets' : null,
    [bucketsOpen],
  )

  useEffect(() => {
    if (!automationOpen) return
    get<{ rules: Record<string, any> }>('/api/leads/automation')
      .then((res) => setAutoRules(res.rules))
      .catch(() => undefined)
  }, [automationOpen])

  const leads = leadsData?.rows ?? []
  const totalLeads = leadsData?.total ?? 0
  const stages = useMemo(
    () => (stagesData?.stages ?? []).filter((s) => Number(s.is_active) === 1),
    [stagesData],
  )
  const allStages = stagesData?.stages ?? []
  const buckets = bucketsData?.buckets ?? []

  const tabCounts = useMemo(() => {
    const all = allCountData?.rows ?? []
    return {
      all: allCountData?.total ?? all.length,
      raw: all.filter((l) => String(l.status ?? 'new').toLowerCase() === 'new').length,
      primary: all.filter((l) => String(l.status ?? '').toLowerCase() === 'contacted').length,
      qualified: all.filter((l) => String(l.status ?? '').toLowerCase() === 'qualified').length,
    }
  }, [allCountData])

  const refreshAll = useCallback(() => {
    reloadLeads()
    reloadCounts()
  }, [reloadLeads, reloadCounts])

  // Drag-and-drop stage move
  const handleDragEnd = async (event: any) => {
    const { operation } = event
    const leadId = String(operation?.source?.id ?? '')
    const targetStage = String(operation?.target?.id ?? '')
    if (!leadId || !targetStage) return
    const currentLead = leads.find((l) => String(l.id) === leadId)
    if (!currentLead || String(currentLead.status).toLowerCase() === targetStage.toLowerCase()) return
    try {
      await post(`/api/leads/${leadId}/stage`, { stage: targetStage })
      toast(`Moved lead to ${stages.find((s) => s.slug === targetStage)?.name ?? targetStage}.`, 'good')
      refreshAll()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to move lead stage.', 'bad')
    }
  }

  const handleDeleteLead = async (lead: Row) => {
    try {
      await del(`/api/resources/leads/${lead.id}`)
      toast('Lead moved to trash.', 'good')
      setDeleteConfirm(null)
      refreshAll()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to delete lead.', 'bad')
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return
    try {
      await post('/api/resources/leads/bulk', { action: 'delete', ids: Array.from(selectedIds) })
      toast(`Deleted ${selectedIds.size} lead(s).`, 'good')
      setSelectedIds(new Set())
      refreshAll()
    } catch (err: any) {
      toast(err?.message ?? 'Bulk delete failed.', 'bad')
    }
  }

  const handleAddStage = async () => {
    const name = newStageName.trim()
    if (!name) return
    setStageBusy(true)
    try {
      await post('/api/leads/stages', { name, outcome: 'OPEN' })
      setNewStageName('')
      toast(`Stage "${name}" added.`, 'good')
      reloadStages()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to add stage.', 'bad')
    } finally {
      setStageBusy(false)
    }
  }

  const handleMoveStage = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir
    if (nextIdx < 0 || nextIdx >= allStages.length) return
    const copy = [...allStages]
    const [item] = copy.splice(idx, 1)
    copy.splice(nextIdx, 0, item)
    try {
      await post('/api/leads/stages/reorder', { orderedIds: copy.map((s) => s.id) })
      reloadStages()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to reorder stages.', 'bad')
    }
  }

  const handleCreateBucket = async () => {
    if (!bucketName.trim()) {
      toast('Bucket name is required.', 'bad')
      return
    }
    setBucketBusy(true)
    try {
      await post('/api/leads/buckets', {
        name: bucketName.trim(),
        type: bucketType,
        criteria: bucketType === 'dynamic' ? { status: bucketStatus, source: bucketSource } : {},
      })
      setBucketName('')
      setCreateBucketOpen(false)
      toast('Lead bucket created.', 'good')
      reloadBuckets()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to create bucket.', 'bad')
    } finally {
      setBucketBusy(false)
    }
  }

  const handleSyncBuckets = async () => {
    setBucketBusy(true)
    try {
      await post('/api/leads/buckets/sync', {})
      toast('Synchronized all dynamic buckets.', 'good')
      reloadBuckets()
    } catch (err: any) {
      toast(err?.message ?? 'Sync failed.', 'bad')
    } finally {
      setBucketBusy(false)
    }
  }

  const handleSaveAutomation = async (msg: string) => {
    if (!autoRules) return
    setAutoBusy(true)
    try {
      await put('/api/leads/automation', autoRules)
      toast(msg, 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save rules.', 'bad')
    } finally {
      setAutoBusy(false)
    }
  }

  const handleBackfill = async () => {
    setAutoBusy(true)
    try {
      const res = await post<{ converted: number; skipped: number }>('/api/leads/automation/backfill', {})
      toast(`Backfill complete: ${res.converted} converted, ${res.skipped} skipped.`, 'good')
      refreshAll()
    } catch (err: any) {
      toast(err?.message ?? 'Backfill failed.', 'bad')
    } finally {
      setAutoBusy(false)
    }
  }

  return (
    <div className="flex flex-col bg-canvas w-full">
      {/* Top Header Row */}
      <div className="shrink-0 bg-surface px-6 pt-5 pb-3 w-full border-b border-line/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[22px] font-bold tracking-tight text-ink">Leads</h1>
              <span className="rounded-full bg-emerald-100/90 text-emerald-800 px-2.5 py-0.5 text-[11.5px] font-bold">
                {tabCounts.all}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted font-medium">
              <Link to="/" className="hover:text-ink">Home</Link>
              <span>&gt;</span>
              <span className="text-ink">Leads</span>
            </div>
          </div>

          {/* Action Icon Strip matching reference */}
          <div className="flex items-center gap-2 flex-wrap">
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2 mr-2">
                <span className="text-[12px] font-semibold text-accent bg-accent-soft px-2.5 py-1 rounded-full">
                  {selectedIds.size} selected
                </span>
                <Button size="sm" variant="danger" onClick={() => void handleBulkDelete()}>
                  <Trash2 size={13} /> Delete
                </Button>
                <Button size="sm" onClick={() => setSelectedIds(new Set())}>Clear</Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setStagesOpen(true)}
              title="Manage Lead Stages"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs cursor-pointer"
            >
              <SlidersHorizontal size={15} />
            </button>
            <button
              type="button"
              onClick={() => setBucketsOpen(true)}
              title="Lead Buckets"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs cursor-pointer"
            >
              <Filter size={15} />
            </button>
            <button
              type="button"
              onClick={() => setAutomationOpen(true)}
              title="Lead Automation"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs cursor-pointer"
            >
              <GitBranch size={15} />
            </button>
            <button
              type="button"
              onClick={() => refreshAll()}
              title="Refresh leads"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Tabs + Search / Filter Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 border-b border-transparent">
            {(
              [
                { key: 'all', label: 'All', count: tabCounts.all },
                { key: 'raw', label: 'Raw', count: tabCounts.raw },
                { key: 'primary', label: 'Primary', count: tabCounts.primary },
                { key: 'qualified', label: 'Qualified', count: tabCounts.qualified },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setActiveTab(t.key)
                  setPage(1)
                }}
                className={cx(
                  'flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-semibold border-b-2 transition cursor-pointer',
                  activeTab === t.key
                    ? 'border-[#FF5A1F] text-[#FF5A1F]'
                    : 'border-transparent text-muted hover:text-ink',
                )}
              >
                <span>{t.label}</span>
                <span className="rounded-full bg-surface-2 px-1.5 py-0.2 text-[10.5px] text-muted">{t.count}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, company, email…"
              className="h-9 w-56 rounded-xl border border-line bg-surface px-3 text-[12.5px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="h-9 rounded-xl border border-line bg-surface px-2.5 text-[12px] font-medium text-ink"
            >
              <option value="all">All Statuses</option>
              {stages.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="h-9 rounded-xl border border-line bg-surface px-2.5 text-[12px] font-medium text-ink"
            >
              <option value="created_at">Sort: Created</option>
              <option value="score">Sort: Score</option>
              <option value="first_name">Sort: Name</option>
            </select>
            <select
              value={datePreset}
              onChange={(e) => {
                setDatePreset(e.target.value)
                setPage(1)
              }}
              className="h-9 rounded-xl border border-line bg-surface px-2.5 text-[12px] font-medium text-ink"
            >
              <option value="all">All Dates</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>

            {/* List / Kanban Switcher */}
            <div className="flex items-center rounded-xl border border-line bg-surface-2/60 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setViewMode('list')
                  localStorage.setItem('gofox_leads_view_mode', 'list')
                }}
                title="List view"
                className={cx(
                  'rounded-lg p-1.5 transition cursor-pointer',
                  viewMode === 'list' ? 'bg-surface text-accent shadow-2xs' : 'text-muted hover:text-ink',
                )}
              >
                <ListIcon size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('kanban')
                  localStorage.setItem('gofox_leads_view_mode', 'kanban')
                }}
                title="Kanban board"
                className={cx(
                  'rounded-lg p-1.5 transition cursor-pointer',
                  viewMode === 'kanban' ? 'bg-surface text-accent shadow-2xs' : 'text-muted hover:text-ink',
                )}
              >
                <LayoutGrid size={14} />
              </button>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setEditingLead(null)
                setAddLeadOpen(true)
              }}
              className="bg-[#FF5A1F] hover:bg-[#E54F17] text-white"
            >
              <Plus size={14} /> Add Lead
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 w-full">
        {loading && leads.length === 0 ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner label="Loading leads…" />
          </div>
        ) : leads.length === 0 && viewMode === 'list' ? (
          <EmptyState
            title="No Leads Yet"
            description="Add your first lead to start building your pipeline."
            action={
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setEditingLead(null)
                  setAddLeadOpen(true)
                }}
              >
                <Plus size={14} /> Add Lead
              </Button>
            }
          />
        ) : viewMode === 'kanban' ? (
          <div className="overflow-x-auto gx-scroll pb-4">
            <DragDropProvider onDragEnd={handleDragEnd}>
              <div className="flex gap-4 min-w-max">
                {stages.map((stage) => {
                  const stageLeads = leads.filter(
                    (l) => String(l.status ?? 'new').toLowerCase() === stage.slug.toLowerCase(),
                  )
                  return (
                    <KanbanStageColumn
                      key={stage.id}
                      stage={stage}
                      leads={stageLeads}
                      onAddLead={(slug) => {
                        setEditingLead({ status: slug } as any)
                        setAddLeadOpen(true)
                      }}
                      onOpenLead={(l) => navigate(`/leads/${l.id}`)}
                      onEditLead={(l) => {
                        setEditingLead(l)
                        setAddLeadOpen(true)
                      }}
                      onDeleteLead={(l) => setDeleteConfirm(l)}
                    />
                  )
                })}
              </div>
            </DragDropProvider>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-surface shadow-xs overflow-x-auto gx-scroll">
            <table className="gx-table min-w-[900px] w-full text-left">
              <thead>
                <tr>
                  <th className="w-10 px-4 py-3 text-center">
                    <BrandCheckbox
                      checked={selectedIds.size === leads.length && leads.length > 0}
                      indeterminate={selectedIds.size > 0 && selectedIds.size < leads.length}
                      onChange={() => {
                        if (selectedIds.size === leads.length) setSelectedIds(new Set())
                        else setSelectedIds(new Set(leads.map((l) => String(l.id))))
                      }}
                      ariaLabel="Select all leads"
                    />
                  </th>
                  <th>Lead</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Stage</th>
                  <th>Score</th>
                  <th>Source</th>
                  <th className="text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const id = String(lead.id)
                  const name = `${lead.first_name ?? ''} ${lead.last_name ?? ''}`.trim() || 'Unnamed'
                  return (
                    <tr key={id} className="cursor-pointer" onClick={() => navigate(`/leads/${id}`)}>
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <BrandCheckbox
                          checked={selectedIds.has(id)}
                          onChange={() =>
                            setSelectedIds((prev) => {
                              const next = new Set(prev)
                              if (next.has(id)) next.delete(id)
                              else next.add(id)
                              return next
                            })
                          }
                          ariaLabel={`Select ${name}`}
                        />
                      </td>
                      <td className="font-semibold text-ink">{name}</td>
                      <td>{String(lead.company_name ?? '—')}</td>
                      <td>{String(lead.email ?? '—')}</td>
                      <td>{String(lead.phone ?? '—')}</td>
                      <td>
                        <StatusBadge value={String(lead.status ?? 'new')} />
                      </td>
                      <td className="font-bold tabular-nums">{Number(lead.score ?? 55)}</td>
                      <td>{String(lead.source ?? '—')}</td>
                      <td className="text-right pr-4" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLead(lead)
                              setAddLeadOpen(true)
                            }}
                            className="rounded p-1 text-muted hover:text-ink"
                            title="Edit"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm(lead)}
                            className="rounded p-1 text-muted hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Lead Drawer */}
      <AddLeadDrawer
        open={addLeadOpen}
        record={editingLead}
        onClose={() => setAddLeadOpen(false)}
        onSaved={() => {
          setAddLeadOpen(false)
          refreshAll()
        }}
      />

      {/* Manage Lead Stages Drawer */}
      <Drawer
        open={stagesOpen}
        onClose={() => setStagesOpen(false)}
        title="Manage lead stages"
        subtitle="Customize lead pipeline stages, outcome mappings, and active statuses."
        wide
        footer={
          <div className="flex w-full items-center justify-between text-[12px] text-muted">
            <span>
              <strong className="text-emerald-600">{allStages.length}</strong> stages ·{' '}
              <strong className="text-[#FF5A1F]">{stages.length}</strong> active
            </span>
            <Button size="sm" onClick={() => setStagesOpen(false)}>
              Close
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-surface-2/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Add New Stage</span>
              <span className="font-normal normal-case text-faint">Positioned at bottom by default</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
                placeholder="e.g. Negotiation or Tech Evaluation"
                className="gx-input flex-1"
              />
              <Button size="sm" variant="primary" loading={stageBusy} onClick={() => void handleAddStage()}>
                <Plus size={14} /> Add
              </Button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Pipeline Stages ({allStages.length})
            </div>
            {allStages.map((st, idx) => (
              <div
                key={st.id}
                className={cx(
                  'flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 transition',
                  st.outcome === 'WON'
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : st.outcome === 'LOST'
                      ? 'border-rose-200 bg-rose-50/40'
                      : 'border-line bg-surface',
                )}
              >
                <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMoveStage(idx, -1)}
                      className="text-faint hover:text-ink disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === allStages.length - 1}
                      onClick={() => void handleMoveStage(idx, 1)}
                      className="text-faint hover:text-ink disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                  <input
                    type="text"
                    defaultValue={st.name}
                    onBlur={async (e) => {
                      const val = e.target.value.trim()
                      if (val && val !== st.name) {
                        await patch(`/api/leads/stages/${st.id}`, { name: val })
                        reloadStages()
                      }
                    }}
                    className="gx-input h-9 flex-1 text-[13px] font-medium"
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <select
                    value={st.outcome}
                    onChange={async (e) => {
                      await patch(`/api/leads/stages/${st.id}`, { outcome: e.target.value })
                      reloadStages()
                    }}
                    className="gx-select h-9 text-[12px] font-semibold"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="WON">WON</option>
                    <option value="LOST">LOST</option>
                  </select>

                  <button
                    type="button"
                    disabled={Boolean(st.is_system)}
                    onClick={async () => {
                      await patch(`/api/leads/stages/${st.id}`, { is_active: st.is_active ? 0 : 1 })
                      reloadStages()
                    }}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer',
                      st.is_active ? 'bg-orange-50 text-[#FF5A1F]' : 'bg-surface-2 text-muted',
                      st.is_system && 'opacity-70 cursor-not-allowed',
                    )}
                  >
                    <span>{st.is_active ? 'Active' : 'Inactive'}</span>
                    {st.is_system ? <Lock size={11} /> : null}
                  </button>

                  {!st.is_system && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await del(`/api/leads/stages/${st.id}`)
                          reloadStages()
                        } catch (err: any) {
                          toast(err?.message ?? 'Cannot delete stage.', 'bad')
                        }
                      }}
                      className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Delete stage"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Lead Buckets Drawer */}
      <Drawer
        open={bucketsOpen}
        onClose={() => setBucketsOpen(false)}
        title="Lead Buckets"
        subtitle="Static buckets hold leads you add manually. Dynamic buckets auto-include leads matching real-time filter rules."
        wide
        footer={
          <div className="flex w-full items-center justify-between text-[12px] text-muted">
            <span>
              {buckets.length} Buckets · {buckets.filter((b) => b.type === 'dynamic').length} Dynamic ·{' '}
              {buckets.filter((b) => b.type === 'static').length} Static
            </span>
            <Button size="sm" onClick={() => setBucketsOpen(false)}>
              Close
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => setCreateBucketOpen((v) => !v)}
              className="flex-1 bg-[#FF5A1F] hover:bg-[#E54F17] text-white"
            >
              {createBucketOpen ? <X size={14} /> : <Plus size={14} />}
              <span>{createBucketOpen ? 'Cancel' : 'Create Bucket'}</span>
            </Button>
            <Button size="sm" onClick={() => void handleSyncBuckets()} loading={bucketBusy} className="flex-1">
              <RefreshCw size={14} /> Sync All Dynamic
            </Button>
          </div>

          {createBucketOpen && (
            <div className="rounded-2xl border border-line bg-surface-2/40 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={bucketName}
                  onChange={(e) => setBucketName(e.target.value)}
                  placeholder="Bucket name…"
                  className="gx-input sm:col-span-2"
                />
                <select
                  value={bucketType}
                  onChange={(e) => setBucketType(e.target.value as 'static' | 'dynamic')}
                  className="gx-select"
                >
                  <option value="static">Static</option>
                  <option value="dynamic">Dynamic</option>
                </select>
              </div>
              {bucketType === 'dynamic' && (
                <div className="grid grid-cols-2 gap-2">
                  <select value={bucketStatus} onChange={(e) => setBucketStatus(e.target.value)} className="gx-select">
                    <option value="all">Any Status</option>
                    {stages.map((s) => (
                      <option key={s.id} value={s.slug}>
                        Status: {s.name}
                      </option>
                    ))}
                  </select>
                  <select value={bucketSource} onChange={(e) => setBucketSource(e.target.value)} className="gx-select">
                    <option value="all">Any Source</option>
                    {ALL_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        Source: {ch}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <Button size="sm" variant="primary" loading={bucketBusy} onClick={() => void handleCreateBucket()}>
                Save Bucket
              </Button>
            </div>
          )}

          {buckets.length === 0 ? (
            <div className="py-14 text-center text-[13px] text-muted">
              <Filter size={28} className="mx-auto mb-2 text-faint" />
              <div className="font-semibold text-ink">No buckets yet</div>
              <div className="text-[12px] text-faint mt-1">Create one above to group your leads.</div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {buckets.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded-2xl border border-line bg-surface p-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[13.5px] text-ink">{b.name}</span>
                      <span
                        className={cx(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                          b.type === 'dynamic' ? 'bg-indigo-50 text-indigo-700' : 'bg-surface-2 text-muted',
                        )}
                      >
                        {b.type}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-muted mt-0.5">{b.lead_count} lead(s)</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await del(`/api/leads/buckets/${b.id}`)
                      reloadBuckets()
                    }}
                    className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Drawer>

      {/* Lead Automation Drawer */}
      <Drawer
        open={automationOpen}
        onClose={() => setAutomationOpen(false)}
        title="Lead automation"
        subtitle="Configure automatic lead promotion and contact conversion rules."
        wide
      >
        {!autoRules ? (
          <div className="py-12 flex justify-center">
            <Spinner label="Loading automation rules…" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Section A: Auto-promote to contacts */}
            <div className="rounded-2xl border border-line bg-surface p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[14px] font-bold text-ink">Auto-promote to contacts</div>
                  <div className="text-[11.5px] text-muted">Automatically turn qualified leads into contacts.</div>
                </div>
                <label className="flex items-center gap-2 text-[12px] font-semibold cursor-pointer">
                  <span>Enable auto-convert</span>
                  <BrandCheckbox
                    checked={Boolean(autoRules.auto_convert_enabled)}
                    onChange={(v) => setAutoRules({ ...autoRules, auto_convert_enabled: v })}
                    ariaLabel="Enable auto-convert"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
                <label className="flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.convert_require_email)}
                    onChange={(v) => setAutoRules({ ...autoRules, convert_require_email: v })}
                    ariaLabel="Require email"
                  />
                  <span>Require email</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.convert_create_deal)}
                    onChange={(v) => setAutoRules({ ...autoRules, convert_create_deal: v })}
                    ariaLabel="Create deal on convert"
                  />
                  <span>Create deal on convert</span>
                </label>
                <label className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.convert_skip_existing_email)}
                    onChange={(v) => setAutoRules({ ...autoRules, convert_skip_existing_email: v })}
                    ariaLabel="Skip existing contact email"
                  />
                  <span>Skip if a contact with the same email already exists</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
                <Button
                  size="sm"
                  disabled={!autoRules.auto_convert_enabled}
                  loading={autoBusy}
                  onClick={() => void handleBackfill()}
                >
                  <RefreshCw size={13} /> Backfill qualified leads
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  loading={autoBusy}
                  onClick={() => void handleSaveAutomation('Auto-convert rules saved.')}
                >
                  Save auto-convert rules
                </Button>
              </div>
            </div>

            {/* Section B: Auto-promote to primary */}
            <div className="rounded-2xl border border-line bg-surface p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[14px] font-bold text-ink">Auto-promote to primary</div>
                  <div className="text-[11.5px] text-muted">Promote raw leads to primary leads when they meet your rules.</div>
                </div>
                <label className="flex items-center gap-2 text-[12px] font-semibold cursor-pointer">
                  <span>Enable global auto-promote</span>
                  <BrandCheckbox
                    checked={Boolean(autoRules.auto_promote_enabled)}
                    onChange={(v) => setAutoRules({ ...autoRules, auto_promote_enabled: v })}
                    ariaLabel="Enable global auto-promote"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
                <label className="flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.promote_require_email)}
                    onChange={(v) => setAutoRules({ ...autoRules, promote_require_email: v })}
                    ariaLabel="Promote require email"
                  />
                  <span>Require email</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.promote_require_phone)}
                    onChange={(v) => setAutoRules({ ...autoRules, promote_require_phone: v })}
                    ariaLabel="Promote require phone"
                  />
                  <span>Require phone</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.promote_require_name_or_company)}
                    onChange={(v) => setAutoRules({ ...autoRules, promote_require_name_or_company: v })}
                    ariaLabel="Require name or company"
                  />
                  <span>Require name or company</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-line p-2.5 cursor-pointer">
                  <BrandCheckbox
                    checked={Boolean(autoRules.promote_block_duplicates)}
                    onChange={(v) => setAutoRules({ ...autoRules, promote_block_duplicates: v })}
                    ariaLabel="Block suspected duplicates"
                  />
                  <span>Block suspected duplicates</span>
                </label>
              </div>

              <div className="space-y-2">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-faint">Channels</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(autoRules.promote_channels ?? []).map((ch: string) => (
                    <span
                      key={ch}
                      className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent"
                    >
                      <span>{ch}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAutoRules({
                            ...autoRules,
                            promote_channels: (autoRules.promote_channels ?? []).filter((c: string) => c !== ch),
                          })
                        }
                        className="cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                  {ALL_CHANNELS.filter((c) => !(autoRules.promote_channels ?? []).includes(c)).length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (!e.target.value) return
                        setAutoRules({
                          ...autoRules,
                          promote_channels: [...(autoRules.promote_channels ?? []), e.target.value],
                        })
                      }}
                      className="gx-select h-7 text-[11px]"
                    >
                      <option value="">+ Add channel</option>
                      {ALL_CHANNELS.filter((c) => !(autoRules.promote_channels ?? []).includes(c)).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-line">
                <Button
                  size="sm"
                  variant="primary"
                  loading={autoBusy}
                  onClick={() => void handleSaveAutomation('Lead promotion rules saved.')}
                >
                  Save rules
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete Lead Confirmation */}
      <Modal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Lead"
        footer={
          <>
            <Button size="sm" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={() => deleteConfirm && void handleDeleteLead(deleteConfirm)}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          Move <strong className="text-ink">{deleteConfirm?.first_name} {deleteConfirm?.last_name}</strong> to trash?
        </p>
      </Modal>
    </div>
  )
}
