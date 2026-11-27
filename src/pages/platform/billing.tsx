import { useState } from 'react'
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Calendar,
  Building2,
  FileText,
  Search,
  Filter,
  RefreshCw,
  Ban,
  Check,
} from 'lucide-react'
import { get, post, type Row } from '../../lib/api'
import { useFetch, useApp } from '../../lib/app-context'
import { money, formatDate } from '../../lib/format'
import { Card, Button, Badge, Spinner, EmptyState, Modal, cx } from '../../components/ui'

export function PlatformBillingPage() {
  const { toast } = useApp()
  const [tab, setTab] = useState<'invoices' | 'subscriptions'>('invoices')
  const [search, setSearch] = useState('')
  const [processingId, setProcessingId] = useState<string | null>(null)

  const billingData = useFetch<{ invoices: Row[]; subscriptions: Row[] }>('/api/platform/billing')

  if (billingData.loading) return <Spinner label="Loading billing & invoices ledger" />
  if (billingData.error || !billingData.data) {
    return (
      <EmptyState
        title="Unable to load billing data"
        description={billingData.error?.message}
        onRetry={billingData.reload}
      />
    )
  }

  const { invoices = [], subscriptions = [] } = billingData.data

  // Calculate metrics
  const totalBilled = invoices.reduce((acc, inv) => acc + (Number(inv.total) || 0), 0)
  const totalCollected = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((acc, inv) => acc + (Number(inv.amount_paid) || Number(inv.total) || 0), 0)
  const pendingAmount = invoices
    .filter((inv) => inv.status === 'open' || inv.status === 'pending')
    .reduce((acc, inv) => acc + (Number(inv.total) || 0), 0)
  const activeSubs = subscriptions.filter((sub) => sub.status === 'active').length

  const handleMarkPaid = async (invoiceId: string) => {
    setProcessingId(invoiceId)
    try {
      await post(`/api/platform/billing/invoices/${invoiceId}/pay`, {})
      toast('Invoice marked as paid and payment recorded.', 'good')
      billingData.reload()
    } catch (err: any) {
      toast(err?.message || 'Failed to update invoice payment', 'bad')
    } finally {
      setProcessingId(null)
    }
  }

  const handleCancelSub = async (subId: string) => {
    if (!window.confirm('Are you sure you want to cancel this tenant subscription?')) return
    setProcessingId(subId)
    try {
      await post(`/api/platform/subscriptions/${subId}/cancel`, {})
      toast('Subscription cancelled.', 'good')
      billingData.reload()
    } catch (err: any) {
      toast(err?.message || 'Failed to cancel subscription', 'bad')
    } finally {
      setProcessingId(null)
    }
  }

  const filteredInvoices = invoices.filter((inv) => {
    if (!search) return true
    const term = search.toLowerCase()
    return (
      String(inv.invoice_number || '').toLowerCase().includes(term) ||
      String(inv.org_name || '').toLowerCase().includes(term) ||
      String(inv.status || '').toLowerCase().includes(term)
    )
  })

  const filteredSubs = subscriptions.filter((sub) => {
    if (!search) return true
    const term = search.toLowerCase()
    return (
      String(sub.org_name || '').toLowerCase().includes(term) ||
      String(sub.plan_name || '').toLowerCase().includes(term) ||
      String(sub.status || '').toLowerCase().includes(term)
    )
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">Billing & Revenue Ledger</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Tenant subscriptions, recurring invoices, and payment lifecycle
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => billingData.reload()}>
            <RefreshCw size={14} /> Refresh Ledger
          </Button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Total Invoiced</span>
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <DollarSign size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#142B4A]">{money(totalBilled, 'USD', true)}</div>
          <p className="mt-1 text-xs text-[#64748B]">{invoices.length} invoices generated</p>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Total Collected</span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{money(totalCollected, 'USD', true)}</div>
          <p className="mt-1 text-xs text-[#64748B]">
            {totalBilled > 0 ? `${Math.round((totalCollected / totalBilled) * 100)}% recovery rate` : 'Settled'}
          </p>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Outstanding / Open</span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{money(pendingAmount, 'USD', true)}</div>
          <p className="mt-1 text-xs text-[#64748B]">Awaiting payment settlement</p>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Active Subscriptions</span>
            <span className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <CreditCard size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-600">{activeSubs}</div>
          <p className="mt-1 text-xs text-[#64748B]">{subscriptions.length} total customer accounts</p>
        </Card>
      </div>

      {/* Main Table Container */}
      <Card className="border-[#E5EAF1] bg-white shadow-xs overflow-hidden">
        {/* Tab Header & Search */}
        <div className="flex flex-col gap-3 border-b border-[#E5EAF1] p-4 sm:flex-row sm:items-center sm:justify-between bg-slate-50/60">
          <div className="flex items-center gap-1 rounded-xl bg-slate-200/60 p-1">
            <button
              type="button"
              onClick={() => setTab('invoices')}
              className={cx(
                'rounded-lg px-4 py-1.5 text-xs font-bold transition-all',
                tab === 'invoices' ? 'bg-white text-[#142B4A] shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
              )}
            >
              Invoices ({invoices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('subscriptions')}
              className={cx(
                'rounded-lg px-4 py-1.5 text-xs font-bold transition-all',
                tab === 'subscriptions' ? 'bg-white text-[#142B4A] shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
              )}
            >
              Subscriptions ({subscriptions.length})
            </button>
          </div>

          <div className="relative max-w-xs w-full">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#E5EAF1] bg-white pl-9 pr-3 text-xs font-medium text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
            />
          </div>
        </div>

        {/* Content Table */}
        {tab === 'invoices' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5EAF1] bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Issue Date</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF1]">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#64748B]">
                      No invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 font-mono font-bold text-[#142B4A]">
                        {inv.invoice_number || inv.id}
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#142B4A]">
                        {inv.org_name || inv.org_id}
                      </td>
                      <td className="px-5 py-4 font-bold text-[#142B4A]">
                        {money(Number(inv.total) || 0, String(inv.currency || 'USD'))}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cx(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold capitalize',
                            inv.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : inv.status === 'open'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                          )}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[#64748B]">{formatDate(inv.issue_date || inv.created_at)}</td>
                      <td className="px-5 py-4 text-[#64748B]">{formatDate(inv.due_date || inv.issue_date)}</td>
                      <td className="px-5 py-4 text-right">
                        {inv.status !== 'paid' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={processingId === inv.id}
                            onClick={() => handleMarkPaid(inv.id)}
                            className="gap-1 rounded-lg text-xs"
                          >
                            <Check size={12} />
                            <span>Mark Paid</span>
                          </Button>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-600">✓ Settled</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5EAF1] bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Plan</th>
                  <th className="px-5 py-3.5">Billing Interval</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Current Period</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF1]">
                {filteredSubs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#64748B]">
                      No active subscriptions found.
                    </td>
                  </tr>
                ) : (
                  filteredSubs.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#142B4A]">
                        {sub.org_name || sub.org_id}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-md bg-orange-50 border border-orange-200 px-2 py-0.5 text-[11px] font-bold text-orange-600 uppercase">
                          {sub.plan_name || sub.plan_id}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[#64748B] capitalize">{sub.billing_interval || 'monthly'}</td>
                      <td className="px-5 py-4 font-bold text-[#142B4A]">
                        ${sub.unit_amount || sub.monthly_price || 0}/mo
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cx(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold capitalize',
                            sub.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          )}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[#64748B]">
                        {formatDate(sub.current_period_start)} – {formatDate(sub.current_period_end)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {sub.status === 'active' ? (
                          <button
                            type="button"
                            disabled={processingId === sub.id}
                            onClick={() => handleCancelSub(sub.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Ban size={12} />
                            <span>Cancel</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#64748B]">Cancelled</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
