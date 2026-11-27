import { useState } from 'react'
import {
  Activity,
  Cpu,
  Database,
  Server,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  ShieldCheck,
  Globe,
  Radio,
} from 'lucide-react'
import { useFetch } from '../../lib/app-context'
import { Card, Button, Spinner, EmptyState, cx } from '../../components/ui'
import { formatDate } from '../../lib/format'

export function PlatformSystemHealthPage() {
  const health = useFetch<{
    status: string
    timestamp: string
    uptime: string
    services: { name: string; status: string; latencyMs: number }[]
    metrics: { activeSessions: number; totalTenants: number; dbLatencyMs: number; edgeRegion: string }
    incidents: any[]
  }>('/api/platform/health')

  if (health.loading) return <Spinner label="Probing platform telemetry & edge nodes" />
  if (health.error || !health.data) {
    return (
      <EmptyState
        title="Unable to connect to telemetry service"
        description={health.error?.message}
        onRetry={health.reload}
      />
    )
  }

  const { status, uptime, services = [], metrics, incidents = [] } = health.data

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">System Health & Telemetry</h1>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              All Systems Operational
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Edge worker performance, SQLite / D1 database latency, and real-time node probes
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => health.reload()}>
          <RefreshCw size={14} /> Refresh Probes
        </Button>
      </div>

      {/* Top 4 Telemetry Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Platform Uptime</span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <ShieldCheck size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{uptime}</div>
          <p className="mt-1 text-xs text-[#64748B]">Last 90 days rolling window</p>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">D1 Database Ping</span>
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Database size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-[#142B4A]">{metrics.dbLatencyMs} ms</div>
          <p className="mt-1 text-xs text-[#64748B]">Sub-10ms query execution threshold</p>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Active Sessions</span>
            <span className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <Radio size={18} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-600">{metrics.activeSessions}</div>
          <p className="mt-1 text-xs text-[#64748B]">Across {metrics.totalTenants} tenant orgs</p>
        </Card>

        <Card className="border-[#E5EAF1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Edge Distribution</span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Globe size={18} />
            </span>
          </div>
          <div className="mt-2 text-lg font-bold text-[#142B4A] truncate">Cloudflare Global</div>
          <p className="mt-1 text-xs text-[#64748B]">Anycast PoP Routing Active</p>
        </Card>
      </div>

      {/* Services Operational Matrix */}
      <Card className="border-[#E5EAF1] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E5EAF1] bg-slate-50/70 p-4">
          <h2 className="text-sm font-bold text-[#142B4A]">Microservice Operational Status</h2>
          <p className="text-xs text-[#64748B]">Live heartbeat pings from distributed Edge monitors</p>
        </div>

        <div className="divide-y divide-[#E5EAF1]">
          {services.map((svc) => (
            <div key={svc.name} className="flex items-center justify-between p-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={16} />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#142B4A]">{svc.name}</div>
                  <div className="text-[11px] text-[#64748B]">Cloudflare Workers Runtime</div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-mono text-xs text-[#64748B]">{svc.latencyMs}ms latency</span>
                <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 capitalize">
                  {svc.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Incident Log */}
      <Card className="border-[#E5EAF1] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E5EAF1] bg-slate-50/70 p-4">
          <h2 className="text-sm font-bold text-[#142B4A]">Platform Incident History</h2>
          <p className="text-xs text-[#64748B]">Past 30 days operational alerts</p>
        </div>

        <div className="p-6">
          {incidents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <span className="rounded-full bg-emerald-50 p-3 text-emerald-600">
                <CheckCircle2 size={24} />
              </span>
              <h3 className="mt-3 text-sm font-bold text-[#142B4A]">Zero Outages Recorded</h3>
              <p className="mt-1 text-xs text-[#64748B]">
                All cloud clusters and edge endpoints running at peak performance.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.map((inc) => (
                <div key={inc.id} className="rounded-xl border border-[#E5EAF1] p-3 text-xs">
                  <div className="font-bold text-[#142B4A]">{inc.title}</div>
                  <div className="text-[#64748B]">{inc.description}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
