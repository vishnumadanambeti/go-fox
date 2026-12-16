import { useEffect, useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Clock, Download, FileCheck2, FileCode, HardDrive, Lock, RefreshCw, Search, Server, Shield, ShieldCheck, Trash2, UserX } from 'lucide-react'
import { get, post, type Row } from '../lib/api'
import { useApp } from '../lib/app-context'
import { formatDateTime } from '../lib/format'
import { Badge, Button, Card, Modal, PageHeader, Spinner } from '../components/ui'

interface ComplianceControl {
  id: string
  name: string
  status: 'available' | 'measured' | 'review_required'
  value: string
  description: string
  category: 'security' | 'privacy' | 'operations'
}

interface ComplianceData {
  controls: ComplianceControl[]
  securityPosture: {
    atRestEncryption: string
    inTransitEncryption: string
    passwordHashing: string
    tenantIsolation: string
    csrfProtection: string
    securityHeaders: string
  }
  stats: {
    totalAuditLogs: number
    activeSessions: number
    softDeletedPendingPurge: number
    lastDsarExecution: string | null
    lastRetentionPurge: string | null
  }
}

export function CompliancePage() {
  const { notify } = useApp()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<ComplianceData | null>(null)
  const [auditLogs, setAuditLogs] = useState<Row[]>([])

  // Customer data export state
  const [dsarEmail, setDsarEmail] = useState('')
  const [dsarLoading, setDsarLoading] = useState(false)
  const [dsarResult, setDsarResult] = useState<Record<string, unknown> | null>(null)

  // Erasure state
  const [erasureEmail, setErasureEmail] = useState('')
  const [erasureReason, setErasureReason] = useState('Customer data erasure request')
  const [erasureModalOpen, setErasureModalOpen] = useState(false)
  const [erasureLoading, setErasureLoading] = useState(false)

  // Retention purge state
  const [retentionDays, setRetentionDays] = useState(90)
  const [purgeModalOpen, setPurgeModalOpen] = useState(false)
  const [purgeLoading, setPurgeLoading] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const [compRes, auditRes] = await Promise.all([
        get<ComplianceData | { data: ComplianceData }>('/api/compliance/status'),
        get<Row[] | { data: Row[] }>('/api/audit'),
      ])
      setData('data' in compRes ? compRes.data : compRes)
      setAuditLogs(Array.isArray(auditRes) ? auditRes : auditRes.data ?? [])
    } catch (e) {
      notify((e as Error).message || 'Failed to load compliance data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const handleExportDsar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dsarEmail.trim()) {
      notify('Please enter an email address for the DSAR export', 'error')
      return
    }
    setDsarLoading(true)
    try {
      const res = await post<Record<string, unknown>>('/api/compliance/dsar/export', { email: dsarEmail.trim() })
      const payload = ('data' in res && res.data && typeof res.data === 'object' ? res.data : res) as Record<string, unknown>
      setDsarResult(payload)
      notify('Customer data export prepared for review', 'success')
    } catch (e) {
      notify((e as Error).message || 'Failed to prepare the customer data export', 'error')
    } finally {
      setDsarLoading(false)
    }
  }

  const handleExecuteErasure = async () => {
    if (!erasureEmail.trim()) return
    setErasureLoading(true)
    try {
      const res = await post<{
        recordsAnonymized?: Record<string, number>
        recordsAffected?: number
        data?: { recordsAnonymized?: Record<string, number>; recordsAffected?: number }
      }>('/api/compliance/dsar/erase', {
        email: erasureEmail.trim(),
        reason: erasureReason,
      })
      const payload = res.data ?? res
      const count = payload.recordsAffected ?? Object.values(payload.recordsAnonymized ?? {}).reduce((a, b) => a + b, 0)
      notify(
        count > 0
          ? `Anonymized ${count} supported profile record(s). Related records outside this operation remain unchanged.`
          : 'No matching contact, lead, or live-chat profiles were found in this organization.',
        count > 0 ? 'success' : 'info',
      )
      setErasureModalOpen(false)
      setErasureEmail('')
      await loadData()
    } catch (e) {
      notify((e as Error).message || 'Failed to execute erasure', 'error')
    } finally {
      setErasureLoading(false)
    }
  }

  const handleExecutePurge = async () => {
    setPurgeLoading(true)
    try {
      const res = await post<{ recordsPurged?: number; data?: { recordsPurged: number } }>('/api/compliance/retention/purge', {
        days: retentionDays,
      })
      const purged = res.data?.recordsPurged ?? res.recordsPurged ?? 0
      notify(`Retention purge complete: ${purged} soft-deleted records removed`, 'success')
      setPurgeModalOpen(false)
      await loadData()
    } catch (e) {
      notify((e as Error).message || 'Failed to execute retention purge', 'error')
    } finally {
      setPurgeLoading(false)
    }
  }

  const downloadJson = (filename: string, content: unknown) => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[450px]">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <PageHeader
        title="Security Controls & Data Management"
        subtitle="Review organization-level audit and data-lifecycle tools. This workspace view is not a certification, external control assessment, or legal determination."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
              onClick={loadData}
            >
              Refresh Audit
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Download size={14} />}
              onClick={() => downloadJson(`gofox-status-${new Date().toISOString().slice(0, 10)}.json`, data)}
            >
              Export Status Data
            </Button>
          </div>
        }
      />

      {/* Top Level KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              External Assessment
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full dark:bg-amber-950 dark:text-amber-300">
              <Shield size={12} /> Not assessed
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold text-neutral-900 dark:text-neutral-50">Review required</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500">No third-party attestation is represented here.</p>
        </Card>

        <Card className="p-4 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Audit Events
            </span>
            <span className="p-1 rounded-md bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <FileCheck2 size={14} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50">
              {data?.stats.totalAuditLogs.toLocaleString() ?? '0'}
            </span>
            <span className="text-xs text-neutral-500">Events Recorded</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500 flex items-center gap-1">
            <FileCheck2 size={12} className="text-blue-500" /> Counted for this organization
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Active Sessions
            </span>
            <span className="p-1 rounded-md bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Lock size={14} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50">
              {data?.stats.activeSessions.toLocaleString() ?? '0'}
            </span>
            <span className="text-xs text-neutral-500">Unexpired sessions</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500 flex items-center gap-1">
            <Clock size={12} className="text-indigo-500" /> Based on session expiry timestamps
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Soft-deleted Records
            </span>
            <span className="p-1 rounded-md bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <Clock size={14} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50">
              {data?.stats.softDeletedPendingPurge.toLocaleString() ?? '0'}
            </span>
            <span className="text-xs text-neutral-500">Eligible for review</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500 flex items-center gap-1">
            <HardDrive size={12} className="text-amber-500" /> Review retention before purging
          </p>
        </Card>
      </div>

      {/* Organization control evidence */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
              Operational Controls & Evidence
            </h2>
            <p className="text-xs text-neutral-500">
              Current counts and available tools for this organization. This does not determine conformity with a law or framework.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {data?.controls.map((control) => (
            <Card key={control.id} className="p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-50 flex items-center gap-1.5">
                    <Shield className="text-primary-600 dark:text-primary-400" size={15} />
                    {control.name}
                  </h3>
                  <Badge variant={control.status === 'review_required' ? 'warning' : 'info'}>
                    {control.status === 'measured' ? 'Measured' : control.status === 'available' ? 'Available' : 'Review required'}
                  </Badge>
                </div>
                <p className="mt-3 text-xl font-bold text-neutral-900 dark:text-neutral-50">{control.value}</p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2">{control.description}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Two-column customer data export and erasure tools */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Organization-scoped customer data export */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <FileCode size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                  Customer Data Export
                </h3>
                <p className="text-xs text-neutral-500">
                  Export matching contact, lead, ticket, and activity data from this organization for review.
                </p>
              </div>
            </div>

            <form onSubmit={handleExportDsar} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Customer / Data Subject Email
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={dsarEmail}
                    onChange={(e) => setDsarEmail(e.target.value)}
                    placeholder="e.g. customer@example.com"
                    required
                    className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-neutral-500">
                  Creates reviewable JSON data; confirm scope before sharing it.
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={dsarLoading}
                  icon={<Search size={14} />}
                >
                  Prepare Data Export
                </Button>
              </div>
            </form>

            {dsarResult && (
              <div className="mt-4 p-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" /> Export Prepared
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={<Download size={12} />}
                    onClick={() => downloadJson(`customer-data-export-${Date.now()}.json`, dsarResult)}
                  >
                    Download JSON
                  </Button>
                </div>
                <pre className="text-[11px] font-mono text-neutral-700 dark:text-neutral-300 max-h-40 overflow-auto p-2 bg-white dark:bg-neutral-900 rounded border border-neutral-200 dark:border-neutral-800">
                  {JSON.stringify(dsarResult, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </Card>

        {/* Data erasure & retention */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300">
                <UserX size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                  Customer Data Erasure
                </h3>
                <p className="text-xs text-neutral-500">
                  Anonymizes matching records in the supported organization tables. Review the request and affected data before continuing.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Target Customer Email for Erasure
                </label>
                <input
                  type="email"
                  value={erasureEmail}
                  onChange={(e) => setErasureEmail(e.target.value)}
                  placeholder="e.g. data-subject@client.com"
                  className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-neutral-500">Review the scope before running this action.</span>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={!erasureEmail.trim()}
                  icon={<Trash2 size={14} />}
                  onClick={() => setErasureModalOpen(true)}
                >
                  Initiate Erasure
                </Button>
              </div>
            </div>

            {/* Retention Purge Section */}
            <div className="mt-6 pt-5 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                    <HardDrive size={14} className="text-neutral-500" /> Soft-deleted Record Retention
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Hard-delete soft-deleted records older than retention threshold.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(Number(e.target.value))}
                    aria-label="Retention threshold"
                    className="text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-2 py-1"
                  >
                    <option value={30}>30 Days</option>
                    <option value={60}>60 Days</option>
                    <option value={90}>90 Days (Standard)</option>
                    <option value={180}>180 Days</option>
                    <option value={365}>365 Days</option>
                  </select>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => setPurgeModalOpen(true)}
                  >
                    Purge Now
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Security configuration notes */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 mb-1 flex items-center gap-2">
          <Server size={16} className="text-primary-600 dark:text-primary-400" />
          Security Configuration Notes
        </h3>
        <p className="text-xs text-neutral-500 mb-4">
          Implementation and deployment notes only. This page does not provide an independent security assessment.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Database Encryption
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.atRestEncryption}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <AlertTriangle size={12} /> Confirm provider and account configuration
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Transport Security
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.inTransitEncryption}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <AlertTriangle size={12} /> No external scan result is stored here
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Credential Security
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.passwordHashing}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <AlertTriangle size={12} /> Algorithm setting, not a security guarantee
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Organization Data Scoping
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.tenantIsolation}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <AlertTriangle size={12} /> This page does not assess every route
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Session Protection
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.csrfProtection}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <AlertTriangle size={12} /> No independent session assessment is recorded
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              HTTP Security Headers
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.securityHeaders}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <AlertTriangle size={12} /> No external scanner rating is stored here
            </p>
          </div>
        </div>
      </Card>

      {/* Organization audit log */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-600" />
              Organization Audit Log
            </h3>
            <p className="text-xs text-neutral-500">
              Recent activity events recorded for this organization. No tamper-resistance status is assessed here.
            </p>
          </div>
          <Badge variant="outline">{auditLogs.length} Events Logged</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-neutral-500 border-b border-neutral-200 dark:border-neutral-800 font-medium">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Entity ID</th>
                <th className="px-4 py-2.5">IP Address</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {auditLogs.slice(0, 15).map((log) => (
                <tr key={String(log.id)} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/30">
                  <td className="px-4 py-2 font-mono text-[11px] text-neutral-500 whitespace-nowrap">
                    {formatDateTime(String(log.created_at))}
                  </td>
                  <td className="px-4 py-2 font-medium text-neutral-800 dark:text-neutral-200">
                    {String(log.actor || log.actor_email || log.actor_id || 'System')}
                  </td>
                  <td className="px-4 py-2">
                    <span className="font-mono text-[11px] bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-700 dark:text-neutral-300">
                      {String(log.action)}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-neutral-600 dark:text-neutral-400 capitalize">
                    {String(log.entity_type)}
                  </td>
                  <td className="px-4 py-2 font-mono text-[11px] text-neutral-400">
                    {String(log.entity_id || '—').slice(0, 12)}
                  </td>
                  <td className="px-4 py-2 font-mono text-[11px] text-neutral-500">
                    {String(log.ip || '—')}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded dark:bg-emerald-950 dark:text-emerald-300">
                      <Check size={10} /> Recorded
                    </span>
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-xs text-neutral-500">
                    No audit records logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal: Confirm supported profile anonymization */}
      <Modal
        open={erasureModalOpen}
        onClose={() => setErasureModalOpen(false)}
        title="Confirm Customer Profile Anonymization"
      >
        <div className="space-y-4">
          <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-red-900 dark:text-red-200">
              <strong className="block font-semibold">Review the supported data scope</strong>
              This changes matching contact and lead profile fields and the visitor identity in live chat for{' '}
              <span className="font-mono font-bold">{erasureEmail}</span>. It does not remove every customer-related record.
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Request reason
            </label>
            <select
              value={erasureReason}
              onChange={(e) => setErasureReason(e.target.value)}
              aria-label="Reason for data anonymization"
              className="w-full text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 p-2"
            >
              <option value="Customer data erasure request">Customer request</option>
              <option value="Consent withdrawn">Consent withdrawn</option>
              <option value="Retention window expired">Retention window expired</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setErasureModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={erasureLoading}
              icon={<Trash2 size={14} />}
              onClick={handleExecuteErasure}
            >
              Anonymize Supported Profiles
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal: Confirm Data Retention Purge */}
      <Modal
        open={purgeModalOpen}
        onClose={() => setPurgeModalOpen(false)}
        title="Permanently Purge Eligible Records"
      >
        <div className="space-y-4">
          <p className="text-xs text-neutral-600 dark:text-neutral-300">
            This will permanently remove supported soft-deleted records older than{' '}
            <strong>{retentionDays} days</strong>. Review the affected record count before continuing.
          </p>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 rounded-lg text-xs text-amber-900 dark:text-amber-200">
            Soft-deleted records in supported tables: <strong>{data?.stats.softDeletedPendingPurge ?? 0}</strong>.
            This action records an audit event and cannot be undone.
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setPurgeModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={purgeLoading}
              icon={<Trash2 size={14} />}
              onClick={handleExecutePurge}
            >
              Confirm Purge
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
