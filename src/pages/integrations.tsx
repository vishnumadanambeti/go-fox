import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  ChevronRight,
  Code2,
  ExternalLink,
  KeyRound,
  Layers,
  Plug,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  Trash2,
  Webhook,
  Zap,
} from 'lucide-react'
import { invalidateApiCache, post, put } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { formatDateTime } from '../lib/format'
import { Link, useNavigate } from '../lib/router'
import { Badge, Button, Card, EmptyState, ErrorState, Spinner } from '../components/ui'

export type FieldMappingRule = {
  externalField: string
  crmField: string
  direction: 'two_way' | 'to_crm' | 'to_external'
  required?: boolean
}

export type IntegrationItem = {
  id: string
  provider: string
  label: string
  category: string
  approach: 'Native' | 'OAuth 2.0' | 'API Key' | 'Zapier' | 'Webhook'
  description: string
  longDescription: string
  benefits: string[]
  whatItDoes: string[]
  features: string[]
  triggers: string[]
  actions: string[]
  auth: 'oauth' | 'apikey' | 'webhook' | 'unavailable'
  keyHint: string | null
  docs: string
  setupSteps: string[]
  color: string
  mono: string
  version: string
  updatedAt: string
  featured: boolean
  recommended: boolean
  connectable: boolean
  status: string
  mode: string
  account: string | null
  last_sync: string | null
  note: string | null
  credential_stored: boolean
  credential_updated_at: string | null
  savedConfig: Record<string, unknown>
  fieldMappings: FieldMappingRule[]
}

type IntegrationLog = {
  id: string
  type: string
  summary: string
  created_at: string
  actor: string | null
  provider?: string
  label?: string
}

type MonitoringSummary = {
  total: number
  connected: number
  errors: number
  syncEvents: number
  failedEvents: number
  logs: IntegrationLog[]
}

const STATUS_BADGE: Record<string, { label: string; tone: 'good' | 'default' | 'danger' }> = {
  connected: { label: 'Connected', tone: 'good' },
  not_connected: { label: 'Available', tone: 'default' },
  error: { label: 'Needs attention', tone: 'danger' },
}

const HERO_CLUSTER = [
  { provider: 'gmail', mono: 'GM', color: '#EA4335', label: 'Gmail' },
  { provider: 'microsoft_365', mono: 'M3', color: '#0078D4', label: 'Microsoft 365' },
  { provider: 'whatsapp', mono: 'WA', color: '#25D366', label: 'WhatsApp' },
  { provider: 'dropbox', mono: 'DB', color: '#0061FF', label: 'Dropbox' },
  { provider: 'google_sheets', mono: 'GS', color: '#0F9D58', label: 'Google Sheets' },
  { provider: 'airtable', mono: 'AT', color: '#18BFFF', label: 'Airtable' },
  { provider: 'calendly', mono: 'CA', color: '#006BFF', label: 'Calendly' },
  { provider: 'quickbooks', mono: 'QB', color: '#2CA01C', label: 'QuickBooks' },
  { provider: 'stripe', mono: 'ST', color: '#635BFF', label: 'Stripe' },
  { provider: 'zoom', mono: 'ZM', color: '#2D8CFF', label: 'Zoom' },
  { provider: 'mailchimp', mono: 'MC', color: '#E0B400', label: 'Mailchimp' },
  { provider: 'aircall', mono: 'AC', color: '#00B388', label: 'Aircall' },
  { provider: 'slack', mono: 'SL', color: '#4A154B', label: 'Slack' },
  { provider: 'razorpay', mono: 'RP', color: '#0C2451', label: 'Razorpay' },
  { provider: 'shopify', mono: 'SH', color: '#95BF47', label: 'Shopify' },
]

