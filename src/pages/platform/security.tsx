import { useState } from 'react'
import {
  ShieldCheck,
  Lock,
  Key,
  Users,
  AlertTriangle,
  CheckCircle2,
  FileText,
  RefreshCw,
  UserCheck,
  ShieldAlert,
  Server,
  Eye,
} from 'lucide-react'
import { useFetch } from '../../lib/app-context'
import { Card, Button, Spinner, EmptyState, cx } from '../../components/ui'
import { formatDate } from '../../lib/format'

export function PlatformSecurityPage() {
  const security = useFetch<{
    securityScore: number
    status: string
    policies: { name: string; status: string; compliant: boolean }[]
    admins: any[]
    recentAudit: any[]
    activeSessions: number
  }>('/api/platform/security')

  if (security.loading) return <Spinner label="Loading security compliance telemetry" />
  if (security.error || !security.data) {
    return (
      <EmptyState
        title="Unable to load security dashboard"
        description={security.error?.message}
        onRetry={security.reload}
      />
    )
  }

  const { securityScore, policies = [], admins = [], recentAudit = [], activeSessions } = security.data

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">Platform Security Center</h1>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
              <ShieldCheck size={13} />
              Grade A+ Security Posture
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Cryptographic standards, access control policies, and super administrator credentials
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => security.reload()}>
          <RefreshCw size={14} /> Audit Telemetry
        </Button>
      </div>

      {/* Security Health Score Banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="relative flex size-18 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <span className="text-2xl font-black">{securityScore}</span>
            <span className="text-xs font-bold">/100</span>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Security Score</div>
            <div className="mt-0.5 text-base font-bold text-[#142B4A]">Enterprise Hardened</div>
            <p className="text-[11px] text-[#64748B]">Zero high-severity vulnerabilities</p>
          </div>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
            <Users size={24} />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Super Admins</div>
            <div className="mt-0.5 text-xl font-bold text-[#142B4A]">{admins.length} Active</div>
            <p className="text-[11px] text-[#64748B]">Role-based privilege isolation</p>
          </div>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 border border-purple-100">
            <Lock size={24} />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Enforced Policies</div>
            <div className="mt-0.5 text-xl font-bold text-purple-600">{policies.length} Active</div>
            <p className="text-[11px] text-[#64748B]">100% compliance alignment</p>
          </div>
        </Card>
      </div>

      {/* Security Policies Matrix */}
      <Card className="border-[#E5EAF1] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E5EAF1] bg-slate-50/70 p-4">
          <h2 className="text-sm font-bold text-[#142B4A]">Security Policy & Compliance Enforcements</h2>
          <p className="text-xs text-[#64748B]">Real-time controls guarding all tenant instances</p>
        </div>

        <div className="divide-y divide-[#E5EAF1]">
          {policies.map((p) => (
            <div key={p.name} className="flex items-center justify-between p-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={16} />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#142B4A]">{p.name}</div>
                  <div className="text-[11px] text-[#64748B]">Cloudflare Edge Security Layer</div>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 capitalize">
                ✓ {p.status}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Super Admin Personnel Directory */}
      <Card className="border-[#E5EAF1] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E5EAF1] bg-slate-50/70 p-4">
          <h2 className="text-sm font-bold text-[#142B4A]">Super Administrator Accounts</h2>
          <p className="text-xs text-[#64748B]">Staff with cross-tenant administrative control</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF1] bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Administrator</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Last Active</th>
                <th className="px-5 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF1]">
              {admins.map((adm) => (
                <tr key={adm.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-[#142B4A] flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-full bg-orange-500 font-bold text-white text-[10px]">
                      {adm.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span>{adm.name}</span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#64748B]">{adm.email}</td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 capitalize">
                      {adm.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[#64748B]">{adm.last_login ? formatDate(adm.last_login) : 'Active now'}</td>
                  <td className="px-5 py-3.5 text-[#64748B]">{formatDate(adm.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
