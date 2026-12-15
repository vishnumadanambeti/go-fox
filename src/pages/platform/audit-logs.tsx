import { useState } from 'react'
import {
  FileText,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Shield,
  Activity,
  User,
  Building2,
  Calendar,
} from 'lucide-react'
import { useFetch } from '../../lib/app-context'
import { Card, Button, Spinner, EmptyState, cx } from '../../components/ui'
import { formatDate } from '../../lib/format'

export function PlatformAuditLogsPage() {
  const [actionFilter, setActionFilter] = useState('')
  const [search, setSearch] = useState('')

  const auditData = useFetch<{ logs: any[]; total: number }>(
    `/api/platform/audit-logs?action=${actionFilter}`
  )

  if (auditData.loading) return <Spinner label="Querying immutable platform audit trail" />
  if (auditData.error || !auditData.data) {
    return (
      <EmptyState
        title="Unable to load audit trail"
        description={auditData.error?.message}
        onRetry={auditData.reload}
      />
    )
  }

  const { logs = [], total = 0 } = auditData.data

  const filteredLogs = logs.filter((log) => {
    if (!search) return true
    const term = search.toLowerCase()
    return (
      String(log.action || '').toLowerCase().includes(term) ||
      String(log.actor_email || '').toLowerCase().includes(term) ||
      String(log.org_name || log.org_id || '').toLowerCase().includes(term) ||
      String(log.details || '').toLowerCase().includes(term)
    )
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">Platform Audit Trail</h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#64748B]">
              {total} Events Recorded
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Tamper-evident cross-tenant activity logs, security mutations, and administrative overrides
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => auditData.reload()}>
          <RefreshCw size={14} /> Refresh Logs
        </Button>
      </div>

      {/* Filters Card */}
      <Card className="border-[#E5EAF1] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-sm flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search by actor, action, tenant, or details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5EAF1] bg-white pl-9 pr-3 text-xs font-medium text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-9 rounded-xl border border-[#E5EAF1] bg-white px-3 text-xs font-semibold text-[#142B4A] focus:outline-none"
          >
            <option value="">All Platform Actions</option>
            <option value="org.provisioned">Tenant Provisioned</option>
            <option value="org.status_updated">Status / Suspension Updated</option>
            <option value="plan.updated">Plan Mutated</option>
            <option value="invoice.marked_paid">Invoice Marked Paid</option>
            <option value="subscription.cancelled">Subscription Cancelled</option>
            <option value="auth.login">Admin Sign-in</option>
          </select>
        </div>
      </Card>

      {/* Logs Table */}
      <Card className="border-[#E5EAF1] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF1] bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5">Actor</th>
                <th className="px-5 py-3.5">Action</th>
                <th className="px-5 py-3.5">Tenant Target</th>
                <th className="px-5 py-3.5">Audit Payload / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF1]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#64748B]">
                    No audit records matching filter criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4 font-mono text-[#64748B] whitespace-nowrap">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#142B4A] whitespace-nowrap">
                      {log.actor_email || log.actor_id || 'System'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#142B4A] whitespace-nowrap">
                      {log.org_name || log.org_id || 'Platform Global'}
                    </td>
                    <td className="px-5 py-4 text-[#64748B] font-mono text-[11.5px] max-w-md truncate">
                      {log.details || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