function AppIconTile({ mono, color, size = 'md' }: { mono: string; color: string; size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl text-[18px]'
      : size === 'sm'
        ? 'h-9 w-9 rounded-xl text-[12px]'
        : 'h-11 w-11 rounded-xl text-[14px]'
  return (
    <div
      className={`flex shrink-0 items-center justify-center font-bold tracking-tight text-white shadow-sm ${dims}`}
      style={{ backgroundColor: color }}
    >
      {mono}
    </div>
  )
}

function humanizeKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const SELECT_OPTIONS: Record<string, string[]> = {
  default_currency: ['USD', 'INR', 'EUR', 'GBP', 'AUD', 'CAD'],
  tax_code: ['STANDARD', 'EXEMPT', 'GST_18', 'VAT_20', 'ZERO'],
  sync_direction: ['two_way', 'to_crm', 'to_external'],
  dedupe_by: ['email', 'id', 'name'],
  sync_interval: ['realtime', '15m', 'hourly', 'daily'],
  sync_frequency_minutes: ['5', '15', '30', '60'],
}

export function IntegrationsMarketplacePage() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useFetch<{
    integrations: IntegrationItem[]
    categories: string[]
    approaches: string[]
  }>('/api/integrations')
  const monitoring = useFetch<MonitoringSummary>('/api/integrations/monitoring/summary')

  const [tab, setTab] = useState<'discover' | 'all' | 'zapier' | 'custom' | 'monitoring'>('discover')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [approach, setApproach] = useState('All')
  const [showEnabledOnly, setShowEnabledOnly] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const { toast } = useApp()

  const [oauthNotice] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const connected = params.get('connected')
    const failure = params.get('connect_error')
    const detail = params.get('detail')
    const vars = params.get('vars')
    if (connected) {
      return { tone: 'good' as const, text: `${connected === 'gmail' ? 'Gmail' : connected} connected successfully.` }
    }
    if (!failure) return null
    const map: Record<string, string> = {
      not_configured: `OAuth credentials (${vars || 'client ID & secret'}) are not configured in Worker secrets yet.`,
      denied: 'Sign-in was cancelled or permission was not granted.',
      state: 'OAuth state validation failed. Please try connecting again.',
      exchange: 'The provider rejected the authorization code.',
      no_oauth: 'This provider does not use OAuth 2.0.',
      unknown_provider: 'Unknown integration provider.',
      provider: 'The provider returned an authorization error.',
    }
    return { tone: 'bad' as const, text: `${map[failure] ?? 'Connection failed.'}${detail ? ` (${detail})` : ''}` }
  })

  const items = data?.integrations ?? []
  const categories = data?.categories ?? ['All']
  const approaches = data?.approaches ?? ['All']

  const recommended = useMemo(() => items.filter((i) => i.recommended).slice(0, 4), [items])
  const connectedItems = useMemo(() => items.filter((i) => i.status === 'connected'), [items])
  const automationItems = useMemo(() => items.filter((i) => i.category === 'Automation'), [items])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (approach !== 'All' && item.approach !== approach) return false
      if (showEnabledOnly && item.status !== 'connected') return false
      if (!term) return true
      return [item.label, item.category, item.approach, item.description, ...(item.features ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [items, category, approach, showEnabledOnly, query])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (tab === 'discover') setTab('all')
  }

  const handleRetryLog = async (logId: string) => {
    setRetryingId(logId)
    try {
      await post(`/api/integrations/logs/${logId}/retry`, {})
      toast('Connection retry succeeded.', 'good')
      invalidateApiCache('/api/integrations')
      reload()
      monitoring.reload()
    } catch (err: any) {
      toast(err?.message ?? 'Retry failed.', 'bad')
      monitoring.reload()
    } finally {
      setRetryingId(null)
    }
  }

  if (loading) return <Spinner label="Loading Integrations Marketplace" />
  if (error || !data) return <ErrorState message={error?.message ?? 'Unable to load integrations'} onRetry={reload} />

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f8fafc] text-[#0f172a]">
      <div className="min-h-0 flex-1 overflow-y-auto gx-scroll">
        {/* Hero Banner */}
        <div className="border-b border-[#e2e8f0] bg-gradient-to-br from-[#f0f7ff] via-[#f8fafc] to-[#fff5f0] px-6 py-8 md:px-10">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#fed7aa] bg-[#fff7ed] px-2.5 py-0.5 text-[11px] font-semibold text-[#c2410c]">
                <Plug size={12} /> GoFox Integration Ecosystem
              </div>
              <h1 className="font-display text-[34px] font-semibold leading-tight tracking-tight text-[#0f172a]">
                Integrations
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#475569]">
                GoFox connects with your communication, accounting, calendar, and automation stack.
                Every connector supports dedicated configuration, field mapping, and live sync logs.
              </p>

              <form onSubmit={handleSearchSubmit} className="mt-5 flex max-w-md items-center gap-2">
                <div className="relative flex-1">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      if (e.target.value.trim() && tab === 'discover') setTab('all')
                    }}
                    placeholder="Search over 24+ native & webhook integrations..."
                    className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white pl-9 pr-3 text-[13px] text-[#0f172a] shadow-sm outline-none transition focus:border-[#ff7028] focus:ring-2 focus:ring-[#ff7028]/15"
                  />
                </div>
                <Button type="submit" variant="primary" size="md" className="h-10 px-5">
                  Search
                </Button>
              </form>
            </div>

            {/* 3x5 Floating Icon Cluster */}
            <div className="grid grid-cols-5 gap-2.5 rounded-2xl border border-[#e2e8f0]/80 bg-white/70 p-3.5 shadow-sm backdrop-blur-sm">
              {HERO_CLUSTER.map((tile) => (
                <Link
                  key={tile.provider}
                  to={`/settings/apps/${tile.provider}`}
                  title={tile.label}
                  className="group flex h-12 w-12 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#ff7028]/50 hover:shadow-md"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-bold text-white transition group-hover:scale-105"
                    style={{ backgroundColor: tile.color }}
                  >
                    {tile.mono}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="sticky top-0 z-10 border-b border-[#e2e8f0] bg-white px-6 md:px-10">
          <div className="mx-auto flex max-w-6xl items-center gap-6 overflow-x-auto">
            {[
              { id: 'discover', label: 'Discover', icon: <SparklesIcon /> },
              { id: 'all', label: `All integrations (${items.length})`, icon: <Layers size={14} /> },
              { id: 'zapier', label: 'Zapier & Automation', icon: <Zap size={14} /> },
              { id: 'custom', label: 'Custom integrations', icon: <Code2 size={14} /> },
              { id: 'monitoring', label: 'Monitoring & Logs', icon: <Activity size={14} /> },
            ].map((t) => {
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`flex shrink-0 items-center gap-1.5 border-b-2 py-3.5 text-[13px] font-medium transition ${
                    active
                      ? 'border-[#ff7028] text-[#0f172a]'
                      : 'border-transparent text-[#64748b] hover:text-[#0f172a]'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="mx-auto max-w-6xl space-y-8 px-6 py-7 md:px-10">
          {oauthNotice && (
            <div
              className={`rounded-xl border px-4 py-3 text-[13px] font-medium ${
                oauthNotice.tone === 'good'
                  ? 'border-[#86efac] bg-[#f0fdf4] text-[#166534]'
                  : 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]'
              }`}
            >
              {oauthNotice.text}
            </div>
          )}

          {tab === 'discover' && (
            <>
              {/* Recommended Row */}
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-[20px] font-semibold text-[#0f172a]">Recommended</h2>
                    <p className="text-[12.5px] text-[#64748b]">High-impact integrations used by top revenue teams.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('all')}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#ff7028] hover:underline"
                  >
                    See all <ChevronRight size={15} />
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {recommended.map((item) => (
                    <IntegrationCard key={item.provider} item={item} />
                  ))}
                </div>
              </section>

              {/* Connected Applications */}
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-[20px] font-semibold text-[#0f172a]">
                      Connected Applications ({connectedItems.length})
                    </h2>
                    <p className="text-[12.5px] text-[#64748b]">
                      Active integrations currently linked to this GoFox workspace.
                    </p>
                  </div>
                </div>
                {connectedItems.length === 0 ? (
                  <Card className="border-dashed border-[#cbd5e1] bg-white p-6 text-center">
                    <p className="text-[13.5px] font-medium text-[#334155]">No applications are connected yet.</p>
                    <p className="mt-1 text-[12.5px] text-[#64748b]">
                      Select any integration above or browse All integrations to configure OAuth, API keys, or webhooks.
                    </p>
                    <Button size="sm" variant="primary" className="mt-3" onClick={() => setTab('all')}>
                      Browse all {items.length} integrations
                    </Button>
                  </Card>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {connectedItems.map((item) => (
                      <IntegrationCard key={item.provider} item={item} />
                    ))}
                  </div>
                )}
              </section>

              {/* Browse by Category */}
              <section>
                <h2 className="mb-3 font-display text-[20px] font-semibold text-[#0f172a]">Explore by Category</h2>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                  {categories
                    .filter((c) => c !== 'All')
                    .map((cat) => {
                      const count = items.filter((i) => i.category === cat).length
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCategory(cat)
                            setTab('all')
                          }}
                          className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-white px-4 py-3.5 text-left shadow-sm transition hover:border-[#ff7028]/50 hover:shadow"
                        >
                          <div>
                            <div className="text-[13.5px] font-semibold text-[#0f172a]">{cat}</div>
                            <div className="text-[11.5px] text-[#64748b]">{count} apps</div>
                          </div>
                          <ChevronRight size={16} className="text-[#94a3b8]" />
                        </button>
                      )
                    })}
                </div>
              </section>
            </>
          )}

          {tab === 'all' && (
            <section className="space-y-5">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-white p-3.5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Filter by category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-9 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px] font-medium text-[#0f172a] outline-none focus:border-[#ff7028]"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        Category: {c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by approach"
                    value={approach}
                    onChange={(e) => setApproach(e.target.value)}
                    className="h-9 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px] font-medium text-[#0f172a] outline-none focus:border-[#ff7028]"
                  >
                    {approaches.map((a) => (
                      <option key={a} value={a}>
                        Approach: {a}
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-[12.5px] font-medium text-[#334155]">
                    <input
                      type="checkbox"
                      checked={showEnabledOnly}
                      onChange={(e) => setShowEnabledOnly(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#ff7028]"
                    />
                    Show enabled
                  </label>
                </div>

                <div className="text-[12px] text-[#64748b]">
                  Showing <span className="font-semibold text-[#0f172a]">{filtered.length}</span> of {items.length} integrations
                </div>
              </div>

              {filtered.length === 0 ? (
                <EmptyState
                  title="No matching integrations"
                  description="Try clearing your search query or switching category filters."
                  action={
                    <Button
                      size="sm"
                      onClick={() => {
                        setQuery('')
                        setCategory('All')
                        setApproach('All')
                        setShowEnabledOnly(false)
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((item) => (
                    <IntegrationCard key={item.provider} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'zapier' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <h2 className="font-display text-[22px] font-semibold text-[#0f172a]">
                      Zapier, Make & n8n Automation Connectors
                    </h2>
                    <p className="mt-1 max-w-2xl text-[13px] text-[#475569]">
                      Connect GoFox CRM events (Lead Created, Deal Won, Stage Changed, Contact Added) to 5,000+ external tools
                      using verified webhook endpoints.
                    </p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => navigate('/automations')}>
                    Open Automation Engine
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {automationItems.map((item) => (
                  <IntegrationCard key={item.provider} item={item} />
                ))}
              </div>
            </section>
          )}

          {tab === 'custom' && (
            <section className="grid gap-5 md:grid-cols-2">
              <Card className="border-[#e2e8f0] bg-white p-6">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff7ed] text-[#ff7028]">
                  <KeyRound size={20} />
                </div>
                <h3 className="text-[16px] font-semibold text-[#0f172a]">REST API Keys</h3>
                <p className="mt-1 text-[13px] text-[#475569]">
                  Generate scoped API keys for custom server-to-server CRM integrations, BI pipelines, and internal scripts.
                </p>
                <div className="mt-4">
                  <Button size="sm" variant="primary" onClick={() => navigate('/settings/api-keys')}>
                    Manage API Keys
                  </Button>
                </div>
              </Card>

              <Card className="border-[#e2e8f0] bg-white p-6">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                  <Webhook size={20} />
                </div>
                <h3 className="text-[16px] font-semibold text-[#0f172a]">Outbound Webhooks</h3>
                <p className="mt-1 text-[13px] text-[#475569]">
                  Subscribe external endpoints to real-time GoFox CRM events with HMAC payload signing and delivery logs.
                </p>
                <div className="mt-4">
                  <Button size="sm" onClick={() => navigate('/settings/webhooks')}>
                    Configure Webhooks
                  </Button>
                </div>
              </Card>
            </section>
          )}

          {tab === 'monitoring' && (
            <section className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="border-[#e2e8f0] bg-white p-4">
                  <div className="text-[11.5px] font-medium text-[#64748b]">Total Catalog Apps</div>
                  <div className="mt-1 text-[24px] font-semibold text-[#0f172a]">{monitoring.data?.total ?? items.length}</div>
                </Card>
                <Card className="border-[#e2e8f0] bg-white p-4">
                  <div className="text-[11.5px] font-medium text-[#64748b]">Connected Apps</div>
                  <div className="mt-1 text-[24px] font-semibold text-[#16a34a]">{monitoring.data?.connected ?? connectedItems.length}</div>
                </Card>
                <Card className="border-[#e2e8f0] bg-white p-4">
                  <div className="text-[11.5px] font-medium text-[#64748b]">Sync & Test Events</div>
                  <div className="mt-1 text-[24px] font-semibold text-[#0f172a]">{monitoring.data?.syncEvents ?? 0}</div>
                </Card>
                <Card className="border-[#e2e8f0] bg-white p-4">
                  <div className="text-[11.5px] font-medium text-[#64748b]">Failed / Attention</div>
                  <div className="mt-1 text-[24px] font-semibold text-[#dc2626]">{monitoring.data?.failedEvents ?? 0}</div>
                </Card>
              </div>

              <Card className="overflow-hidden border-[#e2e8f0] bg-white">
                <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-3.5">
                  <h3 className="text-[14px] font-semibold text-[#0f172a]">Integration Activity & Sync Logs</h3>
                  <Button size="sm" onClick={() => monitoring.reload()}>
                    <RefreshCw size={13} /> Refresh
                  </Button>
                </div>
                {monitoring.loading ? (
                  <div className="p-6">
                    <Spinner label="Loading integration logs" />
                  </div>
                ) : (monitoring.data?.logs ?? []).length === 0 ? (
                  <div className="p-8 text-center text-[13px] text-[#64748b]">
                    No integration connection or sync events have been recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                        <tr>
                          <th className="px-4 py-2.5">Integration</th>
                          <th className="px-4 py-2.5">Event</th>
                          <th className="px-4 py-2.5">Summary</th>
                          <th className="px-4 py-2.5">Actor</th>
                          <th className="px-4 py-2.5">Timestamp</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f1f5f9]">
                        {(monitoring.data?.logs ?? []).map((log) => {
                          const isFailed = log.type.includes('failed')
                          return (
                            <tr key={log.id} className="hover:bg-[#f8fafc]">
                              <td className="px-4 py-2.5 font-medium text-[#0f172a]">
                                {log.provider ? (
                                  <Link to={`/settings/apps/${log.provider}`} className="hover:text-[#ff7028] hover:underline">
                                    {log.label ?? log.provider}
                                  </Link>
                                ) : (
                                  log.label ?? 'Integration'
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                <Badge tone={isFailed ? 'danger' : 'good'}>{log.type}</Badge>
                              </td>
                              <td className="px-4 py-2.5 text-[#334155]">{log.summary}</td>
                              <td className="px-4 py-2.5 text-[#64748b]">{log.actor ?? 'System'}</td>
                              <td className="px-4 py-2.5 text-[#64748b]">{formatDateTime(log.created_at)}</td>
                              <td className="px-4 py-2.5 text-right">
                                {isFailed && (
                                  <Button
                                    size="sm"
                                    disabled={retryingId === log.id}
                                    onClick={() => handleRetryLog(log.id)}
                                  >
                                    <RotateCcw size={12} /> {retryingId === log.id ? 'Retrying...' : 'Retry'}
                                  </Button>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

function SparklesIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 19l-1.9-6.4L4 10.7l6.1-1.9L12 3z" />
    </svg>
  )
}

function IntegrationCard({ item }: { item: IntegrationItem }) {
  const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.not_connected
  return (
    <Link
      to={`/settings/apps/${item.provider}`}
      className="group flex flex-col justify-between rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#ff7028]/50 hover:shadow-md"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <AppIconTile mono={item.mono} color={item.color} size="md" />
          <Badge tone={st.tone}>{st.label}</Badge>
        </div>
        <h3 className="mt-3.5 text-[15px] font-semibold text-[#0f172a] group-hover:text-[#ff7028]">
          {item.label}
        </h3>
        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#64748b]">{item.description}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#f1f5f9] pt-3 text-[11.5px] text-[#64748b]">
        <span>
          {item.category} · {item.approach}
        </span>
        <span className="font-medium text-[#ff7028] opacity-0 transition group-hover:opacity-100">
          Configure →
        </span>
      </div>
    </Link>
  )
}

export function IntegrationDetailPage({ provider }: { provider: string }) {
  const { toast, meta } = useApp()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useFetch<{ integration: IntegrationItem; logs: IntegrationLog[] }>(
    `/api/integrations/${provider}`,
  )

  const [tab, setTab] = useState<'about' | 'config' | 'mapping' | 'logs'>('about')
  const [busy, setBusy] = useState(false)

  // App-specific credential state
  const [credFields, setCredFields] = useState<Record<string, string>>({})
  // App-specific config state (synced from server on load/edit)
  const [configDraft, setConfigDraft] = useState<Record<string, unknown> | null>(null)
  const [mappingDraft, setMappingDraft] = useState<FieldMappingRule[] | null>(null)

  const canManage = Boolean(meta?.permissions.canManageSettings)

  if (loading) return <Spinner label={`Loading ${provider} integration`} />
  if (error || !data?.integration) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center bg-[#f8fafc] p-6 text-center">
        <div className="text-[42px] font-semibold text-[#cbd5e1]">404</div>
        <h1 className="mt-1 text-[18px] font-semibold text-[#0f172a]">Integration not found</h1>
        <p className="mt-1 max-w-md text-[13px] text-[#64748b]">
          The integration &quot;{provider}&quot; is not registered in GoFox.
        </p>
        <Button size="sm" variant="primary" className="mt-4" onClick={() => navigate('/settings/apps')}>
          Back to Integrations
        </Button>
      </div>
    )
  }

  const item = data.integration
  const logs = data.logs ?? []
  const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.not_connected
  const currentConfig = configDraft ?? item.savedConfig ?? {}
  const currentMappings = mappingDraft ?? item.fieldMappings ?? []

  const handleOAuthConnect = () => {
    window.location.assign(`/api/integrations/${item.provider}/connect?returnTo=/settings/apps/${item.provider}`)
  }

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const apiKey =
        credFields.api_key ||
        credFields.webhook_url ||
        credFields.bot_token ||
        credFields.token ||
        credFields.password ||
        credFields.access_token ||
        ''
      const res = await post<{ account?: string }>(`/api/integrations/${item.provider}`, {
        action: 'connect',
        apiKey,
        config: { ...currentConfig, ...credFields },
      })
      toast(`${item.label} connected${res.account ? ` (${res.account})` : ''}.`, 'good')
      invalidateApiCache('/api/integrations')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Credential verification failed.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const handleTest = async () => {
    setBusy(true)
    try {
      const res = await post<{ account?: string }>(`/api/integrations/${item.provider}/test`, {})
      toast(`Connection verified${res.account ? ` · ${res.account}` : ''}.`, 'good')
      invalidateApiCache('/api/integrations')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Connection test failed.', 'bad')
      reload()
    } finally {
      setBusy(false)
    }
  }

  const handleSyncNow = async () => {
    setBusy(true)
    try {
      const res = await post<{ account?: string }>(`/api/integrations/${item.provider}/sync`, {})
      toast(`${item.label} synchronized${res.account ? ` · ${res.account}` : ''}.`, 'good')
      invalidateApiCache('/api/integrations')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Sync failed.', 'bad')
      reload()
    } finally {
      setBusy(false)
    }
  }

  const handleDisconnect = async () => {
    setBusy(true)
    try {
      await post(`/api/integrations/${item.provider}/disconnect`, {})
      toast(`${item.label} disconnected.`, 'good')
      invalidateApiCache('/api/integrations')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not disconnect.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const handleSaveConfig = async () => {
    setBusy(true)
    try {
      await put(`/api/integrations/${item.provider}/config`, {
        config: currentConfig,
        fieldMappings: currentMappings,
      })
      toast(`${item.label} configuration saved.`, 'good')
      invalidateApiCache('/api/integrations')
      setConfigDraft(null)
      setMappingDraft(null)
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not save configuration.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f8fafc] text-[#0f172a]">
      {/* Breadcrumb bar */}
      <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-white px-6 py-3 md:px-10">
        <Link
          to="/settings/apps"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#475569] hover:text-[#0f172a]"
        >
          <ArrowLeft size={14} /> Back to integrations
        </Link>
        <div className="flex items-center gap-3 text-[12px] text-[#64748b]">
          <span>Version {item.version}</span>
          <span>·</span>
          <span>Updated {item.updatedAt}</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto gx-scroll px-6 py-7 md:px-10">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[280px_1fr]">
          {/* Left Sidebar */}
          <aside className="space-y-5">
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
              <AppIconTile mono={item.mono} color={item.color} size="lg" />
              <h1 className="mt-4 font-display text-[24px] font-semibold leading-tight text-[#0f172a]">
                {item.label}
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#475569]">{item.description}</p>

              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <Badge tone={st.tone}>{st.label}</Badge>
                <Badge tone="default">{item.category}</Badge>
                <Badge tone="default">{item.approach}</Badge>
              </div>

              {item.account && (
                <div className="mt-3 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-[12px]">
                  <div className="text-[11px] font-medium text-[#64748b]">Connected account</div>
                  <div className="mt-0.5 truncate font-semibold text-[#0f172a]">{item.account}</div>
                  {item.last_sync && (
                    <div className="mt-0.5 text-[11px] text-[#64748b]">Last sync: {formatDateTime(item.last_sync)}</div>
                  )}
                </div>
              )}

              <div className="mt-5 space-y-2">
                {item.status === 'connected' ? (
                  <>
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full justify-center"
                      disabled={busy || !canManage}
                      onClick={handleSyncNow}
                    >
                      <RefreshCw size={14} /> Sync Now
                    </Button>
                    <Button
                      size="md"
                      className="w-full justify-center"
                      disabled={busy || !canManage}
                      onClick={handleTest}
                    >
                      <CheckCircle2 size={14} /> Test Connection
                    </Button>
                    <Button
                      size="md"
                      className="w-full justify-center text-[#dc2626] hover:bg-[#fef2f2]"
                      disabled={busy || !canManage}
                      onClick={handleDisconnect}
                    >
                      Disconnect
                    </Button>
                  </>
                ) : item.auth === 'oauth' ? (
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full justify-center"
                    disabled={busy || !canManage}
                    onClick={handleOAuthConnect}
                  >
                    Connect {item.label}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full justify-center"
                    disabled={!canManage}
                    onClick={() => setTab('config')}
                  >
                    Configure & Connect
                  </Button>
                )}
              </div>
            </div>

            {/* Custom integration promo card */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-gradient-to-br from-[#f8fafc] to-[#eff6ff] p-5 text-center shadow-sm">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#bfdbfe] bg-white text-[#2563eb] shadow-sm">
                <Plug size={18} />
              </div>
              <h3 className="mt-3 text-[13.5px] font-semibold text-[#0f172a]">Need a custom integration?</h3>
              <p className="mt-1 text-[12px] text-[#64748b]">
                Use GoFox Webhooks or REST API keys to build custom connectors tailored to your stack.
              </p>
              <Link
                to="/settings/webhooks"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#ff7028] hover:underline"
              >
                Open Webhooks <ExternalLink size={12} />
              </Link>
            </div>
          </aside>

          {/* Right Main Workspace */}
          <div className="min-w-0 space-y-5">
            {/* Tabs */}
            <div className="flex items-center gap-6 border-b border-[#e2e8f0] bg-white px-5 rounded-t-xl border-x border-t">
              {[
                { id: 'about', label: 'About' },
                { id: 'config', label: 'Configuration' },
                { id: 'mapping', label: 'Field Mapping' },
                { id: 'logs', label: `Activity Logs (${logs.length})` },
              ].map((t) => {
                const active = tab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as typeof tab)}
                    className={`border-b-2 py-3.5 text-[13px] font-medium transition ${
                      active
                        ? 'border-[#ff7028] text-[#0f172a]'
                        : 'border-transparent text-[#64748b] hover:text-[#0f172a]'
                    }`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            {tab === 'about' && (
              <div className="space-y-6 rounded-b-xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                {/* Visual Preview Cards */}
                <div className="grid gap-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-5 md:grid-cols-2">
                  <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <AppIconTile mono={item.mono} color={item.color} size="sm" />
                      <span className="text-[12px] font-semibold text-[#64748b]">↔</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff7028] text-[12px] font-bold text-white">
                        GF
                      </div>
                    </div>
                    <div className="mt-3 text-[13px] font-semibold text-[#0f172a]">GoFox + {item.label}</div>
                    <div className="mt-1 text-[12px] text-[#64748b]">
                      Real-time {item.approach} synchronization with verified credentials and audit logging.
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                      Supported Capabilities
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.features.map((f) => (
                        <span
                          key={f}
                          className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2 py-1 text-[11.5px] font-medium text-[#334155]"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-[18px] font-semibold text-[#0f172a]">Integrate {item.label} with GoFox</h2>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">{item.longDescription}</p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#0f172a]">Benefits</h3>
                    <ul className="mt-2.5 space-y-2">
                      {item.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-[13px] text-[#475569]">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff7028]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-[14px] font-semibold text-[#0f172a]">What it does</h3>
                    <ul className="mt-2.5 space-y-2">
                      {item.whatItDoes.map((w) => (
                        <li key={w} className="flex items-start gap-2 text-[13px] text-[#475569]">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3b82f6]" />
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {(item.triggers.length > 0 || item.actions.length > 0) && (
                  <div className="grid gap-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 md:grid-cols-2">
                    {item.triggers.length > 0 && (
                      <div>
                        <div className="text-[12px] font-semibold text-[#0f172a]">Available Triggers</div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.triggers.map((tr) => (
                            <Badge key={tr} tone="default">
                              {tr}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {item.actions.length > 0 && (
                      <div>
                        <div className="text-[12px] font-semibold text-[#0f172a]">Available Actions</div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.actions.map((ac) => (
                            <Badge key={ac} tone="good">
                              {ac}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="text-[14px] font-semibold text-[#0f172a]">Setup Steps</h3>
                  <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-[13px] text-[#475569]">
                    {item.setupSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {tab === 'config' && (
              <div className="space-y-6 rounded-b-xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                {/* Authentication / Credentials */}
                <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-5">
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#0f172a]">
                    <KeyRound size={16} className="text-[#ff7028]" /> Authentication & Credentials
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[#64748b]">{item.docs}</p>

                  {item.auth === 'oauth' ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] bg-white p-4">
                      <div>
                        <div className="text-[13px] font-semibold text-[#0f172a]">
                          {item.status === 'connected' ? `Connected as ${item.account}` : `${item.label} OAuth 2.0`}
                        </div>
                        <div className="text-[12px] text-[#64748b]">
                          {item.status === 'connected'
                            ? 'OAuth tokens are stored encrypted server-side.'
                            : 'Authorize GoFox via the official OAuth 2.0 consent screen.'}
                        </div>
                      </div>
                      <Button variant="primary" size="sm" disabled={!canManage} onClick={handleOAuthConnect}>
                        {item.status === 'connected' ? 'Reconnect OAuth' : `Connect with ${item.label}`}
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleConnectSubmit} className="mt-4 space-y-3">
                      <CredentialInputs
                        provider={item.provider}
                        keyHint={item.keyHint}
                        values={credFields}
                        onChange={(k, v) => setCredFields((prev) => ({ ...prev, [k]: v }))}
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <Button type="submit" variant="primary" size="sm" disabled={busy || !canManage}>
                          {busy ? 'Verifying...' : item.status === 'connected' ? 'Update & Re-verify' : 'Verify & Connect'}
                        </Button>
                      </div>
                    </form>
                  )}
                </div>

                {/* App-Specific Settings */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#0f172a]">
                        <Settings2 size={16} className="text-[#ff7028]" /> {item.label} Sync & Workflow Settings
                      </h2>
                      <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                        Configure how GoFox exchanges records and triggers events with {item.label}.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy || !canManage}
                      onClick={handleSaveConfig}
                    >
                      {busy ? 'Saving...' : 'Save Configuration'}
                    </Button>
                  </div>

                  {Object.keys(currentConfig).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#cbd5e1] p-5 text-[12.5px] text-[#64748b]">
                      This connector uses standard credential settings above. Add custom field mappings in the Field Mapping tab.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {Object.entries(currentConfig).map(([key, val]) => {
                        if (Array.isArray(val)) {
                          return (
                            <label key={key} className="block rounded-xl border border-[#e2e8f0] p-3.5">
                              <span className="text-[12px] font-semibold text-[#0f172a]">{humanizeKey(key)}</span>
                              <input
                                type="text"
                                value={val.join(', ')}
                                onChange={(e) =>
                                  setConfigDraft({
                                    ...currentConfig,
                                    [key]: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  })
                                }
                                className="mt-1.5 h-9 w-full rounded-lg border border-[#cbd5e1] px-2.5 text-[12.5px] outline-none focus:border-[#ff7028]"
                              />
                            </label>
                          )
                        }
                        if (typeof val === 'boolean') {
                          return (
                            <label
                              key={key}
                              className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e2e8f0] p-3.5 hover:bg-[#f8fafc]"
                            >
                              <span className="text-[13px] font-medium text-[#0f172a]">{humanizeKey(key)}</span>
                              <input
                                type="checkbox"
                                checked={val}
                                onChange={(e) =>
                                  setConfigDraft({
                                    ...currentConfig,
                                    [key]: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 accent-[#ff7028]"
                              />
                            </label>
                          )
                        }
                        const options = SELECT_OPTIONS[key]
                        if (options) {
                          return (
                            <label key={key} className="block rounded-xl border border-[#e2e8f0] p-3.5">
                              <span className="text-[12px] font-semibold text-[#0f172a]">{humanizeKey(key)}</span>
                              <select
                                value={String(val)}
                                onChange={(e) =>
                                  setConfigDraft({
                                    ...currentConfig,
                                    [key]: e.target.value,
                                  })
                                }
                                className="mt-1.5 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] outline-none focus:border-[#ff7028]"
                              >
                                {options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </label>
                          )
                        }
                        return (
                          <label key={key} className="block rounded-xl border border-[#e2e8f0] p-3.5">
                            <span className="text-[12px] font-semibold text-[#0f172a]">{humanizeKey(key)}</span>
                            <input
                              type="text"
                              value={String(val ?? '')}
                              onChange={(e) =>
                                setConfigDraft({
                                  ...currentConfig,
                                  [key]: e.target.value,
                                })
                              }
                              className="mt-1.5 h-9 w-full rounded-lg border border-[#cbd5e1] px-2.5 text-[12.5px] outline-none focus:border-[#ff7028]"
                            />
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'mapping' && (
              <div className="space-y-4 rounded-b-xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#0f172a]">
                      <ArrowLeftRight size={16} className="text-[#ff7028]" /> Field Mapping ({item.label} ↔ GoFox)
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                      Map {item.label} fields to GoFox CRM attributes and choose synchronization direction.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        setMappingDraft([
                          ...currentMappings,
                          { externalField: '', crmField: 'contact.email', direction: 'two_way' },
                        ])
                      }
                    >
                      <Plus size={13} /> Add Mapping
                    </Button>
                    <Button variant="primary" size="sm" disabled={busy || !canManage} onClick={handleSaveConfig}>
                      {busy ? 'Saving...' : 'Save Field Mappings'}
                    </Button>
                  </div>
                </div>

                {currentMappings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#cbd5e1] p-6 text-center text-[13px] text-[#64748b]">
                    No field mappings configured yet. Click &quot;Add Mapping&quot; to map external fields to GoFox CRM fields.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                        <tr>
                          <th className="px-4 py-2.5">{item.label} Field</th>
                          <th className="px-4 py-2.5">Direction</th>
                          <th className="px-4 py-2.5">GoFox CRM Field</th>
                          <th className="px-4 py-2.5 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f1f5f9]">
                        {currentMappings.map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                value={row.externalField}
                                placeholder="e.g. DisplayName"
                                onChange={(e) => {
                                  const next = [...currentMappings]
                                  next[idx] = { ...row, externalField: e.target.value }
                                  setMappingDraft(next)
                                }}
                                className="h-8 w-full rounded-md border border-[#cbd5e1] px-2.5 text-[12.5px] outline-none focus:border-[#ff7028]"
                              />
                            </td>
                            <td className="px-4 py-2.5">
                              <select
                                value={row.direction}
                                onChange={(e) => {
                                  const next = [...currentMappings]
                                  next[idx] = {
                                    ...row,
                                    direction: e.target.value as FieldMappingRule['direction'],
                                  }
                                  setMappingDraft(next)
                                }}
                                className="h-8 rounded-md border border-[#cbd5e1] bg-white px-2 text-[12.5px] outline-none focus:border-[#ff7028]"
                              >
                                <option value="two_way">Two-way</option>
                                <option value="to_crm">To GoFox</option>
                                <option value="to_external">To {item.label}</option>
                              </select>
                            </td>
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                value={row.crmField}
                                placeholder="e.g. company.name"
                                onChange={(e) => {
                                  const next = [...currentMappings]
                                  next[idx] = { ...row, crmField: e.target.value }
                                  setMappingDraft(next)
                                }}
                                className="h-8 w-full rounded-md border border-[#cbd5e1] px-2.5 text-[12.5px] outline-none focus:border-[#ff7028]"
                              />
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => setMappingDraft(currentMappings.filter((_, i) => i !== idx))}
                                className="rounded p-1 text-[#94a3b8] hover:bg-[#fef2f2] hover:text-[#dc2626]"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'logs' && (
              <div className="space-y-4 rounded-b-xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-[#0f172a]">{item.label} Activity Logs</h2>
                  <Button size="sm" onClick={() => reload()}>
                    <RefreshCw size={13} /> Refresh
                  </Button>
                </div>

                {logs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#cbd5e1] p-6 text-center text-[13px] text-[#64748b]">
                    No activity logs recorded for {item.label} yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#f1f5f9] rounded-xl border border-[#e2e8f0]">
                    {logs.map((l) => {
                      const failed = l.type.includes('failed')
                      return (
                        <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px]">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge tone={failed ? 'danger' : 'good'}>{l.type}</Badge>
                              <span className="truncate font-medium text-[#0f172a]">{l.summary}</span>
                            </div>
                            <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                              {l.actor ?? 'System'} · {formatDateTime(l.created_at)}
                            </div>
                          </div>
                          {failed && (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true)
                                try {
                                  await post(`/api/integrations/logs/${l.id}/retry`, {})
                                  toast('Retry succeeded.', 'good')
                                  reload()
                                } catch (err: any) {
                                  toast(err?.message ?? 'Retry failed.', 'bad')
                                } finally {
                                  setBusy(false)
                                }
                              }}
                            >
                              <RotateCcw size={12} /> Retry
                            </Button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function CredentialInputs({
  provider,
  keyHint,
  values,
  onChange,
}: {
  provider: string
  keyHint: string | null
  values: Record<string, string>
  onChange: (k: string, v: string) => void
}) {
  if (provider === 'slack') {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Incoming Webhook URL</span>
          <input
            type="url"
            value={values.webhook_url ?? ''}
            onChange={(e) => onChange('webhook_url', e.target.value)}
            placeholder="https://hooks.slack.com/services/..."
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Or Slack Bot Token</span>
          <input
            type="password"
            value={values.bot_token ?? ''}
            onChange={(e) => onChange('bot_token', e.target.value)}
            placeholder="xoxb-..."
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
      </div>
    )
  }

  if (provider === 'twilio') {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Account SID</span>
          <input
            type="text"
            value={values.account_sid ?? ''}
            onChange={(e) => onChange('account_sid', e.target.value)}
            placeholder="AC..."
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Auth Token</span>
          <input
            type="password"
            value={values.auth_token ?? ''}
            onChange={(e) => onChange('auth_token', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Sending Number</span>
          <input
            type="text"
            value={values.from_number ?? ''}
            onChange={(e) => onChange('from_number', e.target.value)}
            placeholder="+17274752141"
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
      </div>
    )
  }

  if (provider === 'whatsapp') {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Meta Access Token</span>
          <input
            type="password"
            value={values.token ?? ''}
            onChange={(e) => onChange('token', e.target.value)}
            placeholder="EAA..."
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">WABA / Phone ID</span>
          <input
            type="text"
            value={values.app_id ?? ''}
            onChange={(e) => onChange('app_id', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Business Display Name</span>
          <input
            type="text"
            value={values.business_name ?? ''}
            onChange={(e) => onChange('business_name', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
      </div>
    )
  }

  if (provider === 'smtp') {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">SMTP Host</span>
          <input
            type="text"
            value={values.smtp_server ?? ''}
            onChange={(e) => onChange('smtp_server', e.target.value)}
            placeholder="smtp.example.com"
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Port</span>
          <input
            type="text"
            value={values.smtp_port ?? '587'}
            onChange={(e) => onChange('smtp_port', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Username</span>
          <input
            type="text"
            value={values.username ?? ''}
            onChange={(e) => onChange('username', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Password</span>
          <input
            type="password"
            value={values.password ?? ''}
            onChange={(e) => onChange('password', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">From Email</span>
          <input
            type="email"
            value={values.from_email ?? ''}
            onChange={(e) => onChange('from_email', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">From Name</span>
          <input
            type="text"
            value={values.from_name ?? ''}
            onChange={(e) => onChange('from_name', e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
      </div>
    )
  }

  if (provider === 'razorpay' || provider === 'aircall') {
    const idLabel = provider === 'razorpay' ? 'Key ID' : 'API ID'
    const secLabel = provider === 'razorpay' ? 'Key Secret' : 'API Token'
    const idKey = provider === 'razorpay' ? 'key_id' : 'api_id'
    const secKey = provider === 'razorpay' ? 'key_secret' : 'api_token'
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">{idLabel}</span>
          <input
            type="text"
            value={values[idKey] ?? ''}
            onChange={(e) => onChange(idKey, e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">{secLabel}</span>
          <input
            type="password"
            value={values[secKey] ?? ''}
            onChange={(e) => onChange(secKey, e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
      </div>
    )
  }

  if (provider === 'shopify') {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Store Domain</span>
          <input
            type="text"
            value={values.shop_domain ?? ''}
            onChange={(e) => onChange('shop_domain', e.target.value)}
            placeholder="your-store.myshopify.com"
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-[#334155]">Admin API Access Token</span>
          <input
            type="password"
            value={values.access_token ?? ''}
            onChange={(e) => onChange('access_token', e.target.value)}
            placeholder="shpat_..."
            className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
          />
        </label>
      </div>
    )
  }

  const isWebhook = provider === 'zapier' || provider === 'make' || provider === 'n8n'
  return (
    <label className="block max-w-lg">
      <span className="text-[12px] font-medium text-[#334155]">
        {isWebhook ? 'Webhook Endpoint URL' : 'API Key / Access Token'}
      </span>
      <input
        type={isWebhook ? 'url' : 'password'}
        value={isWebhook ? (values.webhook_url ?? '') : (values.api_key ?? '')}
        onChange={(e) => onChange(isWebhook ? 'webhook_url' : 'api_key', e.target.value)}
        placeholder={keyHint ?? 'Enter credential...'}
        className="mt-1 h-9 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px]"
      />
    </label>
  )
}
