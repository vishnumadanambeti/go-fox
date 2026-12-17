import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquarePlus,
  Phone,
  Target,
  Ticket,
  User,
  X,
} from 'lucide-react'
import { get, patch, post, type Row } from '../lib/api'
import { useApp } from '../lib/app-context'
import { formatDate, money, timeAgo, titleCase } from '../lib/format'
import { useNavigate } from '../lib/router'
import { Badge, Button, Spinner, StatusBadge } from './ui'

export type ContextEntityType = 'contacts' | 'companies' | 'leads' | 'deals' | 'tasks' | 'tickets'

type ContextPanelTarget = {
  entity: ContextEntityType
  id: string
  onUpdated?: () => void
}

type ContextPanelValue = {
  target: ContextPanelTarget | null
  openContextPanel: (entity: ContextEntityType, id: string, onUpdated?: () => void) => void
  closeContextPanel: () => void
}

const ContextPanelContext = createContext<ContextPanelValue | null>(null)

export function useContextPanel(): ContextPanelValue {
  const ctx = useContext(ContextPanelContext)
  if (!ctx) {
    return {
      target: null,
      openContextPanel: () => undefined,
      closeContextPanel: () => undefined,
    }
  }
  return ctx
}

const ENTITY_META: Record<ContextEntityType, { label: string; singular: string; fullPath: (id: string) => string }> = {
  contacts: { label: 'Contact', singular: 'contact', fullPath: (id) => `/contacts/${id}` },
  companies: { label: 'Company', singular: 'company', fullPath: (id) => `/companies/${id}` },
  leads: { label: 'Lead', singular: 'lead', fullPath: (id) => `/leads/${id}` },
  deals: { label: 'Deal', singular: 'deal', fullPath: (id) => `/sales/deals/${id}` },
  tasks: { label: 'Task', singular: 'task', fullPath: () => '/sales/tasks' },
  tickets: { label: 'Ticket', singular: 'ticket', fullPath: (id) => `/support/tickets/${id}` },
}

const STATUS_OPTIONS: Partial<Record<ContextEntityType, string[]>> = {
  contacts: ['active', 'lead', 'customer', 'inactive'],
  leads: ['new', 'contacted', 'qualified', 'unqualified', 'converted'],
  tickets: ['open', 'pending', 'resolved', 'closed'],
  tasks: ['open', 'in_progress', 'completed'],
}

export function ContextPanelProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<ContextPanelTarget | null>(null)

  const openContextPanel = useCallback((entity: ContextEntityType, id: string, onUpdated?: () => void) => {
    if (!id) return
    setTarget({ entity, id, onUpdated })
  }, [])

  const closeContextPanel = useCallback(() => {
    setTarget(null)
  }, [])

  return (
    <ContextPanelContext.Provider value={{ target, openContextPanel, closeContextPanel }}>
      {children}
      {target ? <ContextPanelDrawer target={target} onClose={closeContextPanel} /> : null}
    </ContextPanelContext.Provider>
  )
}

