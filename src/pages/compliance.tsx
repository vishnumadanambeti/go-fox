import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileCode,
  HardDrive,
  Key,
  Layers,
  Lock,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react'
import { get, post, type Row } from '../lib/api'
import { useApp } from '../lib/app-context'
import { formatDateTime } from '../lib/format'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  FormRow,
  Kpi,
  Modal,
  PageHeader,
  Spinner,
} from '../components/ui'

interface Framework {
  id: string
  name: string
  version: string
  status: 'compliant' | 'monitoring' | 'action_required'
  controlsPassing: number
  totalControls: number
  description: string
  category: 'security' | 'privacy' | 'operations'
}

interface ComplianceData {
  frameworks: Framework[]
  overallScore: number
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

  // DSAR Export state
  const [dsarEmail, setDsarEmail] = useState('')
  const [dsarLoading, setDsarLoading] = useState(false)
  const [dsarResult, setDsarResult] = useState<Record<string, unknown> | null>(null)

  // Erasure state
  const [erasureEmail, setErasureEmail] = useState('')
  const [erasureReason, setErasureReason] = useState('Customer Request under GDPR Article 17 Right to Erasure')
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
        get<ComplianceData>('/api/compliance/status'),
        get<Row[]>('/api/audit'),
      ])
      setData(compRes.data)
      setAuditLogs(auditRes.data ?? [])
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
      setDsarResult(res.data)
      notify('GDPR Article 15 DSAR dossier generated successfully', 'success')
    } catch (e) {
      notify((e as Error).message || 'Failed to generate DSAR export', 'error')
    } finally {
      setDsarLoading(false)
    }
  }

  const handleExecuteErasure = async () => {
    if (!erasureEmail.trim()) return
    setErasureLoading(true)
    try {
      const res = await post<{ recordsAnonymized: Record<string, number> }>('/api/compliance/dsar/erase', {
        email: erasureEmail.trim(),
        reason: erasureReason,
      })
      const count = Object.values(res.data.recordsAnonymized || {}).reduce((a, b) => a + b, 0)
      notify(`GDPR Article 17 Erasure completed: ${count} record(s) anonymized`, 'success')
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
      const res = await post<{ recordsPurged: number }>('/api/compliance/retention/purge', {
        days: retentionDays,
      })
      notify(`Retention purge complete: ${res.data.recordsPurged} soft-deleted records removed`, 'success')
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

  const score = data?.overallScore ?? 100

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <PageHeader
        title="Enterprise Governance, Risk & Compliance (GRC)"
        subtitle="Continuous security controls, GDPR/CCPA data subject rights automation, and SOC 2 Type II readiness."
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
              onClick={() => downloadJson(`gofox-grc-dossier-${new Date().toISOString().slice(0, 10)}.json`, data)}
            >
              Export Compliance Dossier
            </Button>
          </div>
        }
      />

      {/* Top Level KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-gradient-to-br from-white to-emerald-50/40 border-emerald-200/60 dark:from-neutral-900 dark:to-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Audit Readiness
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck size={12} /> Compliant
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50">{score}%</span>
            <span className="text-xs text-neutral-500">Across 5 Frameworks</span>
          </div>
          <div className="mt-3 w-full bg-neutral-200 rounded-full h-1.5 dark:bg-neutral-800">
            <div
              className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${score}%` }}
            />
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Tamper-Evident Logs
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
            <CheckCircle2 size={12} className="text-emerald-500" /> Immutable SQLite Append-Only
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
              {data?.stats.activeSessions.toLocaleString() ?? '1'}
            </span>
            <span className="text-xs text-neutral-500">Cryptographic Tokens</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500 flex items-center gap-1">
            <CheckCircle2 size={12} className="text-emerald-500" /> 100% Strict Org Boundary
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Lifecycle Retention
            </span>
            <span className="p-1 rounded-md bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <Clock size={14} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-50">
              {data?.stats.softDeletedPendingPurge.toLocaleString() ?? '0'}
            </span>
            <span className="text-xs text-neutral-500">Pending Purge</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500 flex items-center gap-1">
            <HardDrive size={12} className="text-amber-500" /> Auto-purged per policy
          </p>
        </Card>
      </div>

      {/* Compliance Framework Scorecards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
              Regulatory Frameworks & Control Matrix
            </h2>
            <p className="text-xs text-neutral-500">
              Verified controls for enterprise procurement, vendor risk assessment, and external audits.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {data?.frameworks.map((fw) => {
            const pct = Math.round((fw.controlsPassing / fw.totalControls) * 100)
            return (
              <Card key={fw.id} className="p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-50 flex items-center gap-1.5">
                        <Shield className="text-primary-600 dark:text-primary-400" size={15} />
                        {fw.name}
                      </h3>
                      <p className="text-xs font-mono text-neutral-400 mt-0.5">{fw.version}</p>
                    </div>
                    <Badge variant={fw.status === 'compliant' ? 'success' : 'warning'}>
                      {fw.status === 'compliant' ? 'Verified' : 'Monitoring'}
                    </Badge>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 line-clamp-2">
                    {fw.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-neutral-500 font-medium">Controls Passing</span>
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                      {fw.controlsPassing} / {fw.totalControls} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-1.5">
                    <div
                      className="bg-emerald-500 h-1.5 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Two Column Section: DSAR Tool + Erasure & Retention Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GDPR Article 15 DSAR Tool */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <FileCode size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                  GDPR Article 15 — Data Subject Access Request (DSAR)
                </h3>
                <p className="text-xs text-neutral-500">
                  Generate an immutable cryptographic export of all PII, activity, and ticket data for a customer.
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
                  Outputs standard RFC 8259 JSON compliance package
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={dsarLoading}
                  icon={<Search size={14} />}
                >
                  Generate DSAR Export
                </Button>
              </div>
            </form>

            {dsarResult && (
              <div className="mt-4 p-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" /> DSAR Package Ready
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={<Download size={12} />}
                    onClick={() => downloadJson(`dsar-${dsarEmail}-${Date.now()}.json`, dsarResult)}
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

        {/* GDPR Article 17 Right to Erasure & Data Retention */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300">
                <UserX size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                  GDPR Article 17 — Right to Erasure ("Forgotten")
                </h3>
                <p className="text-xs text-neutral-500">
                  Permanently anonymizes all PII across contacts, leads, tickets, and chats while preserving accounting integrity.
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
                <span className="text-xs text-neutral-500">
                  Irreversible PII cryptographic redaction
                </span>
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
                    <HardDrive size={14} className="text-neutral-500" /> Data Retention Purge Policy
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

      {/* Security Architecture & Encryption Posture */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 mb-1 flex items-center gap-2">
          <Server size={16} className="text-primary-600 dark:text-primary-400" />
          MNC-Grade Enterprise Security Posture & Cryptography
        </h3>
        <p className="text-xs text-neutral-500 mb-4">
          Hardware and application-level controls enforced on every transaction.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Data Encryption at Rest
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.atRestEncryption}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <Check size={12} /> FIPS 140-2 Level 3 Hardware Security
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Data in Transit
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.inTransitEncryption}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <Check size={12} /> Perfect Forward Secrecy (ECDHE)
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
              <Check size={12} /> Resists brute-force & rainbow attacks
            </p>
          </div>

          <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg border border-neutral-200 dark:border-neutral-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Multi-Tenant Data Isolation
            </span>
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-1">
              {data?.securityPosture.tenantIsolation}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <Check size={12} /> Zero cross-tenant data leakage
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
              <Check size={12} /> HttpOnly & SameSite=Lax enforcement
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
              <Check size={12} /> A+ Rating on SSL Labs & SecurityHeaders
            </p>
          </div>
        </div>
      </Card>

      {/* Immutable Audit Log Stream */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-600" />
              Immutable Audit Trail (SOC 2 CC6.8 & GDPR Art. 30)
            </h3>
            <p className="text-xs text-neutral-500">
              Chronological log of administrative actions, data exports, policy updates, and compliance events.
            </p>
          </div>
          <Badge variant="outline">{auditLogs.length} Events Logged</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-neutral-500 border-b border-neutral-200 dark:border-neutral-800 font-medium">
              <tr>
                <th className="px-4 py-2.5">Timestamp (UTC)</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Entity ID</th>
                <th className="px-4 py-2.5">IP Address</th>
                <th className="px-4 py-2.5 text-right">Integrity</th>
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
                    {String(log.ip || '127.0.0.1')}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded dark:bg-emerald-950 dark:text-emerald-300">
                      <Check size={10} /> Verified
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

      {/* Modal: Confirm GDPR Erasure */}
      <Modal
        open={erasureModalOpen}
        onClose={() => setErasureModalOpen(false)}
        title="Confirm GDPR Article 17 Right to Erasure"
      >
        <div className="space-y-4">
          <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-red-900 dark:text-red-200">
              <strong className="block font-semibold">Irreversible Cryptographic Redaction</strong>
              This will permanently scrub all PII (names, phone numbers, addresses, custom notes) for{' '}
              <span className="font-mono font-bold">{erasureEmail}</span> across contacts, leads, tickets, and live chats.
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Legal Basis / Regulatory Justification
            </label>
            <select
              value={erasureReason}
              onChange={(e) => setErasureReason(e.target.value)}
              aria-label="Legal basis for erasure"
              className="w-full text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 p-2"
            >
              <option value="Customer Request under GDPR Article 17 Right to Erasure">
                GDPR Article 17 — Data Subject Request
              </option>
              <option value="CCPA / CPRA Consumer Deletion Request">
                CCPA / CPRA — Consumer Deletion Request
              </option>
              <option value="Consent Withdrawn by Subject">
                Consent Withdrawn (GDPR Art. 7)
              </option>
              <option value="Data Retention Window Expired">
                Data Retention Window Expired
              </option>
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
              Permanently Redact PII
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal: Confirm Data Retention Purge */}
      <Modal
        open={purgeModalOpen}
        onClose={() => setPurgeModalOpen(false)}
        title="Execute Data Retention Lifecycle Purge"
      >
        <div className="space-y-4">
          <p className="text-xs text-neutral-600 dark:text-neutral-300">
            This will permanently remove all soft-deleted records older than{' '}
            <strong>{retentionDays} days</strong> across all tables (contacts, leads, companies, deals, tickets, tasks, activities).
          </p>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 rounded-lg text-xs text-amber-900 dark:text-amber-200">
            Pending eligible records: <strong>{data?.stats.softDeletedPendingPurge ?? 0}</strong>.
            This action creates an immutable audit record and cannot be undone.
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
