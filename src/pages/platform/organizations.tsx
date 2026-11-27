import { useState } from 'react'
import {
  Building2,
  Search,
  Filter,
  Eye,
  Edit,
  ShieldAlert,
  CheckCircle,
  XCircle,
  Download,
  UserPlus,
  Plus,
  X,
  CreditCard,
  Users,
  HardDrive,
  Calendar,
} from 'lucide-react'
import { get, post, patch, del, type Row } from '../../lib/api'
import { useFetch, useApp } from '../../lib/app-context'
import { useNavigate } from '../../lib/router'
import { Card, Button, Badge, Spinner, EmptyState, StatusBadge, Modal, FormRow, cx } from '../../components/ui'
import { formatDate } from '../../lib/format'

export function PlatformOrganizationsPage() {
  const navigate = useNavigate()
  const { toast } = useApp()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [selectedOrg, setSelectedOrg] = useState<Row | null>(null)
  const [actionModal, setActionModal] = useState<{ type: string; org: Row } | null>(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)

  const orgs = useFetch<{ organizations: Row[]; total: number; limit: number; offset: number }>(
    `/api/platform/organizations?search=${search}&status=${statusFilter}&plan=${planFilter}`
  )

  if (orgs.loading) return <Spinner label="Loading tenant organizations" />
  if (orgs.error || !orgs.data) {
    return (
      <EmptyState
        title="Unable to load organizations"
        description={orgs.error?.message}
        onRetry={orgs.reload}
      />
    )
  }

  const filteredOrgs = orgs.data.organizations || []

  const handleExportCSV = () => {
    if (!filteredOrgs.length) {
      toast('No organizations to export.', 'bad')
      return
    }
    const headers = ['ID', 'Name', 'Slug', 'Email', 'Status', 'Plan', 'Users', 'Created At']
    const rows = filteredOrgs.map((o) => [
      o.id,
      `"${o.name}"`,
      o.slug,
      o.email || '',
      o.status,
      o.plan_name || 'None',
      o.user_count || 0,
      o.created_at,
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `gofox-tenants-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast(`Exported ${filteredOrgs.length} organizations to CSV.`, 'good')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">Tenant Organizations</h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#64748B]">
              {orgs.data.total || filteredOrgs.length} Total
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Manage provisioned enterprise tenant workspaces, isolation, and access status
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button size="sm" variant="ghost" onClick={handleExportCSV} className="gap-1.5 border border-slate-200 bg-white">
            <Download size={14} />
            <span>Export CSV</span>
          </Button>
          <Button size="sm" variant="primary" onClick={() => setCreateModalOpen(true)} className="gap-1.5 bg-[#FF641E] hover:bg-[#E55515] text-white">
            <Plus size={14} />
            <span>Create Organization</span>
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-md flex-1 min-w-[200px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by organization name, email, or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
          >
            <option value="">All Plans</option>
            <option value="launch">Launch</option>
            <option value="core">Core</option>
            <option value="prime">Prime</option>
            <option value="elite">Elite</option>
          </select>
        </div>
      </Card>

      {/* Organizations Table */}
      <Card className="border border-slate-200/80 bg-white shadow-xs overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Organization</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Subscribed Plan</th>
                <th className="px-5 py-3.5">Users</th>
                <th className="px-5 py-3.5">Created Date</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrgs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No organizations match your search filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrgs.map((org: Row) => {
                  const isActive = org.status === 'active'
                  const isSuspended = org.status === 'suspended'
                  return (
                    <tr key={org.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 border border-orange-100 font-bold text-[#FF641E]">
                            <Building2 size={16} />
                          </div>
                          <div>
                            <div className="font-bold text-sm text-[#142B4A]">{org.name}</div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span>slug: <strong className="text-slate-600">{org.slug}</strong></span>
                              {org.email && <span>• {org.email}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize',
                            isActive && 'bg-emerald-50 text-emerald-700 border border-emerald-200',
                            isSuspended && 'bg-rose-50 text-rose-700 border border-rose-200',
                            !isActive && !isSuspended && 'bg-amber-50 text-amber-700 border border-amber-200'
                          )}
                        >
                          <span
                            className={cx(
                              'size-1.5 rounded-full',
                              isActive && 'bg-emerald-500',
                              isSuspended && 'bg-rose-500',
                              !isActive && !isSuspended && 'bg-amber-500'
                            )}
                          />
                          {org.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#142B4A]">
                          {org.plan_name || 'Launch'}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-700">
                        {org.user_count || 1}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {formatDate(org.created_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrg(org)}
                            className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#142B4A] hover:bg-slate-50 transition-colors"
                            title="View Tenant Details"
                          >
                            <Eye size={14} />
                          </button>
                          {isActive ? (
                            <button
                              type="button"
                              onClick={() => setActionModal({ type: 'suspend', org })}
                              className="flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                              title="Suspend Tenant"
                            >
                              <ShieldAlert size={14} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActionModal({ type: 'activate', org })}
                              className="flex size-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                              title="Activate Tenant"
                            >
                              <CheckCircle size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Organization Modal */}
      {createModalOpen && (
        <CreateOrgModal
          onClose={() => setCreateModalOpen(false)}
          onSuccess={() => {
            setCreateModalOpen(false)
            orgs.reload()
          }}
        />
      )}

      {/* Organization Detail Modal */}
      {selectedOrg && (
        <OrgDetailModal org={selectedOrg} onClose={() => setSelectedOrg(null)} />
      )}

      {/* Suspend / Activate Action Modal */}
      {actionModal && (
        <ActionModal
          type={actionModal.type}
          org={actionModal.org}
          onClose={() => setActionModal(null)}
          onComplete={() => {
            setActionModal(null)
            orgs.reload()
          }}
        />
      )}
    </div>
  )
}

function CreateOrgModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { toast } = useApp()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    plan_slug: 'core',
    currency: 'USD',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim()) {
      toast('Organization name and contact email are required.', 'bad')
      return
    }
    setLoading(true)
    try {
      await post('/api/platform/organizations', form)
      toast(`Organization "${form.name}" provisioned successfully.`, 'good')
      onSuccess()
    } catch (err: any) {
      toast(err?.message || 'Failed to create organization', 'bad')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={true} onClose={onClose} title="Create Tenant Organization" size="md">
      <form onSubmit={handleSubmit} className="space-y-4 p-1">
        <div>
          <label className="text-xs font-bold text-[#142B4A]">Organization Name *</label>
          <input
            type="text"
            required
            placeholder="e.g. Acme Global Logistics"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#142B4A]">Primary Administrator Email *</label>
          <input
            type="email"
            required
            placeholder="admin@acme.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-[#142B4A]">Subscription Plan Tier</label>
            <select
              value={form.plan_slug}
              onChange={(e) => setForm({ ...form, plan_slug: e.target.value })}
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
            >
              <option value="launch">Launch ($0/mo)</option>
              <option value="core">Core ($10.39/mo)</option>
              <option value="prime">Prime ($39.99/mo)</option>
              <option value="elite">Elite ($63.99/mo)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-[#142B4A]">Base Currency</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2 pt-3 border-t border-slate-100">
          <Button size="sm" variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            type="submit"
            disabled={loading}
            className="bg-[#FF641E] hover:bg-[#E55515] text-white"
          >
            {loading ? 'Provisioning...' : 'Provision Organization'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function OrgDetailModal({ org, onClose }: { org: Row; onClose: () => void }) {
  const detail = useFetch<{ org: Row; users: Row[]; invoices: Row[]; usage: Row[] }>(
    `/api/platform/organizations/${org.id}`
  )

  return (
    <Modal open={true} onClose={onClose} title={org.name} size="lg">
      {detail.loading ? (
        <div className="p-8 flex justify-center"><Spinner label="Loading tenant details" /></div>
      ) : detail.error ? (
        <div className="p-8 text-center text-rose-600">Failed to load organization details</div>
      ) : detail.data ? (
        <div className="space-y-5 p-1">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Status</div>
              <div className="mt-1 font-bold capitalize text-emerald-600">{detail.data.org.status}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Tier</div>
              <div className="mt-1 font-bold text-[#142B4A]">{detail.data.org.plan_name || 'Launch'}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Seats</div>
              <div className="mt-1 font-bold text-[#142B4A]">{detail.data.users.length} Users</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Storage</div>
              <div className="mt-1 font-bold text-[#142B4A]">{detail.data.org.storage_used_mb || 10} MB</div>
            </div>
          </div>

          {/* Users in Tenant */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#142B4A] mb-2 flex items-center justify-between">
              <span>Active Tenant Users</span>
              <span className="text-slate-400">{detail.data.users.length} enrolled</span>
            </h3>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {detail.data.users.map((user: Row) => (
                <div key={user.id} className="flex items-center justify-between p-2.5 text-xs">
                  <div>
                    <span className="font-bold text-[#142B4A]">{user.name}</span>
                    <span className="text-slate-400 ml-2">{user.email}</span>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 capitalize">
                    {user.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Invoices */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#142B4A] mb-2 flex items-center justify-between">
              <span>Billing History</span>
              <span className="text-slate-400">{detail.data.invoices.length} invoices</span>
            </h3>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {detail.data.invoices.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">No invoices recorded yet.</div>
              ) : (
                detail.data.invoices.map((inv: Row) => (
                  <div key={inv.id} className="flex items-center justify-between p-2.5 text-xs">
                    <div>
                      <span className="font-bold text-[#142B4A]">{inv.number || inv.invoice_number}</span>
                      <span className="text-slate-400 ml-2">{formatDate(inv.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#142B4A]">${inv.total}</span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 capitalize">
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

function ActionModal({
  type,
  org,
  onClose,
  onComplete,
}: {
  type: string
  org: Row
  onClose: () => void
  onComplete: () => void
}) {
  const { toast } = useApp()
  const [loading, setLoading] = useState(false)

  const handleAction = async () => {
    setLoading(true)
    try {
      if (type === 'suspend') {
        await patch(`/api/platform/organizations/${org.id}`, { status: 'suspended' })
        toast(`Organization "${org.name}" has been suspended.`, 'good')
      } else if (type === 'activate') {
        await patch(`/api/platform/organizations/${org.id}`, { status: 'active' })
        toast(`Organization "${org.name}" has been activated.`, 'good')
      }
      onComplete()
    } catch (error: any) {
      toast(error?.message || 'Action failed', 'bad')
    } finally {
      setLoading(false)
    }
  }

  const isSuspend = type === 'suspend'

  return (
    <Modal open={true} onClose={onClose} title={`${isSuspend ? 'Suspend' : 'Activate'} Organization`}>
      <div className="space-y-4 p-1">
        <p className="text-xs text-slate-600 leading-relaxed">
          Are you sure you want to {isSuspend ? 'suspend' : 'activate'}{' '}
          <strong className="text-[#142B4A]">{org.name}</strong>?
          {isSuspend && ' All tenant users will immediately lose access until reactivated.'}
        </p>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button size="sm" variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant={isSuspend ? 'danger' : 'primary'}
            onClick={handleAction}
            disabled={loading}
          >
            {loading ? 'Processing...' : isSuspend ? 'Suspend Organization' : 'Activate Organization'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
