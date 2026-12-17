import { useEffect, useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, ArrowUpDown, BookOpen, Building2, Calendar, Check, CheckCircle2, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, Copy, DollarSign, Download, ExternalLink, FileText, Filter, Globe, History, Layers, LayoutGrid, List, Mail, MapPin, Maximize2, MessageSquare, PanelRightOpen, Pencil, Phone, Plus, PlusCircle, RefreshCw, Search, Send, Settings2, Share2, SlidersHorizontal, Sparkles, Star, Trash2, Upload, UploadCloud, User, UserCheck, UserPlus, X } from 'lucide-react'
import { del, get, patch, post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { titleCase } from '../lib/format'
import { Link, useNavigate } from '../lib/router'
import { formatDate, formatDateTime, initials, money } from '../lib/format'
import { Avatar, Badge, BrandCheckbox, Button, Card, Drawer, EmptyState, FormRow, Modal, Spinner, StatusBadge, Tabs, TagChipsInput, cx, isValidClientEmail } from '../components/ui'
import { LeadsWorkspace } from './leads-workspace'
import { ListsWorkspace } from './lists-workspace'
import { ActivityFeed, FieldValue, RelatedList, ResourcePage } from '../components/resource'
import { useContextPanel } from '../components/ContextPanel'
import {
  ManageColumnsModal,
  DEFAULT_VISIBLE_COLUMNS,
  ALL_CONTACT_COLUMNS,
} from '../components/contacts/ManageColumnsModal'
import { AdvancedFilterDrawer } from '../components/contacts/AdvancedFilterDrawer'
import { ImportHistoryDrawer } from '../components/contacts/ImportHistoryDrawer'
import { AddTaskSlideOver } from '../components/contacts/AddTaskSlideOver'
import { EmailDiscoveryModal } from '../components/contacts/EmailDiscoveryModal'
import type { FilterGroup } from '../worker/filter-engine'

/* ==========================================================================
   COMPANIES MODULE (Competitor Pages 6 & 7)
   ========================================================================== */

export function CompaniesPage() {
  return (
    <ResourcePage
      entity="companies"
      title="Companies"
      subtitle="Organizations you sell to and support"
      breadcrumb={
        <span className="flex items-center gap-1.5 text-[11.5px] text-muted">
          <Link to="/" className="hover:text-ink">Home</Link>
          <span>/</span>
          <span className="font-semibold text-ink">Companies</span>
        </span>
      }
      renderDrawer={({ open, record, onClose, onSaved }) => (
        <AddCompanyDrawer open={open} record={record} onClose={onClose} onSaved={onSaved} />
      )}
    />
  )
}

export function AddCompanyDrawer({
  open,
  record,
  onClose,
  onSaved,
}: {
  open: boolean
  record: Row | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast, meta } = useApp()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({
    name: record?.name ?? '',
    domain: record?.domain ?? '',
    industry: record?.industry ?? 'Software',
    size: record?.size ?? '11-50',
    rating: record?.rating ?? 4,
    phone: record?.phone ?? '',
    email: record?.email ?? '',
    address: record?.address ?? '',
    city: record?.city ?? '',
    state: record?.state ?? '',
    country: record?.country ?? 'United States',
    owner_id: record?.owner_id ?? meta?.currentUser.id ?? '',
    tags: record?.tags ?? 'customer',
    description: record?.description ?? '',
  })

  const save = async () => {
    if (!String(form.name).trim()) {
      toast('Company name is required.', 'bad')
      return
    }
    setBusy(true)
    try {
      if (record?.id) {
        await patch(`/api/resources/companies/${record.id}`, form)
        toast('Company updated successfully.', 'good')
      } else {
        await post('/api/resources/companies', form)
        toast('Company created successfully.', 'good')
      }
      onSaved()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save company.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={record ? 'Edit Company' : 'Add Company'}
      subtitle="Enter company organization details and contact info"
      wide
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={() => void save()} loading={busy}>
            {record ? 'Save Changes' : 'Create Company'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-[13px]">
        {/* Basic Info */}
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Basic Information</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormRow label="Company Name *">
              <input
                className="gx-input"
                placeholder="Acme Corporation"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </FormRow>
            <FormRow label="Website / Domain">
              <input
                className="gx-input"
                placeholder="acme.com"
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
              />
            </FormRow>
            <FormRow label="Industry">
              <select
                className="gx-select"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              >
                {['Logistics', 'Manufacturing', 'Healthcare', 'Financial Services', 'Robotics', 'Media', 'Software', 'Food & Beverage', 'Construction', 'Energy', 'Retail', 'Travel', 'Other'].map(
                  (ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  )
                )}
              </select>
            </FormRow>
            <FormRow label="Company Size">
              <select
                className="gx-select"
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
              >
                {['1-10', '11-50', '51-200', '201-500', '500+'].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} employees
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Phone Number">
              <input
                className="gx-input"
                type="tel"
                placeholder="+1 555 0100"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </FormRow>
            <FormRow label="Company Email">
              <input
                className="gx-input"
                type="email"
                placeholder="contact@acme.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormRow>
          </div>
        </div>

        {/* Address Info */}
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Address Information</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <FormRow label="Street Address">
                <input
                  className="gx-input"
                  placeholder="100 Market Street"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </FormRow>
            </div>
            <FormRow label="City">
              <input
                className="gx-input"
                placeholder="San Francisco"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </FormRow>
            <FormRow label="Country">
              <input
                className="gx-input"
                placeholder="United States"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </FormRow>
          </div>
        </div>

        {/* Ownership & Notes */}
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Ownership & Tags</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormRow label="Account Owner">
              <select
                className="gx-select"
                value={form.owner_id}
                onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
              >
                {(meta?.users ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Tags (comma-separated)">
              <input
                className="gx-input"
                placeholder="customer, high-priority"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </FormRow>
            <div className="sm:col-span-2">
              <FormRow label="Description / Notes">
                <textarea
                  className="gx-input min-h-[70px]"
                  placeholder="Key background, requirements or account summary..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </FormRow>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  )
}

export function CompanyDetailPage({ id }: { id: string }) {
  const { meta, toast } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('activities')
  const [editing, setEditing] = useState(false)
  const [quickTaskOpen, setQuickTaskOpen] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [busy, setBusy] = useState(false)

  const { data, loading, error, reload } = useFetch<{ record: Row; activity: Row[] }>(`/api/resources/companies/${id}`)

  if (loading) return <Spinner label="Loading company 360° profile..." />
  if (error || !data) return <div className="p-6 text-sm text-danger">Company record not found.</div>

  const company = data.record
  const owner = meta?.users.find((u) => u.id === company.owner_id)
  const companyTabs = [
    { key: 'activities', label: 'Activities', count: data.activity?.length ?? 0 },
    { key: 'contacts', label: 'Contacts' },
    { key: 'deals', label: 'Deals' },
    { key: 'tasks', label: 'Tasks' },
    { key: 'notes', label: 'Notes' },
    { key: 'calls', label: 'Calls' },
  ]
  const ratingValue = Number(company.rating)
  const hasRating = company.rating !== null && company.rating !== undefined && String(company.rating).trim() !== '' && Number.isFinite(ratingValue)
  const rating = hasRating ? Math.max(0, Math.min(5, ratingValue)) : 0

  const handleAddNote = async () => {
    if (!newNote.trim()) return
    setBusy(true)
    try {
      await post('/api/resources/activities', {
        entity_type: 'company',
        entity_id: id,
        activity_type: 'note',
        title: 'Note added',
        description: newNote.trim(),
      })
      toast('Note recorded.', 'good')
      setNewNote('')
      reload()
    } catch {
      toast('Could not save note.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
        <div className="flex items-center gap-2">
          <Link to="/companies" className="text-[12px] text-muted hover:text-ink flex items-center gap-1">
            <ArrowLeft size={13} /> Companies
          </Link>
          <span className="text-muted">/</span>
          <span className="text-[14px] font-semibold text-ink">{String(company.name)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href)
                toast('Link copied to clipboard.', 'good')
              }
            }}
          >
            <Share2 size={13} /> Share
          </Button>
          <Button size="sm" onClick={() => setEditing(true)}>
            <Pencil size={13} /> Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={async () => {
              if (confirm('Move this company to trash?')) {
                await del(`/api/resources/companies/${id}`)
                toast('Company moved to trash.', 'good')
                navigate('/companies')
              }
            }}
          >
            <Trash2 size={13} /> Delete
          </Button>
        </div>
      </div>

      <div className="w-full">
        <div className="grid gap-5 p-4 sm:p-5 grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_270px] 2xl:grid-cols-[320px_minmax(0,1fr)_300px] w-full max-w-full">
          <div className="space-y-4">
            <Card className="gx-card-hover p-5 text-center">
              <div className="mx-auto mb-3 grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent text-xl font-bold">
                {initials(String(company.name))}
              </div>
              <h2 className="text-[16px] font-bold text-ink">{company.name}</h2>
              {company.domain ? (
                <a
                  href={`https://${company.domain}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[12px] text-accent hover:underline"
                >
                  <Globe size={12} /> {company.domain} <ExternalLink size={10} />
                </a>
              ) : null}

              {hasRating ? (
                <div className="mt-2.5 flex items-center justify-center gap-1 text-warn">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={14}
                      fill={star <= rating ? 'currentColor' : 'none'}
                      className={star <= rating ? 'text-warn' : 'text-faint'}
                    />
                  ))}
                  <span className="ml-1 text-[11.5px] font-semibold text-muted">({rating.toFixed(1)})</span>
                </div>
              ) : null}

              {company.tags ? (
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {String(company.tags)
                    .split(',')
                    .filter(Boolean)
                    .map((tag) => (
                      <span key={tag} className="gx-badge">
                        {tag.trim()}
                      </span>
                    ))}
                </div>
              ) : null}
              <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-line/70 pt-3">
                <button type="button" onClick={() => setTab('notes')} className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-muted transition hover:bg-surface-2 hover:text-accent" title="Add a note">
                  <FileText size={15} /><span className="text-[10px]">Note</span>
                </button>
                {company.email ? (
                  <a href={`mailto:${company.email}`} className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-muted transition hover:bg-surface-2 hover:text-accent" title="Email company">
                    <Mail size={15} /><span className="text-[10px]">Email</span>
                  </a>
                ) : (
                  <span className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-faint" title="No email on file">
                    <Mail size={15} /><span className="text-[10px]">Email</span>
                  </span>
                )}
                {company.phone ? (
                  <a href={`tel:${company.phone}`} className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-muted transition hover:bg-surface-2 hover:text-accent" title="Call company">
                    <Phone size={15} /><span className="text-[10px]">Call</span>
                  </a>
                ) : (
                  <span className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-faint" title="No phone on file">
                    <Phone size={15} /><span className="text-[10px]">Call</span>
                  </span>
                )}
                <button type="button" onClick={() => setQuickTaskOpen(true)} className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-muted transition hover:bg-surface-2 hover:text-accent" title="Create a task">
                  <Plus size={15} /><span className="text-[10px]">Task</span>
                </button>
              </div>
            </Card>

            {/* Basic Information Card */}
            <Card className="p-4 space-y-3">
              <h3 className="text-[11.5px] font-bold uppercase tracking-wider text-faint">Basic Information</h3>
              <div className="space-y-2 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Industry:</span>
                  <span className="font-medium text-ink">{company.industry ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Company Size:</span>
                  <span className="font-medium text-ink">{company.size ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Phone:</span>
                  <span className="font-medium text-ink">{company.phone ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Email:</span>
                  <span className="font-medium text-ink">{company.email ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Status:</span>
                  <StatusBadge value={company.status} />
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Created:</span>
                  <span className="font-medium text-ink">{formatDate(company.created_at)}</span>
                </div>
              </div>
            </Card>

            {/* Address & Owner Card */}
            <Card className="p-4 space-y-3">
              <h3 className="text-[11.5px] font-bold uppercase tracking-wider text-faint">Location & Ownership</h3>
              <div className="space-y-2 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Address:</span>
                  <span className="font-medium text-ink text-right max-w-[60%]">{company.address ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">City / Country:</span>
                  <span className="font-medium text-ink">
                    {[company.city, company.country].filter(Boolean).join(', ') || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Account Owner:</span>
                  <span className="font-medium text-ink">{owner?.name ?? '—'}</span>
                </div>
              </div>
            </Card>
          </div>

          <div className="min-w-0">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-4">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                    {tab === 'activities' ? 'Relationship timeline' : 'Company records'}
                  </p>
                  <h2 className="mt-1 text-[16px] font-semibold text-ink">
                    {companyTabs.find((item) => item.key === tab)?.label ?? 'Activities'}
                  </h2>
                </div>
                {tab === 'activities' ? (
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
                    {data.activity.length} activities
                  </span>
                ) : null}
              </div>

              <div key={tab} className="gx-fade-up p-5">
                {/* Tab: Activities */}
                {tab === 'activities' ? (
                  <div className="space-y-4">
                    {/* Quick Add Note / Log Activity Box */}
                    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
                      <div className="text-[12px] font-semibold text-muted">Log an activity or quick note</div>
                      <textarea
                        className="gx-input min-h-[64px]"
                        placeholder="Discussed contract terms with executive sponsor..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" variant="primary" onClick={() => void handleAddNote()} loading={busy} disabled={!newNote.trim()}>
                          <Send size={12} /> Post Activity
                        </Button>
                      </div>
                    </div>
                    <ActivityFeed items={data.activity} />
                  </div>
                ) : tab === 'contacts' ? (
                  /* Tab: Contacts */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13px] font-semibold text-ink">Contacts at {company.name}</h4>
                      <div className="flex gap-2">
                        <Button size="sm" variant="primary" onClick={() => navigate(`/contacts?company_id=${id}`)}>
                          <Plus size={13} /> Create Contact
                        </Button>
                      </div>
                    </div>
                    <RelatedList relation={{ entity: 'contacts', foreignKey: 'company_id', label: 'Contacts' }} record={company} />
                  </div>
                ) : tab === 'deals' ? (
                  /* Tab: Deals */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13px] font-semibold text-ink">Deals for {company.name}</h4>
                      <Button size="sm" variant="primary" onClick={() => navigate(`/sales/deals?company_id=${id}`)}>
                        <Plus size={13} /> Add Deal
                      </Button>
                    </div>
                    <RelatedList relation={{ entity: 'deals', foreignKey: 'company_id', label: 'Deals' }} record={company} />
                  </div>
                ) : tab === 'tasks' ? (
                  /* Tab: Tasks */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13px] font-semibold text-ink">Pending & Follow-up Tasks</h4>
                      <Button size="sm" variant="primary" onClick={() => setQuickTaskOpen(true)}>
                        <Plus size={13} /> Add Task
                      </Button>
                    </div>
                    <RelatedList relation={{ entity: 'tasks', foreignKey: 'related_id', label: 'Tasks', extra: { related_type: 'company' } }} record={company} />
                  </div>
                ) : tab === 'notes' ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
                      <textarea
                        className="gx-input min-h-[64px]"
                        placeholder="Add a detailed account note..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" variant="primary" onClick={() => void handleAddNote()} loading={busy} disabled={!newNote.trim()}>
                          Add Note
                        </Button>
                      </div>
                    </div>
                    <RelatedList relation={{ entity: 'notes', foreignKey: 'entity_id', label: 'Notes', extra: { entity_type: 'company' } }} record={company} />
                  </div>
                ) : tab === 'calls' ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13px] font-semibold text-ink">Call Records & Logs</h4>
                      {company.phone ? (
                        <a href={`tel:${company.phone}`} className="gx-btn gx-btn-sm gx-btn-primary">
                          <Phone size={13} /> Call Company
                        </a>
                      ) : null}
                    </div>
                    <RelatedList relation={{ entity: 'calls', foreignKey: 'company_id', label: 'Calls' }} record={company} />
                  </div>
                ) : null}
              </div>
            </Card>
          </div>

          <aside className="min-w-0">
            <Card className="overflow-hidden">
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-semibold text-ink">Associated records</h2>
                <p className="mt-0.5 text-[11px] text-muted">Open a related record type for this company.</p>
              </div>
              <nav className="space-y-0.5 p-2" aria-label="Company associated records">
                {companyTabs.map((item) => {
                  const active = tab === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key)}
                      aria-pressed={active}
                      className={cx(
                        'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] transition',
                        active ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink',
                      )}
                    >
                      <span>{item.label}</span>
                      <span className="flex items-center gap-2">
                        {'count' in item ? <span className="text-[10px]">{item.count}</span> : null}
                        <ChevronRight size={13} />
                      </span>
                    </button>
                  )
                })}
              </nav>
            </Card>
          </aside>
        </div>
      </div>

      <AddCompanyDrawer
        open={editing}
        record={company}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          reload()
        }}
      />
      <QuickTaskModal
        open={quickTaskOpen}
        record={company}
        relatedType="company"
        onClose={() => setQuickTaskOpen(false)}
        onCreated={() => reload()}
      />
    </div>
  )
}

/* ==========================================================================
   LEADS MODULE (Competitor Pages 8 & 9)
   ========================================================================== */

export function LeadsPage() {
  return <LeadsWorkspace />
}

export function AddLeadDrawer({
  open,
  record,
  onClose,
  onSaved,
}: {
  open: boolean
  record: Row | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast, meta } = useApp()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({
    lead_type: record?.lead_type ?? 'person',
    first_name: record?.first_name ?? '',
    last_name: record?.last_name ?? '',
    email: record?.email ?? '',
    phone: record?.phone ?? '',
    company_name: record?.company_name ?? '',
    job_title: record?.job_title ?? '',
    source: record?.source ?? 'Website form',
    industry: record?.industry ?? 'Software',
    value: record?.value ?? 5000,
    currency: record?.currency ?? 'USD',
    birthday: record?.birthday ?? '',
    status: record?.status ?? 'new',
    priority: record?.priority ?? 'medium',
    owner_id: record?.owner_id ?? meta?.currentUser.id ?? '',
    tags: record?.tags ?? 'inbound',
    description: record?.description ?? '',
    photo_url: record?.photo_url ?? record?.avatar_url ?? '',
    avatar_url: record?.avatar_url ?? record?.photo_url ?? '',
  })

  useEffect(() => {
    if (open) {
      setForm({
        lead_type: record?.lead_type ?? 'person',
        first_name: record?.first_name ?? '',
        last_name: record?.last_name ?? '',
        email: record?.email ?? '',
        phone: record?.phone ?? '',
        company_name: record?.company_name ?? '',
        job_title: record?.job_title ?? '',
        source: record?.source ?? 'Website form',
        industry: record?.industry ?? 'Software',
        value: record?.value ?? 5000,
        currency: record?.currency ?? 'USD',
        birthday: record?.birthday ?? '',
        status: record?.status ?? 'new',
        priority: record?.priority ?? 'medium',
        owner_id: record?.owner_id ?? meta?.currentUser.id ?? '',
        tags: record?.tags ?? 'inbound',
        description: record?.description ?? '',
        photo_url: record?.photo_url ?? record?.avatar_url ?? '',
        avatar_url: record?.avatar_url ?? record?.photo_url ?? '',
      })
    }
  }, [record, open, meta?.currentUser.id])

  const save = async () => {
    if (!String(form.first_name).trim()) {
      toast('First name is required.', 'bad')
      return
    }
    setBusy(true)
    try {
      if (record?.id) {
        await patch(`/api/resources/leads/${record.id}`, form)
        toast('Lead updated successfully.', 'good')
      } else {
        await post('/api/resources/leads', form)
        toast('Lead created successfully.', 'good')
      }
      onSaved()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save lead.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={record ? 'Edit Lead' : 'Add Lead'}
      subtitle="Capture prospect details and qualification criteria"
      wide
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={() => void save()} loading={busy}>
            {record ? 'Save Changes' : 'Create Lead'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-[13px]">
        {/* Profile photo upload matching Screenshot 3 */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-line bg-surface-2/40">
          <div className="flex items-center gap-3">
            {form.photo_url || form.avatar_url ? (
              <img
                src={form.photo_url || form.avatar_url}
                alt="Lead avatar"
                className="size-11 rounded-xl object-cover border border-line shadow-2xs"
              />
            ) : (
              <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 font-bold text-sm">
                {form.first_name ? form.first_name.slice(0, 2).toUpperCase() : 'LE'}
              </div>
            )}
            <div>
              <div className="text-[12px] font-semibold text-ink">Profile photo</div>
              <div className="text-[11px] text-muted">JPG, PNG, GIF or WebP · max 2 MB</div>
            </div>
          </div>
          <label className="cursor-pointer rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-accent-hover">
            <Upload size={12} className="inline mr-1.5" />
            <span>Upload photo</span>
            <input
              type="file"
              className="hidden"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onload = (ev) => {
                    const url = ev.target?.result as string
                    setForm((prev: any) => ({ ...prev, photo_url: url, avatar_url: url }))
                    toast('Profile photo updated.', 'good')
                  }
                  reader.readAsDataURL(file)
                }
              }}
            />
          </label>
        </div>

        {/* Lead Type Radio (Page 8 Bottom) */}
        <div className="rounded-xl border border-line bg-surface p-4">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-faint mb-2">Lead Type</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-[13px] font-medium">
              <input
                type="radio"
                name="lead_type"
                value="person"
                checked={form.lead_type === 'person'}
                onChange={() => setForm({ ...form, lead_type: 'person' })}
                className="size-4 accent-[var(--color-accent)]"
              />
              Person
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[13px] font-medium">
              <input
                type="radio"
                name="lead_type"
                value="organization"
                checked={form.lead_type === 'organization'}
                onChange={() => setForm({ ...form, lead_type: 'organization' })}
                className="size-4 accent-[var(--color-accent)]"
              />
              Organization
            </label>
          </div>
        </div>

        {/* Contact Fields */}
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Identity & Contact</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormRow label="First Name *">
              <input
                className="gx-input"
                placeholder="Sarah"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </FormRow>
            <FormRow label="Last Name">
              <input
                className="gx-input"
                placeholder="Connor"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </FormRow>
            <FormRow label="Email Address">
              <input
                className="gx-input"
                type="email"
                placeholder="sarah@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormRow>
            <FormRow label="Phone Number">
              <input
                className="gx-input"
                type="tel"
                placeholder="+1 555 0199"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </FormRow>
            <FormRow label="Company Name">
              <input
                className="gx-input"
                placeholder="TechCorp Innovations"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              />
            </FormRow>
            <FormRow label="Job Title">
              <input
                className="gx-input"
                placeholder="VP of Engineering"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              />
            </FormRow>
          </div>
        </div>

        {/* Commercial & Qualification */}
        <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
          <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Commercial & Qualification</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormRow label="Lead Source">
              <select
                className="gx-select"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              >
                {['Website form', 'Outbound', 'Referral', 'Webinar', 'LinkedIn', 'Google Ads', 'Manual'].map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Industry">
              <input
                className="gx-input"
                placeholder="Software / Logistics"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
            </FormRow>
            <FormRow label="Estimated Value">
              <input
                className="gx-input"
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
              />
            </FormRow>
            <FormRow label="Currency">
              <select
                className="gx-select"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              >
                {['USD', 'EUR', 'GBP', 'INR', 'AED'].map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Date of Birth / Anniversary">
              <input
                className="gx-input"
                type="date"
                value={form.birthday}
                onChange={(e) => setForm({ ...form, birthday: e.target.value })}
              />
            </FormRow>
            <FormRow label="Priority">
              <select
                className="gx-select"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {['low', 'medium', 'high', 'urgent'].map((pr) => (
                  <option key={pr} value={pr}>
                    {pr.toUpperCase()}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Assigned Owner">
              <select
                className="gx-select"
                value={form.owner_id}
                onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
              >
                {(meta?.users ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Tags">
              <input
                className="gx-input"
                placeholder="warm, enterprise"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </FormRow>
            <div className="sm:col-span-2">
              <FormRow label="Lead Notes / Description">
                <textarea
                  className="gx-input min-h-[60px]"
                  placeholder="Notes from initial interaction or qualification call..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </FormRow>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  )
}

export function LeadDetailPage({ id }: { id: string }) {
  const { toast, meta } = useApp()
  const [openConvert, setOpenConvert] = useState(false)
  const [createDeal, setCreateDeal] = useState(true)
  const [dealValue, setDealValue] = useState(5000)
  const [busy, setBusy] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [tab, setTab] = useState('activities')
  const [newNote, setNewNote] = useState('')
  const [aiData, setAiData] = useState<{ score?: number; intent?: string; reasons?: string[]; recommendation?: string } | null>(null)

  const { data, loading, error, reload } = useFetch<{ record: Row; activity: Row[] }>(`/api/resources/leads/${id}`)

  if (loading) return <Spinner label="Loading lead 360° profile..." />
  if (error || !data) return <div className="p-6 text-sm text-danger">Lead record not found.</div>

  const lead = data.record
  const owner = meta?.users.find((u) => u.id === lead.owner_id)

  const stages = [
    { key: 'new', label: 'New' },
    { key: 'contacted', label: 'Contacted' },
    { key: 'qualified', label: 'Qualified' },
    { key: 'proposal', label: 'Proposal' },
    { key: 'won', label: 'Won' },
    { key: 'lost', label: 'Lost' },
  ]

  const currentStageIndex = stages.findIndex((s) => s.key === String(lead.status).toLowerCase())

  const handleStageChange = async (stageKey: string) => {
    try {
      await post(`/api/leads/${id}/stage`, { stage: stageKey })
      toast(`Stage changed to ${stageKey.toUpperCase()}.`, 'good')
      reload()
    } catch {
      toast('Failed to change stage.', 'bad')
    }
  }

  const handleAiScoreRequest = async () => {
    setAiBusy(true)
    try {
      const res = await post<any>(`/api/leads/${id}/ai-score`, {})
      setAiData(res)
      toast(`AI score updated: ${res.score}/100.`, 'good')
      reload()
    } catch {
      toast('Could not analyze AI score.', 'bad')
    } finally {
      setAiBusy(false)
    }
  }

  const convert = async () => {
    setBusy(true)
    try {
      const result = await post<{ contactId: string; dealId: string | null; alreadyConverted?: boolean }>(`/api/leads/${id}/convert`, {
        create_deal: createDeal,
        deal_value: dealValue,
      })
      toast(result.alreadyConverted ? 'This lead was already converted.' : 'Lead converted to Contact and Company!', 'good')
      setOpenConvert(false)
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Conversion failed.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const handleAddNote = async () => {
    if (!newNote.trim()) return
    setBusy(true)
    try {
      await post('/api/resources/activities', {
        entity_type: 'lead',
        entity_id: id,
        activity_type: 'note',
        title: 'Note recorded',
        description: newNote.trim(),
      })
      toast('Note saved.', 'good')
      setNewNote('')
      reload()
    } catch {
      toast('Could not save note.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
        <div className="flex items-center gap-2">
          <Link to="/leads" className="text-[12px] text-muted hover:text-ink flex items-center gap-1">
            <ArrowLeft size={13} /> Leads
          </Link>
          <span className="text-muted">/</span>
          <span className="text-[14px] font-semibold text-ink">
            {lead.first_name} {lead.last_name}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {lead.converted_contact_id ? (
            <Link to={`/contacts/${lead.converted_contact_id}`} className="gx-btn gx-btn-sm gx-btn-primary">
              <Sparkles size={13} /> Converted Contact
            </Link>
          ) : (
            <Button size="sm" variant="primary" onClick={() => setOpenConvert(true)}>
              <Sparkles size={13} /> Convert Lead
            </Button>
          )}
          <Button size="sm" onClick={() => setEditing(true)}>
            <Pencil size={13} /> Edit
          </Button>
          {lead.email ? (
            <a href={`mailto:${lead.email}`} className="gx-btn gx-btn-sm">
              <Mail size={13} /> Email
            </a>
          ) : null}
          {lead.phone ? (
            <a href={`tel:${lead.phone}`} className="gx-btn gx-btn-sm">
              <Phone size={13} /> Call
            </a>
          ) : null}
        </div>
      </div>

      {/* Visual Pipeline Stage Ribbon (Page 9 Top) */}
      <div className="border-b border-line bg-surface-2/40 px-5 py-2.5">
        <div className="flex items-center gap-1 overflow-x-auto">
          {stages.map((st, idx) => {
            const isCurrent = st.key === String(lead.status).toLowerCase()
            const isCompleted = idx < currentStageIndex
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => void handleStageChange(st.key)}
                className={cx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer shrink-0',
                  isCurrent
                    ? 'bg-accent text-white shadow-sm font-semibold'
                    : isCompleted
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-surface text-muted border border-line hover:text-ink'
                )}
              >
                {isCompleted ? <Check size={12} className="text-emerald-600" /> : null}
                <span>{st.label}</span>
                {idx < stages.length - 1 ? <ChevronRight size={12} className="opacity-40" /> : null}
              </button>
            )
          })}
        </div>
      </div>

      {/* AI Score Suggestion Card Banner (Page 9 Top) */}
      <div className="border-b border-line bg-gradient-to-r from-accent-soft/70 via-teal/5 to-surface px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-white shadow-sm">
              <Sparkles size={16} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[13.5px] text-ink">
                  AI Lead Score: {aiData?.score ?? lead.score ?? 85}/100
                </span>
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                  {aiData?.intent ?? (Number(lead.score ?? 85) > 75 ? 'High Intent' : 'Medium Intent')}
                </span>
              </div>
              <p className="text-[12px] text-muted mt-0.5">
                {aiData?.recommendation ??
                  'High priority lead. Recommended immediate executive follow-up and proposal scheduling.'}
              </p>
            </div>
          </div>
          <Button size="sm" variant="ghost" onClick={() => void handleAiScoreRequest()} loading={aiBusy}>
            <Sparkles size={13} className="text-accent" /> Request AI analysis
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full">
        <div className="grid gap-5 p-5 lg:grid-cols-[320px_1fr]">
          {/* Left Column: Lead Info */}
          <div className="space-y-4">
            <Card className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                {lead.photo_url || lead.avatar_url ? (
                  <img
                    src={lead.photo_url || lead.avatar_url}
                    alt=""
                    className="size-12 shrink-0 rounded-xl object-cover border border-line shadow-2xs"
                  />
                ) : (
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent text-lg font-bold">
                    {initials(`${lead.first_name ?? ''} ${lead.last_name ?? ''}`)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-[15px] truncate">
                    {lead.first_name} {lead.last_name}
                  </div>
                  <div className="text-[12px] text-muted truncate">{lead.job_title ?? 'Prospect'}</div>
                </div>
              </div>

              <div className="space-y-2 border-t border-line/60 pt-3 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Company:</span>
                  <span className="font-medium text-ink">{lead.company_name ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Lead Source:</span>
                  <span className="font-medium text-ink">{lead.source ?? 'Website form'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Priority:</span>
                  <Badge tone={lead.priority === 'high' ? 'danger' : lead.priority === 'urgent' ? 'danger' : 'default'}>
                    {String(lead.priority ?? 'medium').toUpperCase()}
                  </Badge>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Deal Value:</span>
                  <span className="font-semibold text-accent">{money(lead.value ?? 5000, lead.currency ?? 'USD')}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Owner:</span>
                  <span className="font-medium text-ink">{owner?.name ?? '—'}</span>
                </div>
              </div>
            </Card>

            <Card className="p-4 space-y-3">
              <h3 className="text-[11.5px] font-bold uppercase tracking-wider text-faint">Contact Details</h3>
              <div className="space-y-2 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Email:</span>
                  <span className="font-medium text-ink truncate">{lead.email ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Phone:</span>
                  <span className="font-medium text-ink">{lead.phone ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Industry:</span>
                  <span className="font-medium text-ink">{lead.industry ?? '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Created:</span>
                  <span className="font-medium text-ink">{formatDate(lead.created_at)}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column: Tabs */}
          <div className="min-w-0">
            <Card className="overflow-hidden">
              <div className="border-b border-line bg-surface">
                <Tabs
                  tabs={[
                    { key: 'activities', label: 'Activities', count: data.activity.length },
                    { key: 'notes', label: 'Notes' },
                    { key: 'calls', label: 'Calls' },
                    { key: 'tasks', label: 'Tasks' },
                    { key: 'files', label: 'Files' },
                    { key: 'email', label: 'Email' },
                    { key: 'sms', label: 'SMS' },
                    { key: 'whatsapp', label: 'WhatsApp' },
                    { key: 'conversion', label: 'Conversion' },
                  ]}
                  active={tab}
                  onChange={setTab}
                  className="px-4"
                />
              </div>

              <div className="p-5">
                {tab === 'activities' ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
                      <textarea
                        className="gx-input min-h-[64px]"
                        placeholder="Log meeting summary or discussion notes..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" variant="primary" onClick={() => void handleAddNote()} loading={busy} disabled={!newNote.trim()}>
                          <Send size={12} /> Post Activity
                        </Button>
                      </div>
                    </div>
                    <ActivityFeed items={data.activity} />
                  </div>
                ) : tab === 'notes' ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
                      <textarea
                        className="gx-input min-h-[64px]"
                        placeholder="Add a private note about this lead..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" variant="primary" onClick={() => void handleAddNote()} loading={busy} disabled={!newNote.trim()}>
                          Save Note
                        </Button>
                      </div>
                    </div>
                    <RelatedList relation={{ entity: 'notes', foreignKey: 'entity_id', label: 'Notes', extra: { entity_type: 'lead' } }} record={lead} />
                  </div>
                ) : tab === 'calls' ? (
                  <RelatedList relation={{ entity: 'calls', foreignKey: 'lead_id', label: 'Calls' }} record={lead} />
                ) : tab === 'tasks' ? (
                  <RelatedList relation={{ entity: 'tasks', foreignKey: 'related_id', label: 'Tasks', extra: { related_type: 'lead' } }} record={lead} />
                ) : tab === 'files' ? (
                  <RelatedList relation={{ entity: 'files', foreignKey: 'lead_id', label: 'Files' }} record={lead} />
                ) : tab === 'email' ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13px] font-semibold text-ink">Email History</h4>
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} className="gx-btn gx-btn-sm gx-btn-primary">
                          <Mail size={13} /> Compose Email
                        </a>
                      ) : null}
                    </div>
                    <RelatedList relation={{ entity: 'emails', foreignKey: 'lead_id', label: 'Emails' }} record={lead} />
                  </div>
                ) : tab === 'sms' ? (
                  <div className="p-4 text-center text-muted text-[13px]">
                    <MessageSquare size={24} className="mx-auto text-faint mb-2" />
                    SMS channel integration ready. No direct SMS messages logged yet.
                  </div>
                ) : tab === 'whatsapp' ? (
                  <div className="p-4 text-center text-muted text-[13px]">
                    <MessageSquare size={24} className="mx-auto text-emerald-500 mb-2" />
                    WhatsApp business messaging ready.
                  </div>
                ) : tab === 'conversion' ? (
                  lead.converted_contact_id ? (
                    <div className="space-y-3 text-[13px]">
                      <p className="text-muted">Lead successfully converted on {formatDate(lead.converted_at, 'long')}.</p>
                      <div className="flex flex-wrap gap-2">
                        <Link to={`/contacts/${lead.converted_contact_id}`} className="gx-btn gx-btn-sm">
                          <User size={13} /> Open Contact
                        </Link>
                        {lead.converted_deal_id ? (
                          <Link to={`/sales/deals/${lead.converted_deal_id}`} className="gx-btn gx-btn-sm">
                            <DollarSign size={13} /> Open Deal
                          </Link>
                        ) : null}
                        {lead.converted_company_id ? (
                          <Link to={`/companies/${lead.converted_company_id}`} className="gx-btn gx-btn-sm">
                            <Building2 size={13} /> Open Company
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Sparkles size={20} />}
                      title="Lead not converted yet"
                      description="Convert this lead to seamlessly generate a permanent contact, link or create the associated company, and optionally launch a deal in your sales pipeline."
                      action={
                        <Button size="sm" variant="primary" onClick={() => setOpenConvert(true)}>
                          Convert Lead Now
                        </Button>
                      }
                    />
                  )
                ) : null}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Convert Lead Modal */}
      <Modal
        open={openConvert}
        onClose={() => setOpenConvert(false)}
        title={`Convert ${lead.first_name} ${lead.last_name ?? ''}`}
        footer={
          <>
            <Button size="sm" onClick={() => setOpenConvert(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={() => void convert()} loading={busy}>
              Confirm Conversion
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-[13px]">
          <p className="text-muted">
            A Contact record will be created. {lead.company_name ? `The company “${lead.company_name}” will be matched or created automatically.` : ''} Conversion is idempotent and will not create duplicate records.
          </p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-[var(--color-accent)]"
              checked={createDeal}
              onChange={(e) => setCreateDeal(e.target.checked)}
            />
            <span>Create a new Deal in the Sales Pipeline</span>
          </label>
          {createDeal ? (
            <FormRow label="Deal Value">
              <input
                className="gx-input"
                type="number"
                value={dealValue}
                onChange={(e) => setDealValue(Number(e.target.value))}
              />
            </FormRow>
          ) : null}
        </div>
      </Modal>

      <AddLeadDrawer
        open={editing}
        record={lead}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          reload()
        }}
      />
    </div>
  )
}

/* ==========================================================================
   CONTACTS MODULE (Competitor Pages 9 Bottom, 10 & 11)
   ========================================================================== */

export function ContactsPage() {
  const { meta, toast } = useApp()
  const navigate = useNavigate()
  const { openContextPanel } = useContextPanel()

  // Navigation / Drawer states
  const [addContactOpen, setAddContactOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<Row | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importHistoryOpen, setImportHistoryOpen] = useState(false)
  const [manageColumnsOpen, setManageColumnsOpen] = useState(false)
  const [advancedFilterOpen, setAdvancedFilterOpen] = useState(false)
  const [emailDiscoveryOpen, setEmailDiscoveryOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Filters & Search
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [listFilter, setListFilter] = useState('all')
  const [datePreset, setDatePreset] = useState('all')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [advancedFilter, setAdvancedFilter] = useState<FilterGroup | null>(null)

  // Floating Dropdown Popover States
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false)
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false)
  const [listDropdownOpen, setListDropdownOpen] = useState(false)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const el = e.target as HTMLElement
      if (!el.closest('.crm-popover-anchor')) {
        setSortDropdownOpen(false)
        setStatusDropdownOpen(false)
        setListDropdownOpen(false)
        setBulkMenuOpen(false)
      }
    }
    window.addEventListener('click', handleOutside)
    return () => window.removeEventListener('click', handleOutside)
  }, [])

  // Pagination
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(25)

  // View Mode: Table vs Grid
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(() => {
    return (localStorage.getItem('gofox_contacts_view_mode') as 'table' | 'grid') || 'table'
  })

  // Selection for Bulk Actions (supports page selection + server-aware Select All matching records)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [selectAllMatching, setSelectAllMatching] = useState(false)
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false)
  const [bulkOwnerModalOpen, setBulkOwnerModalOpen] = useState(false)
  const [bulkStatusModalOpen, setBulkStatusModalOpen] = useState(false)
  const [bulkListModalOpen, setBulkListModalOpen] = useState(false)
  const [selectedOwnerId, setSelectedOwnerId] = useState('')
  const [selectedStatusVal, setSelectedStatusVal] = useState('active')
  const [selectedListId, setSelectedListId] = useState('')
  const [bulkActionConfirm, setBulkActionConfirm] = useState<{
    type: 'delete' | 'status' | 'assign' | 'add_to_list'
    value?: string
    label: string
  } | null>(null)

  // Favorites
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('gofox_contact_favorites')
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch {
      return new Set()
    }
  })

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      localStorage.setItem('gofox_contact_favorites', JSON.stringify(Array.from(next)))
      return next
    })
  }

  // Column Configuration
  const [orderedColumns, setOrderedColumns] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('gofox_contact_ordered_columns')
      return stored ? JSON.parse(stored) : ALL_CONTACT_COLUMNS.map((c) => c.key)
    } catch {
      return ALL_CONTACT_COLUMNS.map((c) => c.key)
    }
  })

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('gofox_contact_visible_columns')
      return stored ? JSON.parse(stored) : DEFAULT_VISIBLE_COLUMNS
    } catch {
      return DEFAULT_VISIBLE_COLUMNS
    }
  })

  const handleApplyColumns = (newOrdered: string[], newVisible: string[]) => {
    setOrderedColumns(newOrdered)
    setVisibleColumns(newVisible)
    localStorage.setItem('gofox_contact_ordered_columns', JSON.stringify(newOrdered))
    localStorage.setItem('gofox_contact_visible_columns', JSON.stringify(newVisible))
    setManageColumnsOpen(false)
    toast('Column preferences saved', 'good')
  }

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Lists lookup
  const { data: listsData } = useFetch<{ rows: Row[] }>('/api/resources/lists?limit=100', [])
  const userLists = listsData?.rows || []

  // Construct fetch URL
  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  queryParams.set('limit', String(limit))
  queryParams.set('sort', sortBy)
  queryParams.set('dir', sortDir)
  if (debouncedSearch) queryParams.set('q', debouncedSearch)
  if (statusFilter !== 'all') queryParams.set('status', statusFilter)
  if (listFilter !== 'all') queryParams.set('list_id', listFilter)
  if (datePreset !== 'all') queryParams.set('date_preset', datePreset)
  if (advancedFilter && (advancedFilter.conditions?.length ?? 0) > 0) {
    queryParams.set('advanced_filter', JSON.stringify(advancedFilter))
  }

  const { data, loading, error, reload } = useFetch<{
    rows?: Row[]
    data?: Row[]
    total: number
    page: number
    pages?: number
  }>(`/api/resources/contacts?${queryParams.toString()}`, [
    page,
    limit,
    sortBy,
    sortDir,
    debouncedSearch,
    statusFilter,
    listFilter,
    datePreset,
    advancedFilter,
    refreshKey,
  ])

  const contacts = (data as any)?.data || (data as any)?.rows || []
  const totalContacts = data?.total ?? 0
  const totalPages = (data?.pages ?? Math.ceil(totalContacts / limit)) || 1

  // Clear selection whenever search or filter criteria change (preserve across page/sort)
  useEffect(() => {
    setSelectedIds(new Set())
    setSelectAllMatching(false)
    setExcludedIds(new Set())
  }, [debouncedSearch, statusFilter, listFilter, datePreset, advancedFilter])

  const isRowSelected = (id: string) => (selectAllMatching ? !excludedIds.has(id) : selectedIds.has(id))
  const effectiveSelectedCount = selectAllMatching ? Math.max(0, totalContacts - excludedIds.size) : selectedIds.size
  const selectedOnPageCount = contacts.filter((c: Row) => isRowSelected(c.id)).length
  const isAllPageSelected = contacts.length > 0 && selectedOnPageCount === contacts.length
  const isSomePageSelected = selectedOnPageCount > 0 && selectedOnPageCount < contacts.length

  // Handle row selection
  const toggleSelectRow = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (selectAllMatching) {
      setExcludedIds((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })
      return
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAllPage = () => {
    if (selectAllMatching || isAllPageSelected) {
      setSelectAllMatching(false)
      setExcludedIds(new Set())
      setSelectedIds(new Set())
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        contacts.forEach((c: Row) => next.add(c.id))
        return next
      })
    }
  }

  const selectAllMatchingContacts = () => {
    setSelectAllMatching(true)
    setExcludedIds(new Set())
  }

  const clearSelection = () => {
    setSelectAllMatching(false)
    setExcludedIds(new Set())
    setSelectedIds(new Set())
  }

  // Bulk execution (supports explicit IDs or server-side Select All with filters + exclusions)
  const executeBulkAction = async () => {
    if (!bulkActionConfirm || effectiveSelectedCount === 0) return
    setBulkBusy(true)
    try {
      const ids = Array.from(selectedIds)
      const { type, value } = bulkActionConfirm

      const activeFilters: Record<string, string> = {}
      if (debouncedSearch) activeFilters.q = debouncedSearch
      if (statusFilter !== 'all') activeFilters.status = statusFilter
      if (listFilter !== 'all') activeFilters.list_id = listFilter
      if (datePreset !== 'all') activeFilters.date_preset = datePreset
      if (advancedFilter && (advancedFilter.conditions?.length ?? 0) > 0) {
        activeFilters.advanced_filter = JSON.stringify(advancedFilter)
      }

      let payload: any = selectAllMatching
        ? {
            action: type,
            selectAll: true,
            excludedIds: Array.from(excludedIds),
            filters: activeFilters,
          }
        : { action: type, ids }

      if (type === 'assign') {
        payload.owner_id = value
        payload.data = { owner_id: value }
      } else if (type === 'status') {
        payload.status = value
        payload.data = { status: value }
      } else if (type === 'add_to_list') {
        payload.list_id = value
        payload.data = { list_id: value }
      }

      const res = await post('/api/resources/contacts/bulk', payload)
      const count = res?.count ?? effectiveSelectedCount
      toast(`Successfully executed ${bulkActionConfirm.label} on ${count} contacts.`, 'good')
      clearSelection()
      setBulkActionConfirm(null)
      reload()
    } catch (err: any) {
      console.error('Failed bulk action:', err)
      toast(err?.message || `Failed to execute ${bulkActionConfirm.label}.`, 'bad')
    } finally {
      setBulkBusy(false)
    }
  }

  // Export CSV
  const handleExportCsv = (all = false) => {
    const rowsToExport = all ? contacts : contacts.filter((c: Row) => effectiveSelectedCount === 0 || isRowSelected(c.id))
    if (rowsToExport.length === 0) {
      toast('No contacts available to export.', 'bad')
      return
    }

    const headers = ['First Name', 'Last Name', 'Email', 'Phone', 'Company', 'Title', 'Status', 'Score', 'Owner', 'Source', 'Created At']
    const csvContent = [
      headers.join(','),
      ...rowsToExport.map((row: Row) => {
        const comp = meta?.companies.find((c) => c.id === row.company_id)?.name || ''
        const own = meta?.users.find((u) => u.id === row.owner_id)?.name || ''
        const fields = [
          row.first_name ?? '',
          row.last_name ?? '',
          row.email ?? '',
          row.phone ?? '',
          comp,
          row.designation ?? '',
          row.status ?? '',
          row.score ?? '',
          own,
          row.source ?? '',
          row.created_at ?? '',
        ]
        return fields.map((f) => `"${String(f).replace(/"/g, '""')}"`).join(',')
      }),
    ].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `gofox_contacts_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast(`Exported ${rowsToExport.length} contacts to CSV.`, 'good')
  }

  const activeFilterCount = advancedFilter?.conditions?.length || 0

  return (
    <div className="flex flex-col bg-canvas w-full">
      {/* Top Header Row (Exact match to reference) */}
      <div className="shrink-0 bg-surface px-6 pt-5 pb-3 w-full border-b border-line/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left: Title + Green Count Badge + Breadcrumb */}
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[22px] font-bold tracking-tight text-ink">Contacts</h1>
              <span className="rounded-full bg-emerald-100/90 text-emerald-800 px-2.5 py-0.5 text-[11.5px] font-bold">
                {totalContacts}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted font-medium">
              <Link to="/" className="hover:text-ink">Home</Link>
              <span>&gt;</span>
              <span className="text-ink font-semibold">Contacts</span>
            </div>
          </div>

          {/* Right: Action Buttons + Sleek Inline Bulk Actions when rows are selected */}
          <div className="flex flex-wrap items-center gap-2">
            {effectiveSelectedCount > 0 && (
              <div className="flex items-center gap-2 mr-1 animate-in fade-in">
                <span className="text-[12.5px] font-medium text-ink">
                  {effectiveSelectedCount.toLocaleString()} selected of {totalContacts.toLocaleString()}.{' '}
                  {!selectAllMatching && effectiveSelectedCount < totalContacts && (
                    <button
                      type="button"
                      onClick={selectAllMatchingContacts}
                      className="text-accent underline font-bold hover:opacity-85 cursor-pointer"
                    >
                      Select all {totalContacts.toLocaleString()} contacts
                    </button>
                  )}
                </span>

                {/* Bulk actions Dropdown */}
                <div className="relative crm-popover-anchor">
                  <button
                    type="button"
                    onClick={() => setBulkMenuOpen((v) => !v)}
                    className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-ink hover:bg-surface-2 transition shadow-2xs"
                  >
                    <span>Bulk actions</span>
                    <ChevronDown size={12} className="text-muted" />
                  </button>

                  {bulkMenuOpen && (
                    <div className="absolute right-0 top-full mt-1.5 z-30 w-52 rounded-xl border border-line bg-surface p-1 shadow-lg animate-in fade-in zoom-in-95">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted">Batch Operations</div>
                      <button
                        type="button"
                        onClick={() => {
                          setBulkMenuOpen(false)
                          setBulkOwnerModalOpen(true)
                        }}
                        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px] rounded-lg text-ink hover:bg-surface-2 transition"
                      >
                        <User size={13} className="text-muted" />
                        <span>Assign Owner</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBulkMenuOpen(false)
                          setBulkStatusModalOpen(true)
                        }}
                        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px] rounded-lg text-ink hover:bg-surface-2 transition"
                      >
                        <Activity size={13} className="text-muted" />
                        <span>Change Status</span>
                      </button>
                      {userLists.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setBulkMenuOpen(false)
                            setBulkListModalOpen(true)
                          }}
                          className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px] rounded-lg text-ink hover:bg-surface-2 transition"
                        >
                          <Layers size={13} className="text-muted" />
                          <span>Add to List</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setBulkMenuOpen(false)
                          handleExportCsv(false)
                        }}
                        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px] rounded-lg text-ink hover:bg-surface-2 transition"
                      >
                        <Download size={13} className="text-muted" />
                        <span>Export Selected</span>
                      </button>
                      <div className="my-1 border-t border-line" />
                      <button
                        type="button"
                        onClick={() => {
                          setBulkMenuOpen(false)
                          setBulkActionConfirm({
                            type: 'delete',
                            label: `Delete ${effectiveSelectedCount} Selected Contacts`,
                          })
                        }}
                        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px] rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition font-semibold"
                      >
                        <Trash2 size={13} />
                        <span>Delete Selected</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={clearSelection}
                  className="rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-semibold text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs"
                >
                  Clear
                </button>

                <div className="h-4 w-px bg-line mx-1" />
              </div>
            )}

            <button
              onClick={() => setImportOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-ink hover:bg-surface-2 hover:border-line-strong transition shadow-2xs"
            >
              <Upload size={14} className="text-muted" />
              <span>Import CSV / Excel</span>
            </button>

            <button
              onClick={() => setImportHistoryOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium text-ink hover:bg-surface-2 hover:border-line-strong transition shadow-2xs"
            >
              <History size={14} className="text-muted" />
              <span>Import history</span>
            </button>

            {/* 3 Icon buttons: Export/Cube, Refresh, Fullscreen */}
            <button
              onClick={() => handleExportCsv(true)}
              title="Export CSV"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs"
            >
              <Download size={14} />
            </button>

            <button
              onClick={() => reload()}
              title="Refresh records"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen()
                else document.documentElement.requestFullscreen().catch(() => {})
              }}
              title="Toggle Fullscreen"
              className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition shadow-2xs"
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Toolbar Card (Exact match to reference) */}
      <div className="shrink-0 px-6 pt-3 pb-3 w-full bg-canvas">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-2 shadow-xs">
          {/* Left: Search input, Sort By dropdown, All/Status dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                placeholder="Search name, email, phon"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="gx-input pl-9 pr-7 py-1.5 text-[12px] rounded-xl w-60 bg-surface border-line"
              />
              {searchInput ? (
                <button
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                >
                  <X size={12} />
                </button>
              ) : null}
            </div>

            {/* Sort By Dropdown */}
            <div className="relative crm-popover-anchor">
              <button
                type="button"
                onClick={() => {
                  setSortDropdownOpen((v) => !v)
                  setStatusDropdownOpen(false)
                  setListDropdownOpen(false)
                }}
                className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surface-2 transition shadow-2xs"
              >
                <ArrowUpDown size={12} className="text-muted" />
                <span>Sort By</span>
                <ChevronDown size={12} className="text-muted" />
              </button>
              {sortDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 z-30 w-48 rounded-xl border border-line bg-surface p-1 shadow-lg animate-in fade-in zoom-in-95">
                  {[
                    { key: 'created_at', label: 'Created Date' },
                    { key: 'first_name', label: 'Contact Name' },
                    { key: 'email', label: 'Email Address' },
                    { key: 'score', label: 'Engagement Score' },
                    { key: 'updated_at', label: 'Last Activity' },
                    { key: 'status', label: 'Status' },
                  ].map((s) => (
                    <button
                      key={s.key}
                      onClick={() => {
                        if (sortBy === s.key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
                        else {
                          setSortBy(s.key)
                          setSortDir('desc')
                        }
                        setSortDropdownOpen(false)
                      }}
                      className={cx(
                        'flex w-full items-center justify-between px-3 py-1.5 text-left text-[12px] rounded-lg transition',
                        sortBy === s.key ? 'bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-surface-2'
                      )}
                    >
                      <span>{s.label}</span>
                      {sortBy === s.key ? <span className="text-[10px] font-bold uppercase">{sortDir}</span> : null}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Status Filter Dropdown ("All v") */}
            <div className="relative crm-popover-anchor">
              <button
                type="button"
                onClick={() => {
                  setStatusDropdownOpen((v) => !v)
                  setSortDropdownOpen(false)
                  setListDropdownOpen(false)
                }}
                className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surface-2 transition shadow-2xs"
              >
                <span>{statusFilter === 'all' ? 'All' : titleCase(statusFilter)}</span>
                <ChevronDown size={12} className="text-muted" />
              </button>
              {statusDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 z-30 w-36 rounded-xl border border-line bg-surface p-1 shadow-lg animate-in fade-in zoom-in-95">
                  {['all', 'active', 'lead', 'customer', 'inactive', 'archived'].map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        setStatusFilter(st)
                        setStatusDropdownOpen(false)
                        setPage(1)
                      }}
                      className={cx(
                        'flex w-full items-center px-3 py-1.5 text-left text-[12px] rounded-lg transition capitalize',
                        statusFilter === st ? 'bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-surface-2'
                      )}
                    >
                      {st === 'all' ? 'All Statuses' : st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Lists, Filter, Manage Columns, View Switcher, Email Discoveries, + Add Contacts */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Lists Dropdown */}
            <div className="relative crm-popover-anchor">
              <button
                type="button"
                onClick={() => {
                  setListDropdownOpen((v) => !v)
                  setSortDropdownOpen(false)
                  setStatusDropdownOpen(false)
                }}
                className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surface-2 transition shadow-2xs"
              >
                <span>{listFilter === 'all' ? 'Lists' : userLists.find((l) => l.id === listFilter)?.name || 'List'}</span>
                <ChevronDown size={12} className="text-muted" />
              </button>
              {listDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 z-30 w-44 rounded-xl border border-line bg-surface p-1 shadow-lg animate-in fade-in zoom-in-95">
                  <button
                    onClick={() => {
                      setListFilter('all')
                      setListDropdownOpen(false)
                      setPage(1)
                    }}
                    className={cx(
                      'flex w-full items-center px-3 py-1.5 text-left text-[12px] rounded-lg transition',
                      listFilter === 'all' ? 'bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-surface-2'
                    )}
                  >
                    All Lists
                  </button>
                  {userLists.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => {
                        setListFilter(l.id)
                        setListDropdownOpen(false)
                        setPage(1)
                      }}
                      className={cx(
                        'flex w-full items-center px-3 py-1.5 text-left text-[12px] rounded-lg transition truncate',
                        listFilter === l.id ? 'bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-surface-2'
                      )}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Filter Button */}
            <button
              onClick={() => setAdvancedFilterOpen(true)}
              className={cx(
                'flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-[12px] font-medium transition shadow-2xs',
                activeFilterCount > 0
                  ? 'bg-accent-soft text-accent border-accent/40 font-semibold'
                  : 'bg-surface text-ink hover:bg-surface-2'
              )}
            >
              <Filter size={12} className={activeFilterCount > 0 ? 'text-accent' : 'text-muted'} />
              <span>Filter</span>
              {activeFilterCount > 0 ? (
                <span className="ml-0.5 rounded-full bg-accent px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>

            {/* Manage Columns Button */}
            <button
              onClick={() => setManageColumnsOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surface-2 transition shadow-2xs"
            >
              <SlidersHorizontal size={12} className="text-blue-600" />
              <span>Manage Columns</span>
            </button>

            {/* View Switcher: Segmented Toggle Pill */}
            <div className="flex items-center rounded-xl border border-line bg-surface-2/60 p-0.5 shadow-2xs">
              <button
                onClick={() => {
                  setViewMode('table')
                  localStorage.setItem('gofox_contacts_view_mode', 'table')
                }}
                className={cx(
                  'flex size-7.5 items-center justify-center rounded-lg transition',
                  viewMode === 'table' ? 'bg-[#FFEFE6] text-[#FF641E] shadow-2xs' : 'text-muted hover:text-ink'
                )}
                title="Table View"
              >
                <List size={14} />
              </button>
              <button
                onClick={() => {
                  setViewMode('grid')
                  localStorage.setItem('gofox_contacts_view_mode', 'grid')
                }}
                className={cx(
                  'flex size-7.5 items-center justify-center rounded-lg transition',
                  viewMode === 'grid' ? 'bg-[#FFEFE6] text-[#FF641E] shadow-2xs' : 'text-muted hover:text-ink'
                )}
                title="Grid / Cards View"
              >
                <LayoutGrid size={14} />
              </button>
            </div>

            {/* Email Discoveries (Purple/Indigo soft pill) */}
            <button
              onClick={() => setEmailDiscoveryOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/90 px-3 py-1.5 text-[12px] font-medium text-indigo-700 hover:bg-indigo-100/90 transition shadow-2xs"
            >
              <Mail size={12} className="text-indigo-600" />
              <span>Email Discoveries</span>
            </button>

            {/* + Add Contacts (Vibrant GoFox Orange Button with Circle Plus Icon) */}
            <button
              onClick={() => {
                setEditingContact(null)
                setAddContactOpen(true)
              }}
              className="flex items-center gap-1.5 rounded-xl bg-[#FF641E] px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-[#E55515] transition shadow-xs shadow-orange-500/25 active:scale-[0.98]"
            >
              <PlusCircle size={14} strokeWidth={2.5} />
              <span>Add Contacts</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="min-h-0 flex-1 flex flex-col w-full overflow-hidden">
        {loading && contacts.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-muted">
            <Spinner label="Loading contacts database records..." />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-danger">
            Error fetching contacts: {error.message || 'Unknown database error'}.
          </div>
        ) : contacts.length === 0 ? (
          <div className="flex h-96 flex-col items-center justify-center p-8 text-center">
            <div className="size-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mb-4">
              <User size={28} />
            </div>
            <h3 className="text-base font-semibold text-ink">No contacts found</h3>
            <p className="mt-1 max-w-sm text-xs text-muted">
              {debouncedSearch || statusFilter !== 'all' || activeFilterCount > 0
                ? 'No contact records match your selected criteria. Try adjusting or clearing your filters.'
                : 'Start building your enterprise address book by adding your first contact or importing a CSV file.'}
            </p>
            <div className="mt-4 flex items-center gap-2">
              {debouncedSearch || statusFilter !== 'all' || activeFilterCount > 0 ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchInput('')
                    setStatusFilter('all')
                    setListFilter('all')
                    setDatePreset('all')
                    setAdvancedFilter(null)
                  }}
                >
                  Clear Filters
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setEditingContact(null)
                  setAddContactOpen(true)
                }}
                className="bg-[#FF641E] hover:bg-[#e05616] text-white"
              >
                <Plus size={13} /> Add Contact
              </Button>
            </div>
          </div>
        ) : viewMode === 'table' ? (
          /* Table View */
          <div className="w-full">
            {effectiveSelectedCount > 0 && (
              <div className="mx-6 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent-soft/70 px-4 py-2 text-[12.5px] text-ink">
                <div className="flex flex-wrap items-center gap-2">
                  {selectAllMatching ? (
                    <span>
                      All <strong>{effectiveSelectedCount.toLocaleString()}</strong> matching contacts selected across all pages.
                    </span>
                  ) : (
                    <span>
                      <strong>{effectiveSelectedCount.toLocaleString()}</strong> of{' '}
                      <strong>{totalContacts.toLocaleString()}</strong> contacts selected
                      {isAllPageSelected ? ' on this page.' : '.'}
                    </span>
                  )}
                  {!selectAllMatching && totalContacts > effectiveSelectedCount && (
                    <button
                      type="button"
                      onClick={selectAllMatchingContacts}
                      className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover cursor-pointer"
                    >
                      Select all {totalContacts.toLocaleString()} contacts
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[12px] font-semibold text-muted hover:text-ink cursor-pointer"
                >
                  Clear selection
                </button>
              </div>
            )}
            <div className="overflow-x-auto gx-scroll w-full">
            <table className="min-w-[1050px] w-full text-left border-collapse text-[12.5px]">
              <thead className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur-xs text-[11px] font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="w-10 px-4 py-3 text-center">
                    <BrandCheckbox
                      checked={selectAllMatching || isAllPageSelected}
                      indeterminate={isSomePageSelected}
                      onChange={toggleSelectAllPage}
                      ariaLabel="Select all contacts on this page"
                    />
                  </th>
                  <th className="w-8 px-2 py-3 text-center">
                    <Star size={13} className="text-muted/60" />
                  </th>

                  {/* Dynamic Ordered Columns */}
                  {orderedColumns
                    .filter((colKey) => visibleColumns.includes(colKey))
                    .map((colKey) => {
                      const colDef = ALL_CONTACT_COLUMNS.find((c) => c.key === colKey)
                      return (
                        <th
                          key={colKey}
                          onClick={() => {
                            if (sortBy === colKey) {
                              setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
                            } else {
                              setSortBy(colKey)
                              setSortDir('asc')
                            }
                          }}
                          className="px-4 py-3 cursor-pointer hover:text-ink transition select-none"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>{colDef?.label || colKey}</span>
                            {sortBy === colKey ? (
                              <ArrowUpDown size={11} className={cx('text-accent', sortDir === 'asc' ? 'rotate-180' : '')} />
                            ) : null}
                          </div>
                        </th>
                      )
                    })}

                  <th className="w-16 px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line/60 bg-surface">
                {contacts.map((contact: Row) => {
                  const isSelected = isRowSelected(contact.id)
                  const isFav = favorites.has(contact.id)
                  const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Unnamed Contact'
                  const company = meta?.companies.find((c) => c.id === contact.company_id)
                  const owner = meta?.users.find((u) => u.id === contact.owner_id)

                  return (
                    <tr
                      key={contact.id}
                      onClick={() => navigate(`/contacts/${contact.id}`)}
                      className={cx(
                        'cursor-pointer transition-colors hover:bg-surface-2/70',
                        isSelected ? 'bg-accent-soft/30' : ''
                      )}
                    >
                      {/* Checkbox */}
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <BrandCheckbox
                          checked={isSelected}
                          onChange={() => toggleSelectRow(contact.id)}
                          ariaLabel={`Select ${fullName}`}
                        />
                      </td>

                      {/* Favorite Star */}
                      <td className="px-2 py-3 text-center" onClick={(e) => toggleFavorite(contact.id, e)}>
                        <button className="text-muted/50 hover:text-warn transition">
                          <Star
                            size={14}
                            className={cx(
                              isFav ? 'fill-warn text-warn' : 'hover:text-warn'
                            )}
                          />
                        </button>
                      </td>

                      {/* Render Visible Columns in User Order */}
                      {orderedColumns
                        .filter((colKey) => visibleColumns.includes(colKey))
                        .map((colKey) => {
                          if (colKey === 'name') {
                            const nameHash = ((contact.first_name || 'A').charCodeAt(0) + (contact.last_name || 'B').charCodeAt(0)) % 6
                            const avatarTones = [
                              'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300',
                              'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
                              'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
                              'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
                              'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
                            ]
                            return (
                              <td key={colKey} className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  {contact.photo_url ? (
                                    <img
                                      src={contact.photo_url}
                                      alt=""
                                      className="size-8 rounded-full object-cover border border-line"
                                    />
                                  ) : (
                                    <div className={cx('grid size-8 place-items-center rounded-full text-[11.5px] font-bold shrink-0', avatarTones[nameHash])}>
                                      {initials(fullName) || 'CN'}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-ink hover:text-accent truncate">
                                      {fullName}
                                    </div>
                                    <div className="text-[11px] text-muted truncate">
                                      {contact.designation || contact.email || '—'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            )
                          }

                          if (colKey === 'email') {
                            return (
                              <td key={colKey} className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                {contact.email ? (
                                  <div className="flex items-center gap-1.5 group">
                                    <a
                                      href={`mailto:${contact.email}`}
                                      className="text-ink hover:text-accent font-medium truncate max-w-[200px]"
                                    >
                                      {contact.email}
                                    </a>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard?.writeText(String(contact.email))
                                        toast('Email copied', 'good')
                                      }}
                                      className="opacity-0 group-hover:opacity-100 text-muted hover:text-ink p-0.5 transition"
                                      title="Copy email"
                                    >
                                      <Copy size={11} />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                            )
                          }

                          if (colKey === 'phone') {
                            return (
                              <td key={colKey} className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                {contact.phone ? (
                                  <div className="flex items-center gap-1.5 group">
                                    <a
                                      href={`tel:${contact.phone}`}
                                      className="text-ink hover:text-accent font-medium truncate"
                                    >
                                      {contact.phone}
                                    </a>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard?.writeText(String(contact.phone))
                                        toast('Phone copied', 'good')
                                      }}
                                      className="opacity-0 group-hover:opacity-100 text-muted hover:text-ink p-0.5 transition"
                                      title="Copy phone"
                                    >
                                      <Copy size={11} />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                            )
                          }

                          if (colKey === 'company_id') {
                            return (
                              <td key={colKey} className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                {company?.name ? (
                                  <Link
                                    to={`/companies/${company.id}`}
                                    className="font-medium text-ink hover:text-accent truncate block max-w-[180px]"
                                  >
                                    {company.name}
                                  </Link>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                            )
                          }

                          if (colKey === 'designation') {
                            return (
                              <td key={colKey} className="px-4 py-3 text-muted truncate max-w-[160px]">
                                {contact.designation || '—'}
                              </td>
                            )
                          }

                          if (colKey === 'owner_id') {
                            return (
                              <td key={colKey} className="px-4 py-3">
                                {owner ? (
                                  <div className="flex items-center gap-2">
                                    <div className="size-5 rounded-full bg-surface-2 border border-line grid place-items-center text-[10px] font-semibold text-muted shrink-0">
                                      {initials(owner.name)}
                                    </div>
                                    <span className="text-ink truncate max-w-[120px]">{owner.name}</span>
                                  </div>
                                ) : (
                                  <span className="text-muted">Unassigned</span>
                                )}
                              </td>
                            )
                          }

                          if (colKey === 'status') {
                            return (
                              <td key={colKey} className="px-4 py-3">
                                <StatusBadge value={String(contact.status || 'lead')} />
                              </td>
                            )
                          }

                          if (colKey === 'score') {
                            const score = Number(contact.score || 0)
                            const color =
                              score >= 75
                                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                                : score >= 40
                                ? 'text-amber-700 bg-amber-50 border-amber-200'
                                : 'text-slate-600 bg-slate-50 border-slate-200'
                            return (
                              <td key={colKey} className="px-4 py-3">
                                <span
                                  className={cx(
                                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                                    color
                                  )}
                                >
                                  ★ {score}
                                </span>
                              </td>
                            )
                          }

                          if (colKey === 'source') {
                            return (
                              <td key={colKey} className="px-4 py-3 text-muted text-[11.5px]">
                                {contact.source || '—'}
                              </td>
                            )
                          }

                          if (colKey === 'tags') {
                            const tags = String(contact.tags || '')
                              .split(',')
                              .map((t) => t.trim())
                              .filter(Boolean)
                            return (
                              <td key={colKey} className="px-4 py-3">
                                <div className="flex flex-wrap items-center gap-1 max-w-[180px]">
                                  {tags.length > 0 ? (
                                    tags.slice(0, 2).map((tag, idx) => (
                                      <span
                                        key={idx}
                                        className="rounded-md bg-rose-50 border border-rose-200/80 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800/40 dark:text-rose-300 px-2 py-0.5 text-[10.5px] font-semibold"
                                      >
                                        {tag}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-muted">—</span>
                                  )}
                                  {tags.length > 2 ? (
                                    <span className="text-[10px] text-muted">+{tags.length - 2}</span>
                                  ) : null}
                                </div>
                              </td>
                            )
                          }

                          if (colKey === 'city' || colKey === 'country') {
                            return (
                              <td key={colKey} className="px-4 py-3 text-muted">
                                {contact[colKey] || '—'}
                              </td>
                            )
                          }

                          if (colKey === 'created_at' || colKey === 'updated_at') {
                            return (
                              <td key={colKey} className="px-4 py-3 text-muted text-[11.5px] whitespace-nowrap">
                                {contact[colKey] ? formatDate(String(contact[colKey])) : '—'}
                              </td>
                            )
                          }

                          if (colKey === 'email_opt_out') {
                            return (
                              <td key={colKey} className="px-4 py-3">
                                {contact.email_opt_out ? (
                                  <span className="text-rose-600 font-semibold text-[11px]">Opted Out</span>
                                ) : (
                                  <span className="text-emerald-600 text-[11px]">Subscribed</span>
                                )}
                              </td>
                            )
                          }

                          return (
                            <td key={colKey} className="px-4 py-3 text-muted">
                              {String(contact[colKey] ?? '—')}
                            </td>
                          )
                        })}

                      {/* Row Action Buttons */}
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {contact.email ? (
                            <button
                              onClick={() => window.open(`mailto:${contact.email}`)}
                              className="size-7 rounded-md border border-line hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition"
                              title="Send Email"
                            >
                              <Mail size={12} />
                            </button>
                          ) : null}
                          {contact.phone ? (
                            <button
                              onClick={() => {
                                window.dispatchEvent(
                                  new CustomEvent('gofox:dial', {
                                    detail: { number: contact.phone, contact_id: contact.id },
                                  })
                                )
                              }}
                              className="size-7 rounded-md border border-line hover:bg-surface-2 flex items-center justify-center text-muted hover:text-emerald-600 transition"
                              title="Call Contact"
                            >
                              <Phone size={12} />
                            </button>
                          ) : null}
                          <button
                            onClick={() => openContextPanel('contacts', String(contact.id), reload)}
                            className="size-7 rounded-md border border-line hover:bg-surface-2 flex items-center justify-center text-muted hover:text-accent transition"
                            title="Quick View Contact"
                          >
                            <PanelRightOpen size={12} />
                          </button>
                          <button
                            onClick={() => {
                              setEditingContact(contact)
                              setAddContactOpen(true)
                            }}
                            className="size-7 rounded-md border border-line hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition"
                            title="Edit Contact"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`Delete contact "${fullName}"?`)) {
                                await del(`/api/resources/contacts/${contact.id}`)
                                toast('Contact deleted', 'good')
                                reload()
                              }
                            }}
                            className="size-7 rounded-md border border-line hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center text-muted hover:text-rose-600 transition"
                            title="Delete Contact"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
          </div>
        ) : (
          /* Grid View */
          <div className="overflow-x-auto gx-scroll w-full p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {contacts.map((contact: Row) => {
                const isSelected = isRowSelected(contact.id)
                const isFav = favorites.has(contact.id)
                const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Unnamed Contact'
                const company = meta?.companies.find((c) => c.id === contact.company_id)
                const owner = meta?.users.find((u) => u.id === contact.owner_id)

                return (
                  <Card
                    key={contact.id}
                    onClick={() => navigate(`/contacts/${contact.id}`)}
                    className={cx(
                      'gx-card-hover p-4 cursor-pointer relative flex flex-col justify-between transition-all bg-surface border-line',
                      isSelected ? 'ring-2 ring-accent border-accent/40 bg-accent-soft/20' : ''
                    )}
                  >
                    <div>
                      {/* Top Row: Select, Star, Status */}
                      <div className="flex items-center justify-between gap-2 mb-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <BrandCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelectRow(contact.id)}
                            ariaLabel={`Select ${fullName}`}
                          />
                          <button onClick={(e) => toggleFavorite(contact.id, e)}>
                            <Star
                              size={14}
                              className={cx(
                                isFav ? 'fill-warn text-warn' : 'text-muted/60 hover:text-warn'
                              )}
                            />
                          </button>
                        </div>
                        <StatusBadge value={String(contact.status || 'lead')} />
                      </div>

                      {/* Avatar & Contact Info */}
                      <div className="flex items-center gap-3 mb-3">
                        {contact.photo_url ? (
                          <img
                            src={contact.photo_url}
                            alt=""
                            className="size-11 rounded-full object-cover border border-line"
                          />
                        ) : (
                          <div className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent text-sm font-bold shrink-0">
                            {initials(fullName) || 'CN'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-[14px] text-ink truncate hover:text-accent">
                            {fullName}
                          </h4>
                          <p className="text-[11.5px] text-muted truncate">
                            {contact.designation || 'No designation'}
                          </p>
                          {company?.name ? (
                            <p className="text-[11px] font-medium text-accent truncate mt-0.5">
                              {company.name}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {/* Contact Details */}
                      <div className="space-y-1.5 text-[11.5px] border-t border-line/60 pt-2.5">
                        {contact.email ? (
                          <div className="flex items-center gap-2 text-muted truncate">
                            <Mail size={12} className="shrink-0 text-muted/70" />
                            <a
                              href={`mailto:${contact.email}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:underline truncate text-ink"
                            >
                              {contact.email}
                            </a>
                          </div>
                        ) : null}
                        {contact.phone ? (
                          <div className="flex items-center gap-2 text-muted truncate">
                            <Phone size={12} className="shrink-0 text-muted/70" />
                            <a
                              href={`tel:${contact.phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:underline truncate text-ink"
                            >
                              {contact.phone}
                            </a>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Bottom Row: Score, Owner & Quick Actions */}
                    <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between text-[11px]" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-warn">
                          ★ {contact.score ?? 0}
                        </span>
                        {owner ? (
                          <span className="text-muted truncate max-w-[80px]">· {owner.name}</span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingContact(contact)
                            setAddContactOpen(true)
                          }}
                          className="size-6 rounded border border-line hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition"
                          title="Edit"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Delete contact "${fullName}"?`)) {
                              await del(`/api/resources/contacts/${contact.id}`)
                              toast('Contact deleted', 'good')
                              reload()
                            }
                          }}
                          className="size-6 rounded border border-line hover:bg-rose-50 flex items-center justify-center text-muted hover:text-rose-600 transition"
                          title="Delete"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="border-t border-line bg-surface px-5 py-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-muted">
          <div>
            Showing{' '}
            <span className="font-semibold text-ink">
              {totalContacts === 0 ? 0 : (page - 1) * limit + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-ink">
              {Math.min(page * limit, totalContacts)}
            </span>{' '}
            of <span className="font-semibold text-ink">{totalContacts}</span> contacts
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span>Per page:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value))
                  setPage(1)
                }}
                className="gx-input py-1 px-2 text-[12px] rounded-md bg-surface text-ink cursor-pointer"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-2.5"
              >
                <ChevronLeft size={13} /> Previous
              </Button>
              <div className="px-2 text-xs font-semibold text-ink">
                Page {page} of {totalPages}
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-2.5"
              >
                Next <ChevronRight size={13} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals and Drawers */}
      <ManageColumnsModal
        open={manageColumnsOpen}
        onClose={() => setManageColumnsOpen(false)}
        orderedColumns={orderedColumns}
        visibleColumns={visibleColumns}
        onApply={handleApplyColumns}
      />

      <AdvancedFilterDrawer
        open={advancedFilterOpen}
        onClose={() => setAdvancedFilterOpen(false)}
        initialFilter={advancedFilter}
        onApply={(filter) => {
          setAdvancedFilter(filter)
          setPage(1)
        }}
      />

      <ImportContactsDrawer
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          setImportOpen(false)
          setRefreshKey((k) => k + 1)
        }}
      />

      <ImportHistoryDrawer
        open={importHistoryOpen}
        onClose={() => setImportHistoryOpen(false)}
      />

      <EmailDiscoveryModal
        open={emailDiscoveryOpen}
        onClose={() => setEmailDiscoveryOpen(false)}
        onSelectEmail={(email) => {
          setEmailDiscoveryOpen(false)
          setEditingContact({ email } as any)
          setAddContactOpen(true)
        }}
      />

      <AddContactDrawer
        open={addContactOpen}
        record={editingContact}
        onClose={() => {
          setAddContactOpen(false)
          setEditingContact(null)
        }}
        onSaved={() => {
          setAddContactOpen(false)
          setEditingContact(null)
          reload()
        }}
      />

      {/* Bulk Assign Owner Modal */}
      {bulkOwnerModalOpen && (
        <Modal
          open={bulkOwnerModalOpen}
          onClose={() => setBulkOwnerModalOpen(false)}
          title={`Assign Owner for ${selectedIds.size} Contacts`}
          size="sm"
        >
          <div className="space-y-4 p-4 text-[13px]">
            <p className="text-muted">Select a team member to take ownership of the selected contacts.</p>
            <div>
              <label className="block text-xs font-semibold mb-1 text-ink">New Owner</label>
              <select
                value={selectedOwnerId}
                onChange={(e) => setSelectedOwnerId(e.target.value)}
                className="gx-input w-full p-2 text-xs rounded-xl bg-surface"
              >
                <option value="">Select owner...</option>
                {meta?.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setBulkOwnerModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={!selectedOwnerId}
                onClick={() => {
                  const u = meta?.users.find((user) => user.id === selectedOwnerId)
                  setBulkOwnerModalOpen(false)
                  setBulkActionConfirm({
                    type: 'assign',
                    value: selectedOwnerId,
                    label: `Assign Owner to ${u?.name || 'Selected User'}`,
                  })
                }}
              >
                Continue
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Bulk Change Status Modal */}
      {bulkStatusModalOpen && (
        <Modal
          open={bulkStatusModalOpen}
          onClose={() => setBulkStatusModalOpen(false)}
          title={`Change Status for ${selectedIds.size} Contacts`}
          size="sm"
        >
          <div className="space-y-4 p-4 text-[13px]">
            <p className="text-muted">Choose the new lifecycle status to apply across all selected contacts.</p>
            <div>
              <label className="block text-xs font-semibold mb-1 text-ink">New Status</label>
              <select
                value={selectedStatusVal}
                onChange={(e) => setSelectedStatusVal(e.target.value)}
                className="gx-input w-full p-2 text-xs rounded-xl bg-surface"
              >
                <option value="active">Active</option>
                <option value="lead">Lead</option>
                <option value="customer">Customer</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setBulkStatusModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setBulkStatusModalOpen(false)
                  setBulkActionConfirm({
                    type: 'status',
                    value: selectedStatusVal,
                    label: `Change Status to "${selectedStatusVal}"`,
                  })
                }}
              >
                Continue
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Bulk Add to List Modal */}
      {bulkListModalOpen && (
        <Modal
          open={bulkListModalOpen}
          onClose={() => setBulkListModalOpen(false)}
          title={`Add ${selectedIds.size} Contacts to List`}
          size="sm"
        >
          <div className="space-y-4 p-4 text-[13px]">
            <p className="text-muted">Choose target list to segment the selected contacts.</p>
            <div>
              <label className="block text-xs font-semibold mb-1 text-ink">Target Segment / List</label>
              <select
                value={selectedListId}
                onChange={(e) => setSelectedListId(e.target.value)}
                className="gx-input w-full p-2 text-xs rounded-xl bg-surface"
              >
                <option value="">Select list...</option>
                {userLists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setBulkListModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={!selectedListId}
                onClick={() => {
                  const l = userLists.find((lst) => lst.id === selectedListId)
                  setBulkListModalOpen(false)
                  setBulkActionConfirm({
                    type: 'add_to_list',
                    value: selectedListId,
                    label: `Add to List "${l?.name || 'Selected'}"`,
                  })
                }}
              >
                Continue
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Bulk Action Confirmation Modal */}
      {bulkActionConfirm ? (
        <Modal
          open={Boolean(bulkActionConfirm)}
          onClose={() => setBulkActionConfirm(null)}
          title="Confirm Bulk Action"
          size="sm"
        >
          <div className="space-y-4 p-4 text-[13px]">
            <p className="text-ink">
              Are you sure you want to perform{' '}
              <span className="font-semibold">{bulkActionConfirm.label}</span> on{' '}
              <span className="font-bold text-accent">{selectedIds.size}</span> selected contacts?
            </p>
            {bulkActionConfirm.type === 'delete' ? (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                Warning: Deleted contacts cannot be undone and will be archived/soft-deleted from your CRM database.
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setBulkActionConfirm(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant={bulkActionConfirm.type === 'delete' ? 'danger' : 'primary'}
                loading={bulkBusy}
                onClick={executeBulkAction}
              >
                Confirm & Apply
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}

export function ImportContactsDrawer({
  open,
  onClose,
  onImported,
}: {
  open: boolean
  onClose: () => void
  onImported: () => void
}) {
  const { toast } = useApp()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [fileName, setFileName] = useState('')
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([])
  const [csvHeaders, setCsvHeaders] = useState<string[]>([])
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({})
  const [onDuplicate, setOnDuplicate] = useState<'skip' | 'update'>('skip')
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0, percent: 0, batch: 0, totalBatches: 0 })
  const [importResult, setImportResult] = useState<{
    total: number
    inserted: number
    updated: number
    skipped: number
    failed: { index: number; reason: string }[]
  } | null>(null)

  useEffect(() => {
    if (open) {
      setStep(1)
      setFileName('')
      setParsedRows([])
      setCsvHeaders([])
      setFieldMapping({})
      setOnDuplicate('skip')
      setProgress({ current: 0, total: 0, percent: 0, batch: 0, totalBatches: 0 })
      setImportResult(null)
    }
  }, [open])

  const parseCsvText = (text: string, name: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length < 2) {
      toast('CSV file must contain a header row and at least one contact row.', 'bad')
      return
    }

    // Auto-detect delimiter
    const firstLine = lines[0]
    let delimiter = ','
    if (firstLine.includes('\t') && firstLine.split('\t').length > firstLine.split(',').length) {
      delimiter = '\t'
    } else if (firstLine.includes(';') && firstLine.split(';').length > firstLine.split(',').length) {
      delimiter = ';'
    }

    const splitLine = (line: string) => {
      const result: string[] = []
      let current = ''
      let inQuotes = false
      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        if (char === '"') {
          inQuotes = !inQuotes
        } else if (char === delimiter && !inQuotes) {
          result.push(current.trim().replace(/^"|"$/g, ''))
          current = ''
        } else {
          current += char
        }
      }
      result.push(current.trim().replace(/^"|"$/g, ''))
      return result
    }

    const headers = splitLine(lines[0])
    const rows: Record<string, string>[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = splitLine(lines[i])
      if (values.every((v) => !v)) continue
      const row: Record<string, string> = {}
      headers.forEach((h, idx) => {
        row[h] = values[idx] ?? ''
      })
      rows.push(row)
    }

    if (rows.length > 5000) {
      toast(`CSV has ${rows.length} rows. Capped to maximum supported batch of 5,000 records.`, 'info')
      rows.splice(5000)
    }

    setFileName(name)
    setCsvHeaders(headers)
    setParsedRows(rows)

    const initialMapping: Record<string, string> = {}
    headers.forEach((h) => {
      const low = h.toLowerCase().trim()
      if (low.includes('first') || low === 'fname') initialMapping[h] = 'first_name'
      else if (low.includes('last') || low === 'lname') initialMapping[h] = 'last_name'
      else if (low === 'name' || low === 'full name' || low === 'contact name') initialMapping[h] = 'first_name'
      else if (low.includes('mail')) initialMapping[h] = 'email'
      else if (low.includes('phone') || low.includes('mobile') || low.includes('cell') || low.includes('tel')) initialMapping[h] = 'phone'
      else if (low.includes('company') || low.includes('org') || low.includes('account')) initialMapping[h] = 'company_name'
      else if (low.includes('title') || low.includes('designation') || low.includes('role') || low.includes('job')) initialMapping[h] = 'designation'
      else if (low.includes('city')) initialMapping[h] = 'city'
      else if (low.includes('state') || low.includes('province')) initialMapping[h] = 'state'
      else if (low.includes('country')) initialMapping[h] = 'country'
      else if (low.includes('addr') || low.includes('street')) initialMapping[h] = 'address'
      else if (low.includes('source') || low.includes('channel')) initialMapping[h] = 'source'
      else initialMapping[h] = 'skip'
    })
    setFieldMapping(initialMapping)
    setStep(2)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const text = String(event.target?.result ?? '')
      parseCsvText(text, file.name)
    }
    reader.readAsText(file)
  }

  const downloadTemplate = () => {
    const template = 'First Name,Last Name,Email,Phone,Job Title,Company,City,Country\nJohn,Doe,john.doe@acme.corp,+1 (555) 019-2831,VP Technology,Acme Corp,San Francisco,United States\nSarah,Connor,sarah.c@cyberdyne.io,+1 (555) 014-9922,Director of Operations,Cyberdyne,Austin,United States'
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gofox_contacts_template.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const executeImport = async () => {
    setImporting(true)
    const mappedRecords = parsedRows.map((row) => {
      const record: Record<string, unknown> = {}
      for (const [csvCol, targetField] of Object.entries(fieldMapping)) {
        if (targetField && targetField !== 'skip' && row[csvCol]) {
          record[targetField] = row[csvCol]
        }
      }
      if (record.first_name && !record.last_name && String(record.first_name).includes(' ')) {
        const parts = String(record.first_name).split(' ')
        record.first_name = parts[0]
        record.last_name = parts.slice(1).join(' ')
      }
      return record
    })

    // Enterprise high-throughput chunking (1,000 records/batch with D1 batch inserts)
    const CHUNK_SIZE = 1000
    const totalBatches = Math.ceil(mappedRecords.length / CHUNK_SIZE)
    let totalInserted = 0
    let totalUpdated = 0
    let totalSkipped = 0
    const allFailed: { index: number; reason: string }[] = []

    try {
      for (let b = 0; b < totalBatches; b++) {
        const chunk = mappedRecords.slice(b * CHUNK_SIZE, (b + 1) * CHUNK_SIZE)
        const res = await post<{
          ok: boolean
          count: number
          updated?: number
          skipped: number
          total: number
          failed?: { index: number; reason: string }[]
        }>('/api/resources/contacts/import', {
          records: chunk,
          on_duplicate: onDuplicate,
          batch_index: b + 1,
          total_batches: totalBatches,
        })

        totalInserted += res.count ?? 0
        totalUpdated += res.updated ?? 0
        totalSkipped += res.skipped ?? 0
        if (res.failed && res.failed.length) {
          allFailed.push(...res.failed.map((f) => ({ ...f, index: b * CHUNK_SIZE + f.index })))
        }

        const currentCount = Math.min(mappedRecords.length, (b + 1) * CHUNK_SIZE)
        const percent = Math.round((currentCount / mappedRecords.length) * 100)
        setProgress({
          current: currentCount,
          total: mappedRecords.length,
          percent,
          batch: b + 1,
          totalBatches,
        })
      }

      setImportResult({
        total: mappedRecords.length,
        inserted: totalInserted,
        updated: totalUpdated,
        skipped: totalSkipped,
        failed: allFailed,
      })
      setStep(3)
      toast(`Import complete: ${totalInserted} inserted, ${totalUpdated} updated, ${totalSkipped} skipped.`, 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Import chunking failed. Verify CSV mapping.', 'bad')
    } finally {
      setImporting(false)
    }
  }

  const exportFailedCsv = () => {
    if (!importResult?.failed?.length) return
    const header = ['Row Number', 'Reason', ...csvHeaders]
    const rows = importResult.failed.map((f) => {
      const origRow = parsedRows[f.index] ?? {}
      return [f.index + 2, `"${f.reason.replace(/"/g, '""')}"`, ...csvHeaders.map((h) => `"${(origRow[h] ?? '').replace(/"/g, '""')}"`)].join(',')
    })
    const csv = [header.join(','), ...rows].join('\r\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `import_failed_rows_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="High-Capacity Contact Import"
      subtitle="Enterprise CSV engine supporting up to 5,000 records per batch."
      wide
      footer={
        <div className="flex w-full items-center justify-between">
          <Button size="sm" onClick={onClose}>
            {step === 3 ? 'Close' : 'Cancel'}
          </Button>
          <div className="flex items-center gap-2">
            {step === 2 ? (
              <>
                <Button size="sm" onClick={() => setStep(1)} disabled={importing}>
                  <ArrowLeft size={13} /> Back
                </Button>
                <Button size="sm" variant="primary" loading={importing} onClick={() => void executeImport()}>
                  Start Import ({parsedRows.length.toLocaleString()} Contacts) <ArrowRight size={13} />
                </Button>
              </>
            ) : step === 3 ? (
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  onClose()
                  onImported()
                }}
              >
                View Contacts Directory <Check size={13} />
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-[13px]">
        {/* Stepper Header (1 Upload -> 2 Map fields -> 3 Results) */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          {[
            { num: 1, label: 'Upload CSV' },
            { num: 2, label: 'Map Fields & Settings' },
            { num: 3, label: 'Completion Report' },
          ].map((st) => {
            const active = step === st.num
            const done = step > st.num
            return (
              <div key={st.num} className="flex items-center gap-2">
                <span
                  className={cx(
                    'flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition',
                    active
                      ? 'bg-accent text-white'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-surface-3 text-muted'
                  )}
                >
                  {done ? '✓' : st.num}
                </span>
                <span className={cx('font-medium text-[12.5px]', active ? 'text-ink font-bold' : 'text-muted')}>
                  {st.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* STEP 1: Upload */}
        {step === 1 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-dashed border-line bg-surface-2/30 p-8 text-center hover:border-accent transition-colors">
              <UploadCloud size={36} className="mx-auto text-accent mb-3" />
              <div className="font-bold text-[15px] text-ink">Upload your Contact CSV file</div>
              <p className="text-[12px] text-muted mt-1 max-w-md mx-auto">
                Drag and drop your file here or click below. Supports comma, semicolon and tab-delimited files up to 5,000 records.
              </p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <label className="gx-btn gx-btn-primary gx-btn-sm cursor-pointer shadow-xs">
                  <Upload size={13} /> Select CSV File
                  <input type="file" accept=".csv,text/csv,text/plain" onChange={handleFileUpload} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="gx-btn gx-btn-secondary gx-btn-sm text-[12px]"
                >
                  <Download size={13} /> Sample Template
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-4 text-[12px] text-muted space-y-1.5">
              <div className="font-bold text-ink">Enterprise Ingestion Capabilities:</div>
              <div>• <strong>5,000 records per batch:</strong> Ingests up to 5,000 records in high-throughput 1,000-record transactions.</div>
              <div>• <strong>Email Duplicate Detection:</strong> Automatically identifies matching accounts in your workspace.</div>
              <div>• <strong>Smart Field Matching:</strong> Detects First Name, Last Name, Email, Phone, Company, Title, and Location.</div>
            </div>
          </div>
        ) : null}

        {/* STEP 2: Field Mapping & Duplicate Policy */}
        {step === 2 ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/50 p-4">
              <div>
                <div className="font-bold text-[14px] text-ink">{fileName}</div>
                <div className="text-[12px] text-muted">
                  <strong>{parsedRows.length.toLocaleString()} records</strong> parsed successfully
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-[12px] font-semibold text-ink">If email exists:</label>
                <select
                  className="gx-select text-[12px] py-1"
                  value={onDuplicate}
                  onChange={(e) => setOnDuplicate(e.target.value as any)}
                >
                  <option value="skip">Skip duplicates (Safe)</option>
                  <option value="update">Update existing contacts</option>
                </select>
              </div>
            </div>

            {/* Progress indicator during import */}
            {importing ? (
              <div className="rounded-2xl border border-accent/20 bg-accent/5 p-5 space-y-3">
                <div className="flex items-center justify-between text-[13px] font-bold text-accent">
                  <span>Importing Contacts in Batches...</span>
                  <span>{progress.percent}% ({progress.current.toLocaleString()} / {progress.total.toLocaleString()})</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-surface-2 p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-600 transition-all duration-300"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <div className="text-[11.5px] text-muted flex justify-between">
                  <span>Batch {progress.batch} of {progress.totalBatches}</span>
                  <span>Processing safely on server with idempotency guard</span>
                </div>
              </div>
            ) : null}

            <div>
              <div className="font-bold text-[13.5px] text-ink mb-2">Column Mapping</div>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="gx-table">
                  <thead>
                    <tr>
                      <th>CSV Column</th>
                      <th>Sample Data (Row 1)</th>
                      <th>Map To CRM Property</th>
                    </tr>
                  </thead>
                  <tbody>
                    {csvHeaders.map((h) => {
                      const sampleVal = parsedRows[0]?.[h] ?? '—'
                      const mapped = fieldMapping[h] ?? 'skip'
                      return (
                        <tr key={h}>
                          <td className="font-semibold text-ink">{h}</td>
                          <td className="text-muted text-[12px] truncate max-w-[200px]">{sampleVal}</td>
                          <td>
                            <select
                              className="gx-select py-1 text-[12px]"
                              value={mapped}
                              onChange={(e) => setFieldMapping({ ...fieldMapping, [h]: e.target.value })}
                            >
                              <option value="skip">— Skip column —</option>
                              <option value="first_name">First Name</option>
                              <option value="last_name">Last Name</option>
                              <option value="email">Email Address</option>
                              <option value="phone">Phone Number</option>
                              <option value="company_name">Company Name</option>
                              <option value="designation">Job Title / Designation</option>
                              <option value="city">City</option>
                              <option value="state">State / Province</option>
                              <option value="country">Country</option>
                              <option value="address">Street Address</option>
                              <option value="source">Lead Source</option>
                            </select>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 3: Completion Report */}
        {step === 3 && importResult ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 size={44} className="mx-auto text-emerald-600 mb-2" />
              <h3 className="text-xl font-black text-ink">Import Batch Complete!</h3>
              <p className="text-[12.5px] text-muted mt-1">
                Your contacts were processed and verified in the database.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-line bg-surface p-3.5 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Total Rows</div>
                <div className="mt-1 text-2xl font-black text-ink">{importResult.total.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-line bg-surface p-3.5 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Inserted</div>
                <div className="mt-1 text-2xl font-black text-emerald-600">{importResult.inserted.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-line bg-surface p-3.5 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Updated</div>
                <div className="mt-1 text-2xl font-black text-indigo-600">{importResult.updated.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-line bg-surface p-3.5 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Skipped</div>
                <div className="mt-1 text-2xl font-black text-amber-600">{importResult.skipped.toLocaleString()}</div>
              </div>
            </div>

            {importResult.failed.length > 0 ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-700">{importResult.failed.length} rows had validation errors</span>
                  <button
                    onClick={exportFailedCsv}
                    className="gx-btn gx-btn-secondary gx-btn-sm text-[11.5px] border-rose-200 text-rose-700"
                  >
                    <Download size={12} /> Export Failed Rows (CSV)
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 text-[11.5px] text-rose-600 font-mono">
                  {importResult.failed.slice(0, 10).map((f, i) => (
                    <div key={i}>Row {f.index + 2}: {f.reason}</div>
                  ))}
                  {importResult.failed.length > 10 ? (
                    <div>...and {importResult.failed.length - 10} more rows</div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Drawer>
  )
}


export function AddContactDrawer({
  open,
  record,
  onClose,
  onSaved,
}: {
  open: boolean
  record: Row | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast, meta, refreshMeta } = useApp()
  const [busy, setBusy] = useState(false)
  const [section, setSection] = useState<'basic' | 'address' | 'social' | 'access'>('basic')
  const [form, setForm] = useState<Record<string, any>>({
    first_name: record?.first_name ?? '',
    last_name: record?.last_name ?? '',
    email: record?.email ?? '',
    phone: record?.phone ?? '',
    designation: record?.designation ?? '',
    company_id: record?.company_id ?? '',
    source: record?.source ?? '',
    owner_id: record?.owner_id ?? '',
    address: record?.address ?? '',
    city: record?.city ?? '',
    state: record?.state ?? '',
    postal_code: record?.postal_code ?? '',
    country: record?.country ?? '',
    linkedin: record?.linkedin ?? '',
    twitter: record?.twitter ?? '',
    email_opt_out: record?.email_opt_out ? 1 : 0,
    tags: record?.tags ?? '',
    description: record?.description ?? '',
    photo_url: record?.photo_url ?? record?.avatar_url ?? '',
    avatar_url: record?.avatar_url ?? record?.photo_url ?? '',
  })

  useEffect(() => {
    if (open) {
      setForm({
        first_name: record?.first_name ?? '',
        last_name: record?.last_name ?? '',
        email: record?.email ?? '',
        phone: record?.phone ?? '',
        designation: record?.designation ?? '',
        company_id: record?.company_id ?? '',
        source: record?.source ?? '',
        owner_id: record?.owner_id ?? '',
        address: record?.address ?? '',
        city: record?.city ?? '',
        state: record?.state ?? '',
        postal_code: record?.postal_code ?? '',
        country: record?.country ?? '',
        linkedin: record?.linkedin ?? '',
        twitter: record?.twitter ?? '',
        email_opt_out: record?.email_opt_out ? 1 : 0,
        tags: record?.tags ?? '',
        description: record?.description ?? '',
        photo_url: record?.photo_url ?? record?.avatar_url ?? '',
        avatar_url: record?.avatar_url ?? record?.photo_url ?? '',
      })
      setSection('basic')
      setFormErrors({})
    }
  }, [record, open])

  const [formErrors, setFormErrors] = useState<{ first_name?: string; email?: string }>({})

  const validateContactForm = () => {
    const errs: { first_name?: string; email?: string } = {}
    if (!String(form.first_name ?? '').trim()) {
      errs.first_name = 'First name is required.'
    }
    const rawEmail = String(form.email ?? '').trim()
    if (!rawEmail) {
      errs.email = 'Email address is required.'
    } else if (!isValidClientEmail(rawEmail)) {
      errs.email = 'Enter a valid email address (e.g. name@company.com).'
    }
    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  const save = async () => {
    if (!validateContactForm()) {
      toast('Please fix the highlighted validation errors.', 'bad')
      return
    }
    const payload = {
      ...form,
      first_name: String(form.first_name).trim(),
      last_name: String(form.last_name ?? '').trim(),
      email: String(form.email).trim().toLowerCase(),
    }
    setBusy(true)
    try {
      if (record?.id) {
        await patch(`/api/resources/contacts/${record.id}`, payload)
        toast('Contact updated successfully.', 'good')
      } else {
        await post('/api/resources/contacts', payload)
        toast('Contact created successfully.', 'good')
      }
      await refreshMeta()
      onSaved()
    } catch (err: any) {
      const serverFields = err?.fields as Record<string, string> | undefined
      if (serverFields?.email || serverFields?.first_name) {
        setFormErrors({
          first_name: serverFields.first_name,
          email: serverFields.email,
        })
      }
      toast(err?.message ?? 'Failed to save contact.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={record ? 'Edit Contact' : 'Add Contact'}
      subtitle="Complete CRM contact profile with structured sections"
      wide
      footer={
        <div className="flex w-full items-center justify-between">
          <span className="text-[11.5px] text-faint">Fields marked * are required</span>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={() => void save()} loading={busy}>
              {record ? 'Save Changes' : 'Create contact →'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-[13px]">
        {/* Basic Info Orange Header Banner matching Competitor Screenshot 5 */}
        <div className="rounded-xl overflow-hidden border border-line bg-surface">
          <div className="flex items-center gap-2 bg-gradient-to-r from-accent to-teal px-4 py-2.5 text-white shadow-xs">
            <User size={15} />
            <span className="font-bold text-[13px] tracking-wide">Basic Info</span>
          </div>
          <div className="p-4 space-y-4">
            {/* Profile photo upload matching Screenshot 5 */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-line bg-surface-2/40">
              <div className="flex items-center gap-3">
                {form.photo_url || form.avatar_url ? (
                  <img
                    src={form.photo_url || form.avatar_url}
                    alt="Profile preview"
                    className="size-11 rounded-xl object-cover border border-line shadow-2xs"
                  />
                ) : (
                  <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 font-bold text-sm">
                    {form.first_name ? form.first_name.slice(0, 2).toUpperCase() : 'CO'}
                  </div>
                )}
                <div>
                  <div className="text-[12px] font-semibold text-ink">Profile photo</div>
                  <div className="text-[11px] text-muted">JPG, PNG, GIF or WebP · max 2 MB</div>
                </div>
              </div>
              <label className="cursor-pointer rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-accent-hover">
                <Upload size={12} className="inline mr-1.5" />
                <span>Upload photo</span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onload = (ev) => {
                        const url = ev.target?.result as string
                        setForm((prev: any) => ({ ...prev, photo_url: url, avatar_url: url }))
                        toast('Profile photo updated.', 'good')
                      }
                      reader.readAsDataURL(file)
                    }
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormRow label="First Name *" error={formErrors.first_name}>
                <input
                  className={cx('gx-input', formErrors.first_name && 'border-danger focus:border-danger')}
                  placeholder="e.g. Jane"
                  value={form.first_name}
                  onChange={(e) => {
                    setForm({ ...form, first_name: e.target.value })
                    if (formErrors.first_name) setFormErrors((prev) => ({ ...prev, first_name: undefined }))
                  }}
                  required
                />
              </FormRow>
              <FormRow label="Last Name">
                <input
                  className="gx-input"
                  placeholder="e.g. Doe"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </FormRow>
              <FormRow label="Designation">
                <input
                  className="gx-input"
                  placeholder="e.g. Head of Sales"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                />
              </FormRow>
              <FormRow label="Company Name">
                <input
                  className="gx-input"
                  placeholder="e.g. gofox.io or GoFox"
                  value={form.company_name ?? ''}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                />
              </FormRow>
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-semibold text-ink">Email *</label>
                  <label className="flex items-center gap-1.5 text-[11px] text-muted cursor-pointer">
                    <BrandCheckbox
                      checked={Boolean(form.email_opt_out)}
                      onChange={(checked) => setForm({ ...form, email_opt_out: checked ? 1 : 0 })}
                      ariaLabel="Email Opt Out"
                    />
                    <span>Email Opt Out</span>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select className="gx-select">
                    <option>Primary</option>
                    <option>Work</option>
                    <option>Personal</option>
                  </select>
                  <input
                    className={cx('gx-input col-span-2', formErrors.email && 'border-danger focus:border-danger')}
                    type="email"
                    placeholder="name@gofox.io"
                    value={form.email}
                    onChange={(e) => {
                      const val = e.target.value
                      setForm({ ...form, email: val })
                      if (formErrors.email && isValidClientEmail(val)) {
                        setFormErrors((prev) => ({ ...prev, email: undefined }))
                      }
                    }}
                    onBlur={() => {
                      const trimmed = String(form.email ?? '').trim()
                      if (trimmed && !isValidClientEmail(trimmed)) {
                        setFormErrors((prev) => ({ ...prev, email: 'Enter a valid email address (e.g. name@company.com).' }))
                      }
                    }}
                    required
                  />
                </div>
                {formErrors.email && <p className="text-[11.5px] text-danger">{formErrors.email}</p>}
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[12px] font-semibold text-ink">Phone</label>
                <div className="grid grid-cols-4 gap-2">
                  <select className="gx-select">
                    <option>Work</option>
                    <option>Mobile</option>
                    <option>Direct</option>
                  </select>
                  <input
                    className="gx-input col-span-2"
                    type="tel"
                    placeholder="+91 Enter phone number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                  <input
                    className="gx-input"
                    placeholder="Ext"
                    value={form.phone_ext ?? ''}
                    onChange={(e) => setForm({ ...form, phone_ext: e.target.value })}
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <FormRow label="Tags">
                  <TagChipsInput
                    value={form.tags}
                    onChange={(next) => setForm({ ...form, tags: next })}
                    placeholder="Type a tag and press Enter or comma"
                    suggestions={['Lead', 'Enterprise', 'VIP', 'Technology', 'Inbound', 'Customer']}
                  />
                </FormRow>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-line">
                <div className="text-[11.5px] font-bold uppercase tracking-wider text-faint mb-2">Custom fields</div>
                <FormRow label="Annual Salary">
                  <input
                    className="gx-input"
                    placeholder="$120,000"
                    value={form.annual_salary ?? ''}
                    onChange={(e) => setForm({ ...form, annual_salary: e.target.value })}
                  />
                </FormRow>
              </div>
            </div>
          </div>
        </div>

        {/* Section Navigation Tabs (Page 10) */}
        <div className="flex border-b border-line pb-1 gap-2">
          {[
            { key: 'basic', label: '1. Basic Info' },
            { key: 'address', label: '2. Address Info' },
            { key: 'social', label: '3. Social Profile' },
            { key: 'access', label: '4. Access & Tags' },
          ].map((sec) => (
            <button
              key={sec.key}
              type="button"
              className={cx(
                'px-3 py-1.5 rounded-lg text-[12px] font-semibold transition',
                section === sec.key ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-surface-2'
              )}
              onClick={() => setSection(sec.key as any)}
            >
              {sec.label}
            </button>
          ))}
        </div>

        {/* 1. Basic Info */}
        {section === 'basic' ? (
          <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Primary Information</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormRow label="First Name *">
                <input
                  className="gx-input"
                  placeholder="John"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </FormRow>
              <FormRow label="Last Name">
                <input
                  className="gx-input"
                  placeholder="Doe"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </FormRow>
              <FormRow label="Email Address *">
                <input
                  className="gx-input"
                  type="email"
                  placeholder="john.doe@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </FormRow>
              <FormRow label="Phone Number">
                <input
                  className="gx-input"
                  type="tel"
                  placeholder="+1 555 0122"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </FormRow>
              <FormRow label="Designation / Job Title">
                <input
                  className="gx-input"
                  placeholder="Senior Account Executive"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                />
              </FormRow>
              <FormRow label="Associated Company">
                <select
                  className="gx-select"
                  value={form.company_id}
                  onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                >
                  <option value="">Select Company…</option>
                  {(meta?.companies ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormRow>
              <FormRow label="Lead Source">
                <input
                  className="gx-input"
                  placeholder="Referral / Organic"
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                />
              </FormRow>
              <FormRow label="Account Owner">
                <select
                  className="gx-select"
                  value={form.owner_id}
                  onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
                >
                  {(meta?.users ?? []).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </FormRow>
            </div>
          </div>
        ) : null}

        {/* 2. Address Info */}
        {section === 'address' ? (
          <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Address Details</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <FormRow label="Street Address">
                  <input
                    className="gx-input"
                    placeholder="200 Broadway Ave"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </FormRow>
              </div>
              <FormRow label="City">
                <input
                  className="gx-input"
                  placeholder="New York"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </FormRow>
              <FormRow label="State / Province">
                <input
                  className="gx-input"
                  placeholder="NY"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </FormRow>
              <FormRow label="Postal Code">
                <input
                  className="gx-input"
                  placeholder="10001"
                  value={form.postal_code}
                  onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                />
              </FormRow>
              <FormRow label="Country">
                <input
                  className="gx-input"
                  placeholder="United States"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                />
              </FormRow>
            </div>
          </div>
        ) : null}

        {/* 3. Social Profile */}
        {section === 'social' ? (
          <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Social & Online Profiles</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormRow label="LinkedIn Profile URL">
                <input
                  className="gx-input"
                  type="url"
                  placeholder="https://linkedin.com/in/username"
                  value={form.linkedin}
                  onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                />
              </FormRow>
              <FormRow label="Twitter / X Handle">
                <input
                  className="gx-input"
                  placeholder="@handle"
                  value={form.twitter}
                  onChange={(e) => setForm({ ...form, twitter: e.target.value })}
                />
              </FormRow>
            </div>
          </div>
        ) : null}

        {/* 4. Access & Tags */}
        {section === 'access' ? (
          <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <div className="font-semibold text-[13.5px] text-ink border-b border-line pb-2">Preferences & Tags</div>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.email_opt_out)}
                  onChange={(e) => setForm({ ...form, email_opt_out: e.target.checked ? 1 : 0 })}
                  className="size-4 accent-[var(--color-accent)]"
                />
                <span className="text-[13px] font-medium text-ink">Marketing Email Opt-Out (Do not send campaigns)</span>
              </label>
              <FormRow label="Tags (comma-separated)">
                <input
                  className="gx-input"
                  placeholder="decision-maker, vip, q4-lead"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </FormRow>
              <FormRow label="Background Notes">
                <textarea
                  className="gx-input min-h-[70px]"
                  placeholder="Key relationship background or personal notes..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </FormRow>
            </div>
          </div>
        ) : null}
      </div>
    </Drawer>
  )
}

function QuickTaskModal({
  open,
  onClose,
  record,
  relatedType,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  record: Row
  relatedType: 'company' | 'contact'
  onCreated: () => void
}) {
  const { meta, toast } = useApp()
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('medium')
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10))
  const [assigneeId, setAssigneeId] = useState(record.owner_id ? String(record.owner_id) : '')
  const [desc, setDesc] = useState('')
  const [busy, setBusy] = useState(false)

  const recordName = relatedType === 'contact'
    ? `${record.first_name ?? ''} ${record.last_name ?? ''}`.trim() || 'Contact'
    : String(record.name ?? 'Company')

  useEffect(() => {
    if (!open) return
    setTitle('')
    setPriority('medium')
    setDueDate(new Date(Date.now() + 86400000).toISOString().slice(0, 10))
    setAssigneeId(record.owner_id ? String(record.owner_id) : '')
    setDesc('')
  }, [open, record.id, record.owner_id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast('Please enter a task title.', 'bad')
      return
    }
    setBusy(true)
    try {
      await post('/api/resources/tasks', {
        title: title.trim(),
        description: desc.trim() || `Follow up with ${recordName}`,
        type: 'task',
        priority,
        status: 'open',
        due_date: dueDate,
        assignee_id: assigneeId || null,
        related_type: relatedType,
        related_id: record.id,
      })
      toast(`Task created for ${recordName}.`, 'good')
      onCreated()
      onClose()
    } catch (err: any) {
      toast(err?.message ?? 'Could not create task.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Add Task for ${recordName}`} wide>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2/50 px-3 py-2 text-[12px] text-muted">
          {relatedType === 'company' ? <Building2 size={14} /> : <User size={14} />}
          <span>Associated with</span>
          <span className="font-semibold text-ink">{recordName}</span>
        </div>
        <FormRow label="Task Title *">
          <input
            className="gx-input"
            placeholder="e.g. Follow up regarding contract renewal"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </FormRow>
        <div className="grid grid-cols-2 gap-3">
          <FormRow label="Priority">
            <select className="gx-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </FormRow>
          <FormRow label="Due Date">
            <input type="date" className="gx-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </FormRow>
        </div>
        <FormRow label="Assignee">
          <select className="gx-select" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
            <option value="">Unassigned</option>
            {(meta?.users ?? []).map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
        </FormRow>
        <FormRow label="Description (optional)">
          <textarea
            className="gx-input min-h-[64px]"
            placeholder="Details or action items..."
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </FormRow>
        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary" loading={busy}>Create Task</Button>
        </div>
      </form>
    </Modal>
  )
}

function QuickDealModal({
  open,
  onClose,
  contact,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  contact: Row
  onCreated: () => void
}) {
  const { meta, toast } = useApp()
  const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Contact'
  const [name, setName] = useState(`${fullName} - Opportunity`)
  const [value, setValue] = useState('25000')
  const [stageId, setStageId] = useState(() => meta?.stages?.[0]?.id ? String(meta.stages[0].id) : '')
  const [expectedClose, setExpectedClose] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10))
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast('Please enter a deal name.', 'bad')
      return
    }
    setBusy(true)
    try {
      await post('/api/resources/deals', {
        name: name.trim(),
        value: Number(value) || 0,
        stage_id: stageId || (meta?.stages?.[0]?.id ? String(meta.stages[0].id) : null),
        contact_id: contact.id,
        company_id: contact.company_id || null,
        owner_id: contact.owner_id || null,
        expected_close: expectedClose,
        status: 'open',
      })
      toast(`Deal "${name.trim()}" created successfully.`, 'good')
      onCreated()
      onClose()
    } catch (err: any) {
      toast(err?.message ?? 'Could not create deal.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`New Deal for ${fullName}`} wide>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormRow label="Deal Name *">
          <input className="gx-input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </FormRow>
        <div className="grid grid-cols-2 gap-3">
          <FormRow label="Value ($/INR)">
            <input type="number" className="gx-input" value={value} onChange={(e) => setValue(e.target.value)} />
          </FormRow>
          <FormRow label="Expected Close">
            <input type="date" className="gx-input" value={expectedClose} onChange={(e) => setExpectedClose(e.target.value)} />
          </FormRow>
        </div>
        <FormRow label="Pipeline Stage">
          <select className="gx-select" value={stageId} onChange={(e) => setStageId(e.target.value)}>
            {(meta?.stages ?? []).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </FormRow>
        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary" loading={busy}>Save Deal</Button>
        </div>
      </form>
    </Modal>
  )
}

function QuickCallModal({
  open,
  onClose,
  contact,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  contact: Row
  onCreated: () => void
}) {
  const { toast } = useApp()
  const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Contact'
  const [number, setNumber] = useState(contact.phone ? String(contact.phone) : '')
  const [outcome, setOutcome] = useState('connected')
  const [duration, setDuration] = useState('180')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!number.trim()) {
      toast('Please enter a phone number.', 'bad')
      return
    }
    setBusy(true)
    try {
      await post('/api/resources/calls', {
        number: number.trim(),
        direction: 'outbound',
        started_at: new Date().toISOString(),
        duration: Number(duration) || 60,
        outcome,
        contact_id: contact.id,
        notes: notes.trim() || `Outbound phone call with ${fullName}`,
      })
      toast('Call logged to timeline.', 'good')
      onCreated()
      onClose()
      setNotes('')
    } catch (err: any) {
      toast(err?.message ?? 'Could not log call.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Log Call with ${fullName}`} wide>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormRow label="Phone Number *">
          <input className="gx-input" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="+1 555-0199" />
        </FormRow>
        <div className="grid grid-cols-2 gap-3">
          <FormRow label="Call Outcome">
            <select className="gx-select" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
              <option value="connected">Connected & Discussed</option>
              <option value="left_voicemail">Left Voicemail</option>
              <option value="no_answer">No Answer</option>
              <option value="busy">Busy / Callback Requested</option>
              <option value="wrong_number">Wrong Number</option>
            </select>
          </FormRow>
          <FormRow label="Duration (seconds)">
            <input type="number" className="gx-input" value={duration} onChange={(e) => setDuration(e.target.value)} />
          </FormRow>
        </div>
        <FormRow label="Call Notes">
          <textarea className="gx-input min-h-[70px]" placeholder="Meeting summary, key objections, next steps..." value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormRow>
        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary" loading={busy}>Save Call Record</Button>
        </div>
      </form>
    </Modal>
  )
}

function QuickNoteModal({
  open,
  onClose,
  contact,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  contact: Row
  onCreated: () => void
}) {
  const { toast } = useApp()
  const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Contact'
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!note.trim()) {
      toast('Please enter note content.', 'bad')
      return
    }
    setBusy(true)
    try {
      await post('/api/resources/activities', {
        entity_type: 'contact',
        entity_id: contact.id,
        activity_type: 'note',
        title: 'Discussion Note',
        description: note.trim(),
      })
      toast('Note added to timeline.', 'good')
      onCreated()
      onClose()
      setNote('')
    } catch (err: any) {
      toast(err?.message ?? 'Could not add note.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Add Note for ${fullName}`} wide>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormRow label="Note Content *">
          <textarea
            className="gx-input min-h-[100px]"
            placeholder="Key discussion points, customer feedback, preferences..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            autoFocus
          />
        </FormRow>
        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary" loading={busy}>Save Note</Button>
        </div>
      </form>
    </Modal>
  )
}

export function ContactDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { meta, schema, toast } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('overview')
  const [editing, setEditing] = useState(false)
  const [quickTaskOpen, setQuickTaskOpen] = useState(false)
  const [quickDealOpen, setQuickDealOpen] = useState(false)
  const [quickCallOpen, setQuickCallOpen] = useState(false)
  const [quickNoteOpen, setQuickNoteOpen] = useState(false)
  const { data, loading, error, reload } = useFetch<{ record: Row; activity: Row[] }>(id ? `/api/resources/contacts/${id}` : null)

  if (!id) return null
  if (loading) {
    return (
      <Drawer open={true} onClose={onClose} title="Loading contact…" wide>
        <div className="flex items-center justify-center py-12">
          <Spinner label="Loading contact" />
        </div>
      </Drawer>
    )
  }
  if (error || !data) {
    return (
      <Drawer open={true} onClose={onClose} title="Contact not found" wide>
        <div className="p-5 text-sm text-danger">{error?.message ?? 'The contact could not be loaded.'}</div>
      </Drawer>
    )
  }
  const record = data.record
  const def = schema.contacts
  const company = meta?.companies.find((c) => c.id === record.company_id)
  const owner = meta?.users.find((u) => u.id === record.owner_id)
  const fullName = `${record.first_name ?? ''} ${record.last_name ?? ''}`.trim()

  return (
    <>
      <Drawer
        open={true}
        onClose={onClose}
        title={fullName || 'Contact'}
        subtitle={[record.designation, company?.name].filter(Boolean).join(' · ') || 'Contact record'}
        wide
        footer={
          <>
            <Button size="sm" onClick={() => setEditing(true)}>
              <Pencil size={13} /> Edit
            </Button>
            <Button size="sm" variant="primary" onClick={() => { onClose(); navigate(`/contacts/${record.id}`) }}>
              Open full page
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Avatar name={fullName} size={48} />
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold">{fullName}</div>
              <div className="text-[12.5px] text-muted">{[record.designation, company?.name].filter(Boolean).join(' · ')}</div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {record.email ? (
                  <a
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-[12px] font-medium hover:bg-blue-100 transition shadow-xs"
                    href={`mailto:${record.email}`}
                  >
                    <Mail size={13} /> Email
                  </a>
                ) : null}
                {record.phone ? (
                  <a
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[12px] font-medium hover:bg-emerald-100 transition shadow-xs"
                    href={`tel:${record.phone}`}
                  >
                    <Phone size={13} /> Call
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/contacts/${record.id}`)
                    toast('Contact link copied to clipboard.', 'good')
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-200 bg-purple-50 text-purple-700 text-[12px] font-medium hover:bg-purple-100 transition shadow-xs"
                >
                  <Share2 size={13} /> Share
                </button>
                <button
                  type="button"
                  onClick={() => setQuickTaskOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-ink text-[12px] font-medium hover:bg-surface-2 transition shadow-xs"
                >
                  <Plus size={13} /> Task
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDealOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 text-[12px] font-medium hover:bg-amber-100 transition shadow-xs"
                >
                  <Plus size={13} /> Deal
                </button>
                <button
                  type="button"
                  onClick={() => setQuickNoteOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-[12px] font-medium hover:bg-slate-100 transition shadow-xs"
                >
                  <Plus size={13} /> Note
                </button>
                <button
                  type="button"
                  onClick={() => setQuickCallOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-200 bg-teal-50 text-teal-700 text-[12px] font-medium hover:bg-teal-100 transition shadow-xs"
                >
                  <Phone size={13} /> Call
                </button>
              </div>
            </div>
            <div className="shrink-0 space-y-1 text-right text-[11.5px]">
              <StatusBadge value={record.status} />
              {record.score !== null && record.score !== undefined ? (
                <div className="text-muted font-medium">Score {record.score}</div>
              ) : null}
            </div>
          </div>

          {record.tags ? (
            <div className="flex flex-wrap gap-1.5">
              {String(record.tags)
                .split(',')
                .filter(Boolean)
                .map((tag) => (
                  <span key={tag} className="gx-badge">
                    {tag.trim()}
                  </span>
                ))}
            </div>
          ) : null}

          <Tabs
            tabs={[
              { key: 'overview', label: 'Overview' },
              { key: 'activity', label: 'Activity', count: data.activity.length },
              { key: 'deals', label: 'Deals' },
              { key: 'tasks', label: 'Tasks' },
              { key: 'tickets', label: 'Tickets' },
              { key: 'calls', label: 'Calls' },
              { key: 'documents', label: 'Documents' },
              { key: 'events', label: 'Meetings' },
            ]}
            active={tab}
            onChange={setTab}
          />

          <div className="min-h-[200px]">
            {tab === 'overview' ? (
              <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {(def?.fields ?? []).map((field) => (
                  <div key={field.key}>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.03em] text-faint">{field.label}</dt>
                    <dd className="mt-0.5 text-[13px]">
                      <FieldValue entity="contacts" field={field.key} value={record[field.key]} />
                    </dd>
                  </div>
                ))}
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.03em] text-faint">Company</dt>
                  <dd className="mt-0.5 text-[13px]">{company?.name ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.03em] text-faint">Owner</dt>
                  <dd className="mt-0.5 text-[13px]">{owner?.name ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.03em] text-faint">Created</dt>
                  <dd className="mt-0.5 text-[13px]">{formatDate(record.created_at)}</dd>
                </div>
              </dl>
            ) : tab === 'activity' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-[12px] font-semibold text-ink">Timeline & Notes</span>
                  <Button size="sm" variant="default" onClick={() => setQuickNoteOpen(true)}>
                    <Plus size={12} /> Add Note
                  </Button>
                </div>
                <ActivityFeed items={data.activity} />
              </div>
            ) : tab === 'deals' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-[12px] font-semibold text-ink">Associated Deals</span>
                  <Button size="sm" variant="primary" onClick={() => setQuickDealOpen(true)}>
                    <Plus size={12} /> Add Deal
                  </Button>
                </div>
                <RelatedList relation={{ entity: 'deals', foreignKey: 'contact_id', label: 'Deals' }} record={record} />
              </div>
            ) : tab === 'tasks' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-[12px] font-semibold text-ink">Action Items & Tasks</span>
                  <Button size="sm" variant="primary" onClick={() => setQuickTaskOpen(true)}>
                    <Plus size={12} /> Add Task
                  </Button>
                </div>
                <RelatedList relation={{ entity: 'tasks', foreignKey: 'related_id', label: 'Tasks', extra: { related_type: 'contact' } }} record={record} />
              </div>
            ) : tab === 'tickets' ? (
              <RelatedList relation={{ entity: 'tickets', foreignKey: 'contact_id', label: 'Tickets' }} record={record} />
            ) : tab === 'calls' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-[12px] font-semibold text-ink">Call Logs</span>
                  <Button size="sm" variant="primary" onClick={() => setQuickCallOpen(true)}>
                    <Phone size={12} /> Log Call
                  </Button>
                </div>
                <RelatedList relation={{ entity: 'calls', foreignKey: 'contact_id', label: 'Calls' }} record={record} />
              </div>
            ) : tab === 'documents' ? (
              <RelatedList relation={{ entity: 'documents', foreignKey: 'contact_id', label: 'Documents' }} record={record} />
            ) : tab === 'events' ? (
              <RelatedList relation={{ entity: 'events', foreignKey: 'contact_id', label: 'Meetings' }} record={record} />
            ) : null}
          </div>
        </div>
      </Drawer>

      <AddContactDrawer
        open={editing}
        record={record}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          reload()
        }}
      />

      <QuickTaskModal
        open={quickTaskOpen}
        record={record}
        relatedType="contact"
        onClose={() => setQuickTaskOpen(false)}
        onCreated={() => reload()}
      />
      <QuickDealModal
        open={quickDealOpen}
        contact={record}
        onClose={() => setQuickDealOpen(false)}
        onCreated={() => reload()}
      />
      <QuickCallModal
        open={quickCallOpen}
        contact={record}
        onClose={() => setQuickCallOpen(false)}
        onCreated={() => reload()}
      />
      <QuickNoteModal
        open={quickNoteOpen}
        contact={record}
        onClose={() => setQuickNoteOpen(false)}
        onCreated={() => reload()}
      />
    </>
  )
}

export function ContactDetailPage({ id }: { id: string }) {
  const { meta, toast } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('activities')
  const [activitySubTab, setActivitySubTab] = useState<'all' | 'calls' | 'analytics' | 'audit'>('all')
  const [editing, setEditing] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [taskSlideOverOpen, setTaskSlideOverOpen] = useState(false)
  const [tasksRefreshKey, setTasksRefreshKey] = useState(0)

  const { data, loading, error, reload } = useFetch<{ record: Row; activity: Row[] }>(`/api/resources/contacts/${id}`)

  // Fetch tasks directly associated with this contact
  const { data: tasksData, reload: reloadTasks } = useFetch<{ rows?: Row[]; data?: Row[]; total?: number }>(
    `/api/resources/tasks?related_type=contact&related_id=${id}&limit=100`,
    [id, tasksRefreshKey]
  )
  const contactTasks = ((tasksData as any)?.data || (tasksData as any)?.rows || (Array.isArray(tasksData) ? tasksData : [])) as any[]

  // Fetch real email analytics & tracking activity for Contact 360
  const { data: emailActivityData } = useFetch<any>(`/api/email-analytics/contact/${id}`, [id])

  if (loading) return <Spinner label="Loading contact 360° profile..." />
  if (error || !data) return <div className="p-6 text-sm text-danger">Contact record not found.</div>

  const contact = data.record
  const company = meta?.companies.find((c) => c.id === contact.company_id)
  const owner = meta?.users.find((u) => u.id === contact.owner_id)
  const fullName = `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Unnamed Contact'

  const handleAddNote = async () => {
    if (!newNote.trim()) return
    setBusy(true)
    try {
      await post('/api/resources/activities', {
        entity_type: 'contact',
        entity_id: id,
        activity_type: 'note',
        title: 'Discussion Note',
        description: newNote.trim(),
      })
      toast('Activity note logged.', 'good')
      setNewNote('')
      reload()
    } catch {
      toast('Could not save note.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const toggleTaskStatus = async (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'open' : 'completed'
    try {
      await patch(`/api/resources/tasks/${taskId}`, { status: nextStatus })
      toast(nextStatus === 'completed' ? 'Task marked complete.' : 'Task re-opened.', 'good')
      reloadTasks()
      reload()
    } catch {
      toast('Could not update task status.', 'bad')
    }
  }

  const deleteTask = async (taskId: string) => {
    if (!confirm('Delete this task?')) return
    try {
      await del(`/api/resources/tasks/${taskId}`)
      toast('Task deleted.', 'good')
      reloadTasks()
      reload()
    } catch {
      toast('Could not delete task.', 'bad')
    }
  }

  const contactTabs = [
    { key: 'activities', label: 'Activities', count: (data.activity?.length || 0) },
    { key: 'calls', label: 'Calls' },
    { key: 'notes', label: 'Notes' },
    { key: 'deals', label: 'Deals' },
    { key: 'tasks', label: 'Tasks', count: contactTasks.length },
    { key: 'workflows', label: 'Workflows' },
    { key: 'automations', label: 'Automations' },
    { key: 'proposals', label: 'Proposals' },
    { key: 'quotes', label: 'Quotes' },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[18px] font-semibold tracking-tight text-ink">{fullName}</h1>
            <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold text-accent">Contact</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
            <Link to="/" className="hover:text-ink">Home</Link>
            <span>&gt;</span>
            <Link to="/contacts" className="hover:text-ink">Contacts</Link>
            <span>&gt;</span>
            <span className="font-medium text-ink">{contact.designation || company?.name || 'Contact record'}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              const all = meta?.contacts ?? []
              const idx = all.findIndex((c) => c.id === id)
              if (idx > 0) navigate(`/contacts/${all[idx - 1].id}`)
              else navigate('/contacts')
            }}
            title="Previous contact"
            className="size-8 rounded-lg border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={() => {
              const all = meta?.contacts ?? []
              const idx = all.findIndex((c) => c.id === id)
              if (idx >= 0 && idx < all.length - 1) navigate(`/contacts/${all[idx + 1].id}`)
              else navigate('/contacts')
            }}
            title="Next contact"
            className="size-8 rounded-lg border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition"
          >
            <ChevronRight size={14} />
          </button>
          <button
            onClick={() => reload()}
            title="Refresh profile"
            className="size-8 rounded-lg border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition ml-1"
          >
            <RefreshCw size={13} />
          </button>
          <button
            onClick={() => setEditing(true)}
            title="Full Edit"
            className="size-8 rounded-lg border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink transition"
          >
            <Maximize2 size={13} />
          </button>
        </div>
      </div>

      <div className="w-full">
        <div className="grid gap-5 p-4 sm:p-5 grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_270px] 2xl:grid-cols-[320px_minmax(0,1fr)_300px] w-full max-w-full">
          <div className="space-y-4">
            {/* Profile Avatar Card */}
            <Card className="gx-card-hover p-5 text-center bg-surface border-line shadow-xs">
              {contact.photo_url || contact.avatar_url ? (
                <img
                  src={contact.photo_url || contact.avatar_url}
                  alt=""
                  className="mx-auto mb-3 size-16 rounded-full object-cover border border-line shadow-xs"
                />
              ) : (
                <div className="mx-auto mb-3 grid size-16 place-items-center rounded-full bg-accent-soft text-accent text-xl font-bold">
                  {initials(fullName) || 'PG'}
                </div>
              )}
              <h2 className="text-[17px] font-bold text-ink">{fullName}</h2>

              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="rounded-full border border-line bg-surface-2 px-3 py-0.5 text-[11.5px] font-medium text-muted">
                  Contact
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-warn">
                  ★ <span className="text-muted font-normal text-[11px]">{contact.score ?? 0}</span>
                </span>
              </div>

              {/* 6 Distinct Round Quick Action Buttons */}
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  title="Send Email / Message"
                  onClick={() => {
                    if (contact.email) {
                      window.open(`mailto:${contact.email}`)
                    } else {
                      toast('No email address on file for this contact.', 'bad')
                    }
                  }}
                  className="size-9 rounded-xl border border-blue-200 bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-100 hover:border-blue-300 transition shadow-xs"
                >
                  <Mail size={14} />
                </button>
                <button
                  title="Call Phone (Twilio Dial Pad with Recording)"
                  onClick={() => {
                    if (contact.phone) {
                      window.dispatchEvent(new CustomEvent('gofox:dial', { detail: { number: contact.phone, contact_id: contact.id } }))
                    } else {
                      toast('No phone number on file for this contact.', 'bad')
                    }
                  }}
                  className="size-9 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 hover:border-emerald-300 transition shadow-xs"
                >
                  <Phone size={14} />
                </button>
                <button
                  title="Create Task for this Contact"
                  onClick={() => setTaskSlideOverOpen(true)}
                  className="size-9 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-100 hover:border-indigo-300 transition shadow-xs"
                >
                  <CheckSquare size={14} />
                </button>
                <button
                  title="Share / Connect"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href)
                    toast('Profile link copied to clipboard.', 'good')
                  }}
                  className="size-9 rounded-xl border border-purple-200 bg-purple-50 text-purple-600 flex items-center justify-center hover:bg-purple-100 hover:border-purple-300 transition shadow-xs"
                >
                  <Share2 size={14} />
                </button>
                <button
                  title="Edit Contact"
                  onClick={() => setEditing(true)}
                  className="size-9 rounded-xl border border-amber-200 bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-100 hover:border-amber-300 transition shadow-xs"
                >
                  <Pencil size={14} />
                </button>
                <button
                  title="Delete Contact"
                  onClick={async () => {
                    if (confirm('Delete this contact?')) {
                      await del(`/api/resources/contacts/${id}`)
                      toast('Contact removed.', 'good')
                      navigate('/contacts')
                    }
                  }}
                  className="size-9 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 hover:border-rose-300 transition shadow-xs"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </Card>

            {/* Basic Information Card */}
            <Card className="overflow-hidden bg-surface border-line shadow-xs">
              <div className="bg-blue-50/70 border-b border-blue-100 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen size={14} className="text-blue-600" />
                  <span className="text-[13px] font-semibold text-blue-700">Basic Information</span>
                </div>
              </div>
              <div className="p-4 space-y-3.5 text-[12.5px]">
                {/* Email */}
                <div className="flex items-start gap-2.5">
                  <div className="size-6 rounded bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Mail size={12} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-ink font-medium truncate">{contact.email || 'No email provided'}</span>
                      {contact.email ? (
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(String(contact.email))
                            toast('Email copied to clipboard', 'good')
                          }}
                          className="text-muted hover:text-ink p-0.5"
                          title="Copy email"
                        >
                          <Copy size={11} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-2.5">
                  <div className="size-6 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Phone size={12} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-ink font-medium truncate">
                        {contact.phone ? (
                          <a href={`tel:${contact.phone}`} className="hover:underline text-emerald-700 font-semibold">
                            {contact.phone}
                          </a>
                        ) : (
                          <span className="text-muted">No phone provided</span>
                        )}
                      </span>
                      {contact.phone ? (
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(String(contact.phone))
                            toast('Phone copied to clipboard', 'good')
                          }}
                          className="text-muted hover:text-ink p-0.5"
                          title="Copy phone"
                        >
                          <Copy size={11} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="flex items-start gap-2.5">
                  <div className="size-6 rounded bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin size={12} />
                  </div>
                  <div className="text-ink leading-tight">
                    <div>{contact.address || contact.city || 'No address specified'}</div>
                    {(contact.city || contact.state || contact.country) ? (
                      <div className="text-muted text-[11px] mt-0.5">
                        {[contact.city, contact.state, contact.country].filter(Boolean).join(', ')}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Created Date */}
                <div className="flex items-start gap-2.5">
                  <div className="size-6 rounded bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Calendar size={12} />
                  </div>
                  <div className="text-muted text-[11.5px]">
                    Created on {formatDateTime(String(contact.created_at ?? ''))}
                  </div>
                </div>
              </div>
            </Card>

            {/* Email Marketing & Delivery Intelligence Card */}
            <Card className="overflow-hidden bg-surface border-line shadow-xs">
              <div className="bg-orange-50/70 border-b border-orange-100 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-orange-600" />
                  <span className="text-[13px] font-semibold text-orange-800">Email Marketing & 360°</span>
                </div>
                {emailActivityData?.isOptedOut ? (
                  <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                    Unsubscribed
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                    Active Subscriber
                  </span>
                )}
              </div>
              <div className="p-4 space-y-3 text-[12px]">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-surface-2/60 border border-line">
                    <div className="text-[10px] text-muted uppercase font-bold">Campaigns</div>
                    <div className="text-base font-black text-ink mt-0.5">
                      {emailActivityData?.stats?.campaignsReceived ?? 0}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-surface-2/60 border border-line">
                    <div className="text-[10px] text-muted uppercase font-bold">Unique Opens</div>
                    <div className="text-base font-black text-emerald-600 mt-0.5">
                      {emailActivityData?.stats?.opens ?? 0}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-surface-2/60 border border-line">
                    <div className="text-[10px] text-muted uppercase font-bold">Link Clicks</div>
                    <div className="text-base font-black text-indigo-600 mt-0.5">
                      {emailActivityData?.stats?.clicks ?? 0}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-surface-2/60 border border-line">
                    <div className="text-[10px] text-muted uppercase font-bold">Bounces</div>
                    <div className="text-base font-black text-rose-600 mt-0.5">
                      {emailActivityData?.stats?.bounces ?? 0}
                    </div>
                  </div>
                </div>

                {emailActivityData?.stats?.lastOpenedAt && (
                  <div className="text-[11px] text-muted flex items-center justify-between pt-1">
                    <span>Last Opened:</span>
                    <strong className="text-ink">{new Date(emailActivityData.stats.lastOpenedAt).toLocaleDateString()}</strong>
                  </div>
                )}
                {emailActivityData?.isOptedOut && emailActivityData?.unsubscribeReason && (
                  <div className="text-[10.5px] text-rose-600 p-2 rounded-lg bg-rose-50/60 border border-rose-200">
                    Reason: {emailActivityData.unsubscribeReason}
                  </div>
                )}
              </div>
            </Card>

          </div>

          <div className="min-w-0">
            <Card className="overflow-hidden bg-surface border-line shadow-xs">
              <div className="border-b border-line bg-surface px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                      {tab === 'activities' ? 'Relationship timeline' : 'Contact records'}
                    </p>
                    <h2 className="mt-1 text-[16px] font-semibold text-ink">
                      {contactTabs.find((item) => item.key === tab)?.label ?? 'Activities'}
                    </h2>
                  </div>
                  {tab === 'activities' ? (
                    <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
                      {data.activity?.length || 0} activities
                    </span>
                  ) : null}
                </div>
              </div>

              <div key={tab} className="gx-fade-up p-5">
                {tab === 'activities' ? (
                  <div className="space-y-4">
                    {/* Header + Sub-tabs */}
                    <div>
                      <h3 className="text-[16px] font-bold text-ink">Activities</h3>
                      <div className="flex items-center gap-4 border-b border-line/60 mt-2 text-[12.5px]">
                        {[
                          ['all', 'All'],
                          ['calls', 'Calls'],
                          ['analytics', 'Email analytics'],
                          ['audit', 'PII audit'],
                        ].map(([key, label]) => {
                          const active = activitySubTab === key
                          return (
                            <button
                              key={key}
                              onClick={() => setActivitySubTab(key as any)}
                              className={cx(
                                'pb-2 relative font-medium transition',
                                active ? 'font-semibold text-accent' : 'text-muted hover:text-ink'
                              )}
                            >
                              {label}
                              {active ? (
                                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
                              ) : null}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Quick Activity Note Composer */}
                    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
                      <textarea
                        className="gx-input min-h-[60px]"
                        placeholder="Log contact activity or quick discussion note..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" variant="primary" onClick={() => void handleAddNote()} loading={busy} disabled={!newNote.trim()}>
                          <Send size={12} /> Post Activity
                        </Button>
                      </div>
                    </div>

                    {/* Timeline Stream with Filtered Database Activity Records */}
                    <div className="space-y-3">
                      {(() => {
                        const allActs = data.activity || []
                        const filtered = allActs.filter((act) => {
                          if (activitySubTab === 'all') return true
                          const title = (act.title || act.summary || act.action || '').toLowerCase()
                          const actType = (act.activity_type || '').toLowerCase()
                          if (activitySubTab === 'calls') {
                            return actType === 'call' || title.includes('call')
                          }
                          if (activitySubTab === 'analytics') {
                            return actType === 'email' || title.includes('email') || title.includes('campaign') || title.includes('opened') || title.includes('clicked')
                          }
                          if (activitySubTab === 'audit') {
                            return title.includes('update') || title.includes('created') || title.includes('tag') || title.includes('score') || title.includes('audit')
                          }
                          return true
                        })

                        if (filtered.length > 0) {
                          return filtered.map((act) => {
                            const isNote = act.activity_type === 'note' || act.title?.toLowerCase().includes('note')
                            const isTag = act.title?.toLowerCase().includes('tag')
                            const isCall = act.activity_type === 'call' || act.title?.toLowerCase().includes('call')
                            const isDeal = act.entity_type === 'deal' || act.title?.toLowerCase().includes('deal')

                            const bg = isNote
                              ? 'bg-rose-500'
                              : isTag
                              ? 'bg-purple-600'
                              : isCall
                              ? 'bg-emerald-600'
                              : isDeal
                              ? 'bg-amber-500'
                              : 'bg-indigo-600'

                            const icon = isNote ? (
                              <FileText size={15} />
                            ) : isTag ? (
                              <UserCheck size={15} />
                            ) : isCall ? (
                              <Phone size={15} />
                            ) : isDeal ? (
                              <DollarSign size={15} />
                            ) : (
                              <Activity size={15} />
                            )

                            return (
                              <div
                                key={act.id}
                                className="flex items-center gap-3.5 rounded-xl border border-line bg-surface p-3.5 transition hover:shadow-xs"
                              >
                                <div className={cx('size-9 shrink-0 rounded-lg text-white flex items-center justify-center shadow-xs', bg)}>
                                  {icon}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13px] font-medium text-ink">{act.title || act.summary || act.action}</div>
                                  {act.description && act.description !== act.title ? (
                                    <div className="text-[12px] text-ink/80 mt-0.5">{act.description}</div>
                                  ) : null}
                                  <div className="text-[11px] text-muted mt-0.5">
                                    {formatDateTime(String(act.created_at ?? ''))} {act.actor ? `· ${act.actor}` : ''}
                                  </div>
                                </div>
                              </div>
                            )
                          })
                        }

                        if (activitySubTab !== 'all') {
                          return (
                            <div className="rounded-xl border border-dashed border-line bg-surface-2/30 p-6 text-center text-[12.5px] text-muted space-y-1.5">
                              <div className="font-semibold text-ink">
                                No {activitySubTab === 'calls' ? 'call logs' : activitySubTab === 'analytics' ? 'email analytics events' : 'audit logs'} recorded
                              </div>
                              <p className="text-[11.5px] text-muted max-w-sm mx-auto">
                                Switch to "All" to view general activities or post a new discussion note above.
                              </p>
                            </div>
                          )
                        }

                        return (
                          <div className="space-y-3">
                            <div className="flex items-center gap-3.5 rounded-xl border border-line bg-surface p-3.5 transition hover:shadow-xs">
                              <div className="size-9 shrink-0 rounded-lg text-white flex items-center justify-center shadow-xs bg-indigo-600">
                                <UserPlus size={15} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-[13px] font-medium text-ink">Contact created: {fullName}</div>
                                <div className="text-[11px] text-muted mt-0.5">
                                  {formatDateTime(String(contact.created_at ?? ''))} · {owner?.name || meta?.currentUser?.name || 'System'}
                                </div>
                              </div>
                            </div>
                            <div className="rounded-xl border border-dashed border-line bg-surface-2/30 p-4 text-center text-[12px] text-muted">
                              No additional notes or calls logged yet. Post an activity above or log a call to record relationship history.
                            </div>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                ) : tab === 'calls' ? (
                  <RelatedList relation={{ entity: 'calls', foreignKey: 'contact_id', label: 'Calls' }} record={contact} />
                ) : tab === 'notes' ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-2.5">
                      <textarea
                        className="gx-input min-h-[64px]"
                        placeholder="Add a permanent note about this contact..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" variant="primary" onClick={() => void handleAddNote()} loading={busy} disabled={!newNote.trim()}>
                          Save Note
                        </Button>
                      </div>
                    </div>
                    <RelatedList relation={{ entity: 'notes', foreignKey: 'entity_id', label: 'Notes', extra: { entity_type: 'contact' } }} record={contact} />
                  </div>
                ) : tab === 'deals' ? (
                  <RelatedList relation={{ entity: 'deals', foreignKey: 'contact_id', label: 'Deals' }} record={contact} />
                ) : tab === 'tasks' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-3">
                      <div>
                        <h3 className="text-[15px] font-bold text-ink">Assigned Tasks ({contactTasks.length})</h3>
                        <p className="text-[11.5px] text-muted">
                          To-dos, follow-ups, calls, and action items linked to {fullName}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => setTaskSlideOverOpen(true)}
                        className="bg-[#FF641E] hover:bg-[#e05616] text-white shadow-xs text-xs"
                      >
                        <Plus size={13} /> Add Task
                      </Button>
                    </div>

                    {contactTasks.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line bg-surface-2/30 p-8 text-center space-y-2">
                        <div className="size-10 rounded-full bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
                          <CheckSquare size={18} />
                        </div>
                        <h4 className="text-[13.5px] font-semibold text-ink">No tasks yet</h4>
                        <p className="text-[11.5px] text-muted max-w-sm mx-auto">
                          Create tasks to schedule follow-up emails, phone calls, or deal reviews with this contact.
                        </p>
                        <div className="pt-2">
                          <Button size="sm" variant="outline" onClick={() => setTaskSlideOverOpen(true)}>
                            <Plus size={12} /> Create First Task
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="divide-y divide-line/60 rounded-xl border border-line bg-surface overflow-hidden">
                        {contactTasks.map((task) => {
                          const isDone = task.status === 'completed'
                          const assignee = meta?.users.find((u) => u.id === task.assignee_id)
                          const priority = String(task.priority || 'medium').toLowerCase()
                          const prioColor =
                            priority === 'urgent'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : priority === 'high'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : priority === 'low'
                              ? 'bg-slate-50 text-slate-600 border-slate-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'

                          return (
                            <div
                              key={task.id}
                              className={cx(
                                'flex items-center justify-between gap-3 p-3.5 transition hover:bg-surface-2/50',
                                isDone ? 'bg-surface-2/20 opacity-75' : ''
                              )}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <BrandCheckbox
                                  checked={isDone}
                                  onChange={() => toggleTaskStatus(task.id, task.status)}
                                  ariaLabel={isDone ? 'Mark as open' : 'Mark as complete'}
                                  className="size-5 rounded-md"
                                />
                                <div className="min-w-0">
                                  <div
                                    className={cx(
                                      'text-[13px] font-medium text-ink truncate',
                                      isDone ? 'line-through text-muted' : ''
                                    )}
                                  >
                                    {task.title}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted mt-0.5">
                                    {task.due_date ? (
                                      <span className="flex items-center gap-1">
                                        <Calendar size={11} /> {formatDate(String(task.due_date))}
                                      </span>
                                    ) : null}
                                    {assignee ? (
                                      <span className="flex items-center gap-1">
                                        <User size={11} /> {assignee.name}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className={cx('rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase', prioColor)}>
                                  {priority}
                                </span>
                                <button
                                  onClick={() => deleteTask(task.id)}
                                  className="size-7 rounded border border-line hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center text-muted hover:text-rose-600 transition"
                                  title="Delete task"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                ) : tab === 'workflows' ? (
                  <RelatedList relation={{ entity: 'workflows', foreignKey: 'contact_id', label: 'Workflows' }} record={contact} />
                ) : tab === 'automations' ? (
                  <RelatedList relation={{ entity: 'sequences', foreignKey: 'contact_id', label: 'Automations' }} record={contact} />
                ) : tab === 'proposals' || tab === 'quotes' ? (
                  <RelatedList relation={{ entity: 'documents', foreignKey: 'contact_id', label: tab === 'proposals' ? 'Proposals' : 'Quotes' }} record={contact} />
                ) : null}
              </div>
            </Card>
          </div>

          <aside className="min-w-0 space-y-4">
            <Card className="overflow-hidden bg-surface border-line shadow-xs">
              <div className="border-b border-line bg-surface-2/60 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Settings2 size={14} className="text-accent" />
                  <h2 className="text-[13px] font-semibold text-ink">Contact properties</h2>
                </div>
              </div>
              <div className="space-y-3 p-4 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Owner</span>
                  <span className="font-medium text-ink">{owner?.name || 'Unassigned'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Company</span>
                  <span className="font-medium text-ink">
                    {company?.name ? (
                      <Link to={`/companies/${company.id}`} className="text-accent hover:underline">{company.name}</Link>
                    ) : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Designation</span>
                  <span className="font-medium text-ink">{contact.designation || '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Score</span>
                  <span className="font-medium text-ink">{contact.score ?? '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Source</span>
                  <span className="font-medium text-ink">{contact.source || '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Last modified</span>
                  <span className="text-right text-[11px] text-muted">
                    {formatDateTime(String(contact.updated_at || contact.created_at || ''))}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden bg-surface border-line shadow-xs">
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-[13px] font-semibold text-ink">Associated records</h2>
                <p className="mt-0.5 text-[11px] text-muted">Open a related record type for this contact.</p>
              </div>
              <nav className="space-y-0.5 p-2" aria-label="Contact associated records">
                {contactTabs.map((item) => {
                  const active = tab === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key)}
                      aria-pressed={active}
                      className={cx(
                        'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] transition',
                        active ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink',
                      )}
                    >
                      <span>{item.label}</span>
                      <span className="flex items-center gap-2">
                        {item.key === 'activities' ? <span className="text-[10px]">{item.count}</span> : null}
                        <ChevronRight size={13} />
                      </span>
                    </button>
                  )
                })}
              </nav>
            </Card>
          </aside>
        </div>
      </div>

      <AddContactDrawer
        open={editing}
        record={contact}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          reload()
        }}
      />

      <AddTaskSlideOver
        open={taskSlideOverOpen}
        onClose={() => setTaskSlideOverOpen(false)}
        contact={{
          id: contact.id,
          first_name: contact.first_name,
          last_name: contact.last_name,
          company_id: contact.company_id,
          company_name: company?.name,
        }}
        onTaskCreated={() => {
          reload()
          reloadTasks()
          setTasksRefreshKey((k) => k + 1)
        }}
      />
    </div>
  )
}

/* ==========================================================================
   LISTS MODULE (Competitor Page 11 Bottom & Screenshot 2)
   ========================================================================== */

export function ListsPage() {
  return <ListsWorkspace />
}

const SMART_FIELDS: Array<{ key: string; label: string; kind: 'text' | 'number' | 'date' }> = [
  { key: 'first_name', label: 'First Name', kind: 'text' },
  { key: 'last_name', label: 'Last Name', kind: 'text' },
  { key: 'full_name', label: 'Full Name', kind: 'text' },
  { key: 'email', label: 'Email', kind: 'text' },
  { key: 'phone', label: 'Phone', kind: 'text' },
  { key: 'company', label: 'Company', kind: 'text' },
  { key: 'job_title', label: 'Job Title', kind: 'text' },
  { key: 'owner', label: 'Owner', kind: 'text' },
  { key: 'country', label: 'Country', kind: 'text' },
  { key: 'state', label: 'State', kind: 'text' },
  { key: 'city', label: 'City', kind: 'text' },
  { key: 'lead_source', label: 'Lead Source', kind: 'text' },
  { key: 'status', label: 'Contact Status', kind: 'text' },
  { key: 'tags', label: 'Tags', kind: 'text' },
  { key: 'score', label: 'Score', kind: 'number' },
  { key: 'created_at', label: 'Created Date', kind: 'date' },
  { key: 'updated_at', label: 'Updated Date', kind: 'date' },
  { key: 'last_activity_at', label: 'Last Activity Date', kind: 'date' },
]

const OPERATORS_BY_KIND: Record<'text' | 'number' | 'date', Array<{ key: string; label: string }>> = {
  text: [
    { key: 'is', label: 'Is' },
    { key: 'is_not', label: 'Is Not' },
    { key: 'contains', label: 'Contains' },
    { key: 'does_not_contain', label: 'Does Not Contain' },
    { key: 'starts_with', label: 'Starts With' },
    { key: 'ends_with', label: 'Ends With' },
    { key: 'is_empty', label: 'Is Empty' },
    { key: 'is_not_empty', label: 'Is Not Empty' },
    { key: 'in', label: 'Is Any Of (comma)' },
    { key: 'not_in', label: 'Is None Of (comma)' },
  ],
  number: [
    { key: 'is', label: 'Is' },
    { key: 'is_not', label: 'Is Not' },
    { key: 'gt', label: 'Greater Than' },
    { key: 'lt', label: 'Less Than' },
    { key: 'between', label: 'Between' },
    { key: 'is_empty', label: 'Is Empty' },
    { key: 'is_not_empty', label: 'Is Not Empty' },
  ],
  date: [
    { key: 'is', label: 'Is' },
    { key: 'before', label: 'Before' },
    { key: 'after', label: 'After' },
    { key: 'between', label: 'Between' },
    { key: 'is_empty', label: 'Is Empty' },
    { key: 'is_not_empty', label: 'Is Not Empty' },
  ],
}

type BuilderCondition = { id: string; field: string; operator: string; value: string; valueTo?: string }
type BuilderGroup = { id: string; matchType: 'ALL' | 'ANY'; conditions: BuilderCondition[] }

export function CreateListDrawer({
  open,
  record,
  onClose,
  onSaved,
}: {
  open: boolean
  record: Row | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast, refreshMeta } = useApp()
  const [busy, setBusy] = useState(false)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewResult, setPreviewResult] = useState<{ total: number; data: Row[] } | null>(null)
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([])
  const [inlineCatOpen, setInlineCatOpen] = useState(false)
  const [inlineCatName, setInlineCatName] = useState('')
  const [staticContactSearch, setStaticContactSearch] = useState('')
  const [staticSelectedIds, setStaticSelectedIds] = useState<string[]>([])
  const { data: staticContactsRes } = useFetch<{ data: Row[] }>(
    open && !record?.id ? '/api/resources/contacts?limit=100&sort=first_name&dir=asc' : null,
    [open, record?.id],
  )
  const [form, setForm] = useState({
    name: record?.name ?? '',
    type: record?.type === 'smart' ? 'dynamic' : record?.type ?? 'dynamic',
    category: record?.category ?? 'Registered',
    description: record?.description ?? '',
  })

  useEffect(() => {
    if (!open) return
    get<{ categories: Array<{ id: string; name: string }> }>('/api/list-categories')
      .then((res) => setCategories(res.categories ?? []))
      .catch(() => undefined)
  }, [open])

  const [matchType, setMatchType] = useState<'ALL' | 'ANY'>('ALL')
  const [groups, setGroups] = useState<BuilderGroup[]>([
    { id: 'g1', matchType: 'ALL', conditions: [{ id: '1', field: 'status', operator: 'is', value: '' }] },
  ])

  useEffect(() => {
    if (!open) return
    setPreviewResult(null)
    let criteria: {
      matchType?: 'ALL' | 'ANY'
      conditions?: Array<{ field?: string; operator?: string; value?: string; valueTo?: string }>
      groups?: Array<{ matchType?: 'ALL' | 'ANY'; conditions?: Array<{ field?: string; operator?: string; value?: string; valueTo?: string }> }>
    } = {}
    try {
      criteria = typeof record?.criteria === 'string'
        ? (JSON.parse(record.criteria) as typeof criteria)
        : (record?.criteria as typeof criteria) ?? {}
    } catch {
      criteria = {}
    }
    setForm({
      name: String(record?.name ?? ''),
      type: record?.type === 'smart' ? 'dynamic' : String(record?.type ?? 'dynamic'),
      category: String(record?.category ?? 'Registered'),
      description: String(record?.description ?? ''),
    })
    setMatchType(criteria.matchType === 'ANY' ? 'ANY' : 'ALL')
    if (criteria.groups?.length) {
      setGroups(
        criteria.groups.map((g, gi) => ({
          id: `g${gi + 1}`,
          matchType: g.matchType === 'ANY' ? 'ANY' : 'ALL',
          conditions: (g.conditions ?? []).map((c, ci) => ({
            id: `${gi}_${ci}_${Date.now()}`,
            field: String(c.field ?? 'status'),
            operator: String(c.operator ?? 'is'),
            value: String(c.value ?? ''),
            valueTo: c.valueTo ? String(c.valueTo) : undefined,
          })),
        })),
      )
    } else if (criteria.conditions?.length) {
      setGroups([
        {
          id: 'g1',
          matchType: criteria.matchType === 'ANY' ? 'ANY' : 'ALL',
          conditions: criteria.conditions.map((c, ci) => ({
            id: `c_${ci}_${Date.now()}`,
            field: String(c.field ?? 'status'),
            operator: String(c.operator ?? 'is'),
            value: String(c.value ?? ''),
            valueTo: c.valueTo ? String(c.valueTo) : undefined,
          })),
        },
      ])
    } else {
      setGroups([{ id: 'g1', matchType: 'ALL', conditions: [{ id: '1', field: 'status', operator: 'is', value: '' }] }])
    }
  }, [record, open])

  const buildCriteriaPayload = () => ({
    matchType,
    groups: groups.map((g) => ({
      matchType: g.matchType,
      conditions: g.conditions.map(({ field, operator, value, valueTo }) => ({
        field,
        operator,
        value: value.trim(),
        ...(operator === 'between' && valueTo ? { valueTo: valueTo.trim() } : {}),
      })),
    })),
  })

  const validateGroups = () => {
    for (const g of groups) {
      if (!g.conditions.length) return false
      for (const c of g.conditions) {
        const unary = c.operator === 'is_empty' || c.operator === 'is_not_empty'
        if (!unary && !c.value.trim()) return false
        if (c.operator === 'between' && !c.valueTo?.trim()) return false
      }
    }
    return true
  }

  const runLivePreview = async () => {
    if (!validateGroups()) {
      toast('Complete all filter values before previewing.', 'bad')
      return
    }
    setPreviewBusy(true)
    try {
      const res = await post<{ total: number; data: Row[] }>('/api/lists/preview', {
        criteria: buildCriteriaPayload(),
        limit: 10,
      })
      setPreviewResult(res)
    } catch (err: any) {
      toast(err?.message ?? 'Failed to preview Smart List.', 'bad')
    } finally {
      setPreviewBusy(false)
    }
  }

  const save = async () => {
    if (!form.name.trim()) {
      toast('List name is required.', 'bad')
      return
    }
    if (form.type === 'dynamic' && !validateGroups()) {
      toast('Complete every Smart List condition before saving.', 'bad')
      return
    }
    const criteria = form.type === 'dynamic' ? JSON.stringify(buildCriteriaPayload()) : null
    setBusy(true)
    try {
      if (record?.id) {
        await patch(`/api/resources/lists/${record.id}`, { ...form, criteria })
        toast('List updated.', 'good')
      } else {
        const created = await post<{ id?: string; record?: { id: string } }>('/api/resources/lists', { ...form, criteria })
        const newListId = created?.id ?? created?.record?.id
        if (form.type === 'static' && newListId && staticSelectedIds.length > 0) {
          await post(`/api/lists/${newListId}/members`, { contact_ids: staticSelectedIds })
        }
        toast('List created successfully.', 'good')
      }
      setStaticSelectedIds([])
      await refreshMeta()
      onSaved()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save list.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      <div className="flex h-full w-full max-w-[580px] flex-col bg-surface shadow-2xl border-l border-line animate-in slide-in-from-right duration-200">
        {/* Drawer Header - Matching Screenshot 2 */}
        <div className="flex items-start justify-between border-b border-line p-5">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent-soft text-accent">
              <Layers size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[17px] font-bold text-ink">New List</h2>
                <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase">
                  DRAFT
                </span>
              </div>
              <p className="text-[12px] text-muted mt-0.5">
                Segment contacts dynamically or curate fixed lists for targeted marketing.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-ink transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Body Form */}
        <div className="flex-1 overflow-y-auto gx-scroll p-5 space-y-5">
          {/* List Name */}
          <div>
            <label className="block text-[12.5px] font-semibold text-ink mb-1.5">
              Name <span className="text-danger">*</span>
            </label>
            <input
              className="gx-input text-[13px]"
              placeholder="e.g. GoFox Enterprise Prospects"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <p className="text-[11px] text-muted mt-1">
              Give your segment a recognizable, descriptive title for campaigns.
            </p>
          </div>

          {/* List Type - 2 Side-by-side Selectable Cards */}
          <div>
            <label className="block text-[12.5px] font-semibold text-ink mb-1.5">
              List type
            </label>
            <div className="grid grid-cols-2 gap-3">
              {/* Static List Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setForm({ ...form, type: 'static' })}
                className={cx(
                  'cursor-pointer rounded-xl border p-3.5 transition flex items-start gap-2.5',
                  form.type === 'static'
                    ? 'border-accent bg-accent-soft/50 shadow-xs'
                    : 'border-line bg-surface hover:border-line-strong'
                )}
              >
                <div className={cx(
                  'size-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0',
                  form.type === 'static' ? 'border-accent' : 'border-line-strong'
                )}>
                  {form.type === 'static' ? <div className="size-2 rounded-full bg-accent" /> : null}
                </div>
                <div>
                  <div className="text-[13px] font-bold text-ink">Static List</div>
                  <div className="text-[11px] text-muted mt-0.5 leading-snug">
                    Manually add and manage contacts.
                  </div>
                </div>
              </div>

              {/* Smart List Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setForm({ ...form, type: 'dynamic' })}
                className={cx(
                  'cursor-pointer rounded-xl border p-3.5 transition flex items-start gap-2.5',
                  form.type === 'dynamic'
                    ? 'border-accent bg-accent-soft/50 shadow-xs ring-1 ring-accent/20'
                    : 'border-line bg-surface hover:border-line-strong'
                )}
              >
                <div className={cx(
                  'size-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0',
                  form.type === 'dynamic' ? 'border-accent' : 'border-line-strong'
                )}>
                  {form.type === 'dynamic' ? <div className="size-2 rounded-full bg-accent" /> : null}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-bold text-ink">Smart List</span>
                    <span className="rounded bg-accent-soft px-1 py-0.2 text-[9.5px] font-bold text-accent">
                      Auto
                    </span>
                  </div>
                  <div className="text-[11px] text-muted mt-0.5 leading-snug">
                    Contacts match your conditions automatically.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Category Dropdown + Add Category */}
          <div>
            <label className="block text-[12.5px] font-semibold text-ink mb-1.5">
              Category
            </label>
            <div className="flex items-center gap-2">
              <select
                className="gx-select flex-1 text-[13px]"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.length > 0 ? (
                  categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Registered">Registered</option>
                    <option value="General">General</option>
                    <option value="Enterprise">Enterprise</option>
                    <option value="Newsletter">Newsletter</option>
                  </>
                )}
              </select>
              <button
                type="button"
                onClick={() => setInlineCatOpen((v) => !v)}
                className="gx-btn text-[12px] whitespace-nowrap"
              >
                {inlineCatOpen ? 'Cancel' : '+ Add Category'}
              </button>
            </div>
            {inlineCatOpen && (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-surface-2/40 p-2.5">
                <input
                  type="text"
                  value={inlineCatName}
                  onChange={(e) => setInlineCatName(e.target.value)}
                  placeholder="New category name…"
                  className="gx-input flex-1 text-[12px]"
                />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={async () => {
                    const clean = inlineCatName.trim()
                    if (!clean) {
                      toast('Enter a category name.', 'bad')
                      return
                    }
                    try {
                      const res = await post<{ categories: Array<{ id: string; name: string }> }>('/api/list-categories', { name: clean })
                      setCategories(res.categories ?? [])
                      setForm({ ...form, category: clean })
                      setInlineCatName('')
                      setInlineCatOpen(false)
                      toast(`Category "${clean}" created.`, 'good')
                    } catch (err: any) {
                      toast(err?.message ?? 'Could not create category.', 'bad')
                    }
                  }}
                >
                  Save
                </Button>
              </div>
            )}

            {/* Selected category pill box */}
            {form.category ? (
              <div className="mt-2.5 flex items-center justify-between rounded-lg border border-line bg-surface-2/40 px-3 py-2 text-[12.5px]">
                <span className="text-ink font-medium">{form.category}</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, category: '' })}
                  className="text-muted hover:text-danger p-0.5"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ) : null}
          </div>

          {/* Static Contact Picker (when creating a Static List) */}
          {form.type === 'static' && !record?.id ? (
            <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-ink">Select Contacts ({staticSelectedIds.length} selected)</span>
                {staticSelectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStaticSelectedIds([])}
                    className="text-[11.5px] font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                type="text"
                value={staticContactSearch}
                onChange={(e) => setStaticContactSearch(e.target.value)}
                placeholder="Search contacts by name or email…"
                className="gx-input w-full text-[12px]"
              />
              <div className="max-h-52 overflow-y-auto gx-scroll divide-y divide-line rounded-xl border border-line">
                {(staticContactsRes?.data ?? [])
                  .filter((c) => {
                    const q = staticContactSearch.trim().toLowerCase()
                    if (!q) return true
                    return (
                      String(c.first_name ?? '').toLowerCase().includes(q) ||
                      String(c.last_name ?? '').toLowerCase().includes(q) ||
                      String(c.email ?? '').toLowerCase().includes(q)
                    )
                  })
                  .map((c) => {
                    const cid = String(c.id)
                    const checked = staticSelectedIds.includes(cid)
                    return (
                      <label key={cid} className="flex items-center gap-2.5 px-3 py-2 text-[12px] cursor-pointer hover:bg-surface-2/40">
                        <BrandCheckbox
                          checked={checked}
                          onChange={() =>
                            setStaticSelectedIds((prev) => (checked ? prev.filter((x) => x !== cid) : [...prev, cid]))
                          }
                          ariaLabel={`Select ${c.first_name ?? ''} ${c.last_name ?? ''}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-ink truncate">
                            {c.first_name} {c.last_name}
                          </div>
                          <div className="text-[11px] text-muted truncate">{c.email}</div>
                        </div>
                      </label>
                    )
                  })}
              </div>
            </div>
          ) : null}

          {/* Smart Condition Builder (Active when Smart List is selected) */}
          {form.type === 'dynamic' ? (
            <div className="rounded-xl border border-line bg-surface p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-semibold text-ink">
                    Match {matchType === 'ALL' ? 'all' : 'any'} condition groups
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    className="gx-select text-[11.5px] py-1 px-2 w-auto"
                    value={matchType}
                    onChange={(e) => setMatchType(e.target.value as 'ALL' | 'ANY')}
                  >
                    <option value="ALL">ALL Groups (AND)</option>
                    <option value="ANY">ANY Group (OR)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setGroups([{ id: 'g1', matchType: 'ALL', conditions: [{ id: String(Date.now()), field: 'status', operator: 'is', value: '' }] }])
                      setPreviewResult(null)
                    }}
                    className="text-[11px] font-medium text-muted hover:text-ink"
                  >
                    Clear all
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {groups.map((group, gi) => (
                  <div key={group.id} className="rounded-lg border border-line bg-surface-2/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-muted uppercase tracking-wider">Group {gi + 1}</span>
                      <div className="flex items-center gap-2">
                        <select
                          className="gx-select text-[11px] py-0.5 px-2 w-auto"
                          value={group.matchType}
                          onChange={(e) =>
                            setGroups(groups.map((g) => (g.id === group.id ? { ...g, matchType: e.target.value as 'ALL' | 'ANY' } : g)))
                          }
                        >
                          <option value="ALL">Match ALL (AND)</option>
                          <option value="ANY">Match ANY (OR)</option>
                        </select>
                        {groups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setGroups(groups.filter((g) => g.id !== group.id))}
                            className="text-muted hover:text-danger"
                            title="Remove group"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {group.conditions.map((cond) => {
                      const fieldDef = SMART_FIELDS.find((f) => f.key === cond.field) ?? SMART_FIELDS[0]
                      const ops = OPERATORS_BY_KIND[fieldDef.kind]
                      const isUnary = cond.operator === 'is_empty' || cond.operator === 'is_not_empty'
                      const isBetween = cond.operator === 'between'
                      return (
                        <div key={cond.id} className="grid grid-cols-1 sm:grid-cols-[135px_130px_1fr_28px] gap-2 items-center">
                          <select
                            className="gx-select text-[12px] h-8"
                            value={cond.field}
                            onChange={(e) => {
                              const nextField = e.target.value
                              const nextKind = (SMART_FIELDS.find((f) => f.key === nextField) ?? SMART_FIELDS[0]).kind
                              const validOps = OPERATORS_BY_KIND[nextKind]
                              const nextOp = validOps.some((o) => o.key === cond.operator) ? cond.operator : validOps[0].key
                              setGroups(
                                groups.map((g) =>
                                  g.id === group.id
                                    ? { ...g, conditions: g.conditions.map((c) => (c.id === cond.id ? { ...c, field: nextField, operator: nextOp } : c)) }
                                    : g,
                                ),
                              )
                            }}
                          >
                            {SMART_FIELDS.map((f) => (
                              <option key={f.key} value={f.key}>{f.label}</option>
                            ))}
                          </select>

                          <select
                            className="gx-select text-[12px] h-8"
                            value={cond.operator}
                            onChange={(e) => {
                              const op = e.target.value
                              setGroups(
                                groups.map((g) =>
                                  g.id === group.id
                                    ? { ...g, conditions: g.conditions.map((c) => (c.id === cond.id ? { ...c, operator: op } : c)) }
                                    : g,
                                ),
                              )
                            }}
                          >
                            {ops.map((o) => (
                              <option key={o.key} value={o.key}>{o.label}</option>
                            ))}
                          </select>

                          {!isUnary ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type={fieldDef.kind === 'date' ? 'date' : fieldDef.kind === 'number' ? 'number' : 'text'}
                                className="gx-input text-[12px] h-8 flex-1"
                                placeholder={cond.operator === 'in' || cond.operator === 'not_in' ? 'val1, val2' : 'Enter value'}
                                value={cond.value}
                                onChange={(e) => {
                                  const val = e.target.value
                                  setGroups(
                                    groups.map((g) =>
                                      g.id === group.id
                                        ? { ...g, conditions: g.conditions.map((c) => (c.id === cond.id ? { ...c, value: val } : c)) }
                                        : g,
                                    ),
                                  )
                                }}
                              />
                              {isBetween && (
                                <input
                                  type={fieldDef.kind === 'date' ? 'date' : 'number'}
                                  className="gx-input text-[12px] h-8 flex-1"
                                  placeholder="To"
                                  value={cond.valueTo ?? ''}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    setGroups(
                                      groups.map((g) =>
                                        g.id === group.id
                                          ? { ...g, conditions: g.conditions.map((c) => (c.id === cond.id ? { ...c, valueTo: val } : c)) }
                                          : g,
                                      ),
                                    )
                                  }}
                                />
                              )}
                            </div>
                          ) : (
                            <div className="text-[11px] text-faint italic px-2">No value needed</div>
                          )}

                          <button
                            type="button"
                            disabled={group.conditions.length === 1}
                            onClick={() =>
                              setGroups(
                                groups.map((g) =>
                                  g.id === group.id ? { ...g, conditions: g.conditions.filter((c) => c.id !== cond.id) } : g,
                                ),
                              )
                            }
                            className="size-7 rounded-lg text-muted hover:bg-surface-2 hover:text-danger flex items-center justify-center disabled:opacity-30"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        setGroups(
                          groups.map((g) =>
                            g.id === group.id
                              ? { ...g, conditions: [...g.conditions, { id: String(Date.now()), field: 'email', operator: 'contains', value: '' }] }
                              : g,
                          ),
                        )
                      }
                      className="text-[11.5px] font-semibold text-accent hover:underline"
                    >
                      + Add condition
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[12px]">
                <button
                  type="button"
                  onClick={() =>
                    setGroups([
                      ...groups,
                      { id: `g_${Date.now()}`, matchType: 'ALL', conditions: [{ id: String(Date.now()), field: 'country', operator: 'is', value: '' }] },
                    ])
                  }
                  className="font-semibold text-accent hover:underline"
                >
                  + Add condition group
                </button>
                <Button size="sm" onClick={() => void runLivePreview()} loading={previewBusy}>
                  Live Preview
                </Button>
              </div>

              {previewResult && (
                <div className="rounded-lg border border-line bg-surface-2 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-ink">Matching Contacts</span>
                    <Badge tone="accent">{previewResult.total} matched</Badge>
                  </div>
                  {previewResult.data.length === 0 ? (
                    <p className="text-[11.5px] text-muted">No contacts currently match these conditions.</p>
                  ) : (
                    <div className="space-y-1 max-h-36 overflow-y-auto gx-scroll">
                      {previewResult.data.map((m) => (
                        <div key={String(m.id)} className="flex items-center justify-between text-[11.5px] text-ink">
                          <span className="truncate">{`${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || String(m.email)}</span>
                          <span className="text-faint truncate ml-2">{String(m.email ?? '')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Drawer Footer - Cancel & Create List */}
        <div className="flex items-center justify-end gap-2.5 border-t border-line bg-surface p-4">
          <Button size="sm" onClick={onClose}>
            Cancel
          </Button>
          <button
            onClick={() => void save()}
            disabled={busy}
            className="gx-btn gx-btn-primary gx-btn-sm rounded-lg px-5 font-semibold text-white shadow-sm"
          >
            {record ? 'Save Changes' : 'Create List →'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Backward compatibility alias for modal callers
export const CreateListModal = CreateListDrawer

export function ListDetailPage({ id }: { id: string }) {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [addOpen, setAddOpen] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [contactSearch, setContactSearch] = useState('')

  const list = useFetch<{ record: Row }>(`/api/resources/lists/${id}`)
  const members = useFetch<{ data: Row[]; total: number }>(`/api/lists/${id}/members`)
  const contacts = useFetch<{ data: Row[] }>('/api/resources/contacts?limit=250&sort=first_name&dir=asc')

  if (list.loading || members.loading) return <Spinner label="Loading audience list…" />
  if (list.error || !list.data) return <div className="p-5 text-sm text-danger">List not found.</div>
  const record = list.data.record
  const isSmart = record.type === 'dynamic' || record.type === 'smart'

  const add = async () => {
    setBusy(true)
    try {
      await post(`/api/lists/${id}/members`, { contact_ids: selected })
      toast(`${selected.length} contact(s) added to list.`, 'good')
      setSelected([])
      setAddOpen(false)
      members.reload()
    } catch (error: any) {
      toast(error?.message ?? 'Could not add contacts.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (membershipId: string) => {
    try {
      await del(`/api/lists/${id}/members/${membershipId}`)
      toast('Contact removed from list.', 'good')
      members.reload()
    } catch {
      toast('Could not remove the contact.', 'bad')
    }
  }

  const memberRows = (members.data?.data ?? []).filter((m) => {
    if (!search.trim()) return true
    const term = search.toLowerCase()
    return (
      String(m.first_name ?? '').toLowerCase().includes(term) ||
      String(m.last_name ?? '').toLowerCase().includes(term) ||
      String(m.email ?? '').toLowerCase().includes(term)
    )
  })

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line bg-surface px-5 py-3.5">
        <Link to="/lists" className="text-[11.5px] text-muted hover:text-ink flex items-center gap-1">
          <ArrowLeft size={12} /> Lists
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[17px] font-bold text-ink">{record.name}</h1>
              <Badge>{isSmart ? 'Smart' : 'Static'}</Badge>
            </div>
            <p className="text-[12.5px] text-muted mt-0.5">
              {record.category} · {members.data?.total ?? 0} audience members
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <a
              href={`/api/lists/${id}/export`}
              className="gx-btn gx-btn-sm inline-flex items-center gap-1.5"
            >
              <Download size={13} /> Export CSV
            </a>
            {!isSmart ? (
              <Button
                size="sm"
                onClick={() => {
                  setAddOpen(true)
                  setSelected([])
                }}
              >
                <Plus size={14} /> Add Contacts
              </Button>
            ) : null}
            <Button size="sm" variant="primary" onClick={() => navigate('/marketing/campaigns/new')}>
              Use in Campaign
            </Button>
          </div>
        </div>
        {record.description ? <p className="mt-1 text-[12px] text-muted">{record.description}</p> : null}
      </div>

      {/* Member Filter Bar */}
      <div className="border-b border-line bg-surface-2/40 px-5 py-2">
        <input
          type="text"
          placeholder="Filter contacts in this list…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="gx-input w-full sm:w-64 text-[12px]"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto gx-scroll">
        {memberRows.length === 0 ? (
          <EmptyState
            icon={<User size={18} />}
            title={search ? 'No matching contacts' : 'This list is empty'}
            description={isSmart ? 'No contacts currently match this Smart List’s saved conditions.' : 'Add contacts from your workspace to build this marketing audience segment.'}
            action={!isSmart ? (
              <Button size="sm" variant="primary" onClick={() => setAddOpen(true)}>
                Add Contacts
              </Button>
            ) : undefined}
          />
        ) : (
          <table className="gx-table">
            <thead>
              <tr>
                <th>Contact Name</th>
                <th>Email</th>
                <th>Consent Status</th>
                <th>Account Status</th>
                <th className="w-16" />
              </tr>
            </thead>
            <tbody>
              {memberRows.map((member) => (
                <tr key={member.id}>
                  <td className="font-medium">
                    <Link to={`/contacts/${member.id}`} className="hover:text-accent font-semibold">
                      {member.first_name} {member.last_name}
                    </Link>
                  </td>
                  <td>{member.email}</td>
                  <td>
                    {Number(member.email_opt_out) === 1 ? (
                      <Badge tone="danger">Opted Out</Badge>
                    ) : (
                      <Badge tone="good">Subscribed</Badge>
                    )}
                  </td>
                  <td>
                    <StatusBadge value={member.status} />
                  </td>
                  <td>
                    {!isSmart ? (
                      <button
                        className="text-[11.5px] text-danger hover:underline cursor-pointer"
                        onClick={() => void remove(member.membership_id)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!isSmart ? <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add contacts to list"
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={() => void add()} loading={busy} disabled={!selected.length}>
              Add {selected.length ? `(${selected.length})` : ''}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {/* Search box matching Screenshot 6 */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-muted pointer-events-none" />
            <input
              className="gx-input pl-9 text-[12.5px] w-full"
              placeholder="Search contacts..."
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
            />
          </div>

          {/* Availability and Select All Header */}
          {(() => {
            const memberIds = new Set((members.data?.data ?? []).map((m) => m.id))
            const available = (contacts.data?.data ?? []).filter((c) => {
              if (memberIds.has(c.id)) return false
              if (!contactSearch.trim()) return true
              const term = contactSearch.toLowerCase()
              return (
                String(c.first_name ?? '').toLowerCase().includes(term) ||
                String(c.last_name ?? '').toLowerCase().includes(term) ||
                String(c.email ?? '').toLowerCase().includes(term)
              )
            })
            const allSelected = available.length > 0 && available.every((c) => selected.includes(c.id))

            return (
              <>
                <div className="flex items-center justify-between text-[12px] text-muted border-b border-line pb-2 px-1">
                  <span>{available.length} contacts available</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (allSelected) {
                        setSelected([])
                      } else {
                        setSelected(available.map((c) => c.id))
                      }
                    }}
                    className="text-accent hover:underline font-semibold text-[11.5px]"
                  >
                    {allSelected ? 'Deselect all' : 'Select all'}
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto gx-scroll space-y-1 divide-y divide-line/40">
                  {available.map((contact) => (
                    <label
                      key={contact.id}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 text-[12.5px] hover:bg-surface-2 cursor-pointer transition"
                    >
                      <input
                        type="checkbox"
                        className="size-3.5 accent-[var(--color-accent)] rounded"
                        checked={selected.includes(contact.id)}
                        onChange={(event) =>
                          setSelected((current) =>
                            event.target.checked ? [...current, contact.id] : current.filter((v) => v !== contact.id)
                          )
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">
                          {contact.first_name} {contact.last_name}
                        </span>
                        <span className="block truncate text-[11px] text-muted">{contact.email}</span>
                      </span>
                    </label>
                  ))}
                  {available.length === 0 ? (
                    <div className="py-8 text-center text-[12px] text-muted">
                      No matching contacts available to add.
                    </div>
                  ) : null}
                </div>
              </>
            )
          })()}
        </div>
      </Modal> : null}
    </div>
  )
}

/* ==========================================================================
   LEGACY / HELPER EXPORTS (Maintained for Backward Compatibility)
   ========================================================================== */

export function LeadSourceCard({ source, count, converted }: { source: string; count: number; converted: number }) {
  return (
    <Card className="p-3">
      <div className="text-[11.5px] text-muted">{source}</div>
      <div className="text-[17px] font-semibold">{count}</div>
      <div className="text-[11px] text-muted">{converted} converted</div>
    </Card>
  )
}