function ContextPanelDrawer({ target, onClose }: { target: ContextPanelTarget; onClose: () => void }) {
  const { toast, me } = useApp()
  const navigate = useNavigate()
  const [record, setRecord] = useState<Row | null>(null)
  const [activities, setActivities] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [noteBody, setNoteBody] = useState('')

  const meta = ENTITY_META[target.entity]
  const currency = me?.currency || 'USD'

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await get<{ record?: Row; activities?: Row[]; notes?: Row[] } & Row>(
        `/api/resources/${target.entity}/${target.id}`,
      )
      const rec = (res.record ?? res) as Row
      setRecord(rec)
      const acts = Array.isArray(res.activities)
        ? res.activities
        : Array.isArray(rec.activities)
          ? (rec.activities as Row[])
          : []
      setActivities(acts)
    } catch (err: any) {
      setError(err?.message ?? 'Could not load record details.')
    } finally {
      setLoading(false)
    }
  }, [target.entity, target.id])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleStatusChange = async (nextStatus: string) => {
    if (!record) return
    setBusy(true)
    try {
      await patch(`/api/resources/${target.entity}/${target.id}`, { status: nextStatus })
      setRecord({ ...record, status: nextStatus })
      toast(`${meta.label} updated to ${titleCase(nextStatus)}.`, 'good')
      target.onUpdated?.()
    } catch (err: any) {
      toast(err?.message ?? 'Could not update status.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!noteBody.trim()) return
    setBusy(true)
    try {
      await post('/api/resources/notes', {
        body: noteBody.trim(),
        entity_type: meta.singular,
        entity_id: target.id,
      })
      setNoteBody('')
      toast('Note added.', 'good')
      await loadDetail()
      target.onUpdated?.()
    } catch (err: any) {
      toast(err?.message ?? 'Could not save note.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const displayName = record
    ? String(
        record.title ||
          record.subject ||
          record.name ||
          `${record.first_name ?? ''} ${record.last_name ?? ''}`.trim() ||
          `${meta.label} #${target.id.slice(0, 6)}`,
      )
    : `Loading ${meta.label}...`

  const statusChoices = STATUS_OPTIONS[target.entity]

  const content = (
    <>
      <div className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[1px]" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${meta.label} details`}
        className="fixed right-0 top-0 bottom-0 z-50 flex w-[min(460px,95vw)] flex-col border-l border-line bg-surface shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge tone="accent">{meta.label}</Badge>
              {record?.status ? <StatusBadge value={record.status} /> : null}
            </div>
            <h2 className="mt-1.5 truncate text-[16px] font-semibold text-ink">{displayName}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                onClose()
                navigate(meta.fullPath(target.id))
              }}
              title="Open full record page"
            >
              <ExternalLink size={13} /> Open
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto gx-scroll p-5 space-y-5">
          {loading ? (
            <Spinner label={`Loading ${meta.label.toLowerCase()}...`} />
          ) : error || !record ? (
            <div className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-[13px] text-danger">
              {error ?? 'Record unavailable.'}
            </div>
          ) : (
            <>
              {/* Quick Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/50 p-3">
                {target.entity === 'tasks' ? (
                  <Button
                    size="sm"
                    variant={record.status === 'completed' ? 'default' : 'primary'}
                    disabled={busy}
                    onClick={() => handleStatusChange(record.status === 'completed' ? 'open' : 'completed')}
                  >
                    <CheckCircle2 size={14} />
                    {record.status === 'completed' ? 'Reopen Task' : 'Mark Complete'}
                  </Button>
                ) : statusChoices ? (
                  <label className="flex items-center gap-2 text-[12px] font-medium text-muted">
                    <span>Status:</span>
                    <select
                      aria-label="Update status"
                      disabled={busy}
                      value={String(record.status ?? statusChoices[0])}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="h-8 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink outline-none focus:border-accent"
                    >
                      {statusChoices.map((s) => (
                        <option key={s} value={s}>
                          {titleCase(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                {record.priority ? (
                  <Badge tone={record.priority === 'high' || record.priority === 'urgent' ? 'danger' : 'default'}>
                    Priority: {titleCase(record.priority)}
                  </Badge>
                ) : null}
              </div>

              {/* Key Fields Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 text-[12.5px]">
                {record.email ? (
                  <div className="col-span-2 flex items-center gap-2 text-ink">
                    <Mail size={14} className="shrink-0 text-muted" />
                    <span className="truncate">{String(record.email)}</span>
                  </div>
                ) : null}
                {record.phone ? (
                  <div className="col-span-2 flex items-center gap-2 text-ink">
                    <Phone size={14} className="shrink-0 text-muted" />
                    <span>{String(record.phone)}</span>
                  </div>
                ) : null}
                {record.company_name ? (
                  <div className="flex items-center gap-2 text-ink">
                    <Building2 size={14} className="shrink-0 text-muted" />
                    <span className="truncate">{String(record.company_name)}</span>
                  </div>
                ) : null}
                {record.value !== undefined && record.value !== null ? (
                  <div className="flex items-center gap-2 font-semibold text-ink">
                    <Target size={14} className="shrink-0 text-accent" />
                    <span>{money(Number(record.value), currency)}</span>
                  </div>
                ) : null}
                {record.due_at || record.close_date ? (
                  <div className="flex items-center gap-2 text-muted">
                    <Calendar size={14} className="shrink-0" />
                    <span>{formatDate(String(record.due_at ?? record.close_date))}</span>
                  </div>
                ) : null}
                {record.source ? (
                  <div className="flex items-center gap-2 text-muted">
                    <User size={14} className="shrink-0" />
                    <span className="truncate">{String(record.source)}</span>
                  </div>
                ) : null}
                {record.ticket_number ? (
                  <div className="flex items-center gap-2 text-muted">
                    <Ticket size={14} className="shrink-0" />
                    <span>#{String(record.ticket_number)}</span>
                  </div>
                ) : null}
              </div>

              {record.description ? (
                <div className="rounded-xl border border-line bg-surface p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">Description</div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-ink">
                    {String(record.description)}
                  </p>
                </div>
              ) : null}

              {/* Quick Note */}
              <form onSubmit={handleAddNote} className="rounded-xl border border-line bg-surface p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                  <MessageSquarePlus size={14} className="text-accent" /> Quick Note
                </div>
                <textarea
                  rows={2}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder={`Add a note to this ${meta.label.toLowerCase()}...`}
                  className="w-full rounded-lg border border-line bg-surface-2/40 p-2.5 text-[12.5px] text-ink outline-none focus:border-accent"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="primary" disabled={busy || !noteBody.trim()}>
                    Save Note
                  </Button>
                </div>
              </form>

              {/* Recent Activity */}
              <div className="space-y-2">
                <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                  Recent Activity ({activities.length})
                </div>
                {activities.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line p-4 text-center text-[12px] text-muted">
                    No activity logged for this record yet.
                  </p>
                ) : (
                  <div className="divide-y divide-line rounded-xl border border-line bg-surface">
                    {activities.slice(0, 8).map((a) => (
                      <div key={String(a.id)} className="px-3.5 py-2.5 text-[12px]">
                        <div className="font-medium text-ink">{String(a.summary || a.type)}</div>
                        <div className="mt-0.5 text-[11px] text-muted">{timeAgo(String(a.created_at))}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  )

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}
