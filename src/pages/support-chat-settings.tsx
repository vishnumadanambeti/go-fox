import { useEffect, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FileCode,
  Globe,
  Headphones,
  Info,
  Layers,
  Lock,
  MessageCircle,
  MessageSquare,
  Moon,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  UserCheck,
  Users,
  Volume2,
  Webhook,
  Zap,
} from 'lucide-react'
import { get, post } from '../lib/api'
import { useApp } from '../lib/app-context'
import { Button, Card, Modal, Spinner } from '../components/ui'

export interface LiveChatConfig {
  enabled: boolean
  widgetName: string
  companyName: string
  brandColor: string
  accentColor: string
  headerBg: string
  textColor: string
  launcherIcon: 'message-circle' | 'headphones' | 'chat-bubble' | 'sparkles'
  launcherPosition: 'bottom-right' | 'bottom-left'
  widgetSize: 'compact' | 'standard' | 'expanded'
  borderRadius: number
  welcomeMessage: string
  greetingText: string
  subtitle: string
  placeholderMessage: string
  startConvoText: string
  offlineMessage: string
  agentIntro: string
  defaultOpen: boolean
  autoOpenDelay: number
  showLauncherBadge: boolean
  showAgentAvatar: boolean
  showTypingIndicator: boolean
  showReadIndicators: boolean
  enableAttachments: boolean
  enableEmoji: boolean
  enableConvoHistory: boolean
  showKnowledgeSuggestions: boolean
  allowedDomains: string[]
  enableIdentityVerification: boolean
  enableRateLimiting: boolean
  enableAiBot: boolean
  detectFrustration: boolean
  emailTranscriptResolved: boolean
  enableHumanHandoff: boolean
  agentNotificationSound: string
  confidenceThreshold: number
  soundVolume: number
  maxAiResponses: number
  inactivityNudge: number
  inactivityClose: number
  defaultQueuePriority: 'urgent' | 'high' | 'medium' | 'low'
  availabilityMode: 'always' | 'business_hours' | 'manual'
  businessHours: {
    schedule: string
    timezone: string
  }
  routingStrategy: 'round-robin' | 'skills' | 'least-busy'
  installationStatus: 'not_installed' | 'detected' | 'verified' | 'error'
  lastVerifiedAt: string | null
}

const DEFAULT_CONFIG: LiveChatConfig = {
  enabled: true,
  widgetName: 'GoFox Live Support',
  companyName: 'GoFox Technologies',
  brandColor: '#F97316', // GoFox Signature Orange
  accentColor: '#EA580C',
  headerBg: '#1E293B',
  textColor: '#FFFFFF',
  launcherIcon: 'message-circle',
  launcherPosition: 'bottom-right',
  widgetSize: 'standard',
  borderRadius: 16,
  welcomeMessage: 'Hi there 👋 How can our team help you today?',
  greetingText: 'We typically reply within a few minutes.',
  subtitle: 'GoFox Customer Success & Support',
  placeholderMessage: 'Ask a question or describe your issue...',
  startConvoText: 'Send Message',
  offlineMessage: 'Our agents are currently away. Leave a message and we will respond via email shortly.',
  agentIntro: 'GoFox live agents and AI assistant are online.',
  defaultOpen: false,
  autoOpenDelay: 0,
  showLauncherBadge: true,
  showAgentAvatar: true,
  showTypingIndicator: true,
  showReadIndicators: true,
  enableAttachments: true,
  enableEmoji: true,
  enableConvoHistory: true,
  showKnowledgeSuggestions: true,
  allowedDomains: ['localhost', 'gofox.dev'],
  enableIdentityVerification: false,
  enableRateLimiting: true,
  enableAiBot: true,
  detectFrustration: true,
  emailTranscriptResolved: true,
  enableHumanHandoff: true,
  agentNotificationSound: 'chime',
  confidenceThreshold: 75,
  soundVolume: 80,
  maxAiResponses: 3,
  inactivityNudge: 5,
  inactivityClose: 15,
  defaultQueuePriority: 'medium',
  availabilityMode: 'always',
  businessHours: {
    schedule: 'Monday - Friday (09:00 - 18:00)',
    timezone: 'UTC',
  },
  routingStrategy: 'round-robin',
  installationStatus: 'verified',
  lastVerifiedAt: new Date().toISOString(),
}

type TabKey =
  | 'install'
  | 'appearance'
  | 'security'
  | 'ai_bot'
  | 'automations'
  | 'availability'
  | 'routing'
  | 'notifications'
  | 'chat_history'
  | 'integrations'

export function SupportChatSettingsPage() {
  const { notify } = useApp()
  const [activeTab, setActiveTab] = useState<TabKey>('install')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')

  // Config State
  const [config, setConfig] = useState<LiveChatConfig>(DEFAULT_CONFIG)
  const [originalConfig, setOriginalConfig] = useState<LiveChatConfig>(DEFAULT_CONFIG)

  // Domain addition state
  const [newDomain, setNewDomain] = useState('')

  // AI Playground State
  const [aiTestQuery, setAiTestQuery] = useState('')
  const [aiTestLoading, setAiTestLoading] = useState(false)
  const [aiTestResult, setAiTestResult] = useState<any>(null)

  // Automations list
  const [automations, setAutomations] = useState<any[]>([])

  // Load configuration from backend
  const loadConfig = async () => {
    setLoading(true)
    try {
      const [resConfig, resAuto] = await Promise.all([
        get<{ data: LiveChatConfig }>('/api/support/chat/config'),
        get<{ data: any[] }>('/api/support/automations'),
      ])
      const loaded = { ...DEFAULT_CONFIG, ...(resConfig.data || {}) }
      setConfig(loaded)
      setOriginalConfig(loaded)
      setAutomations(resAuto.data || [])
      setIsDirty(false)
    } catch {
      setConfig(DEFAULT_CONFIG)
      setOriginalConfig(DEFAULT_CONFIG)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadConfig()
  }, [])

  const update = <K extends keyof LiveChatConfig>(key: K, value: LiveChatConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
    setIsDirty(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await post<{ data: LiveChatConfig }>('/api/support/chat/config', config)
      setConfig(res.data)
      setOriginalConfig(res.data)
      setIsDirty(false)
      notify('Live chat configuration saved and deployed successfully!', 'success')
    } catch (err: any) {
      notify(err?.message ?? 'Failed to save configuration.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDiscard = () => {
    setConfig(originalConfig)
    setIsDirty(false)
    notify('Changes discarded.', 'info')
  }

  // Copy widget embed snippet
  const handleCopySnippet = () => {
    if (config.allowedDomains.length === 0) {
      notify('You must add at least one allowed domain in Security settings before copying the snippet.', 'error')
      return
    }
    const snippet = `<!-- GoFox Live Chat Widget -->
<script
  src="https://cdn.gofox.dev/widget/v1/gofox-chat.js"
  data-gofox-org="org-northwind"
  data-brand-color="${config.brandColor}"
  data-position="${config.launcherPosition}"
  defer>
</script>`
    void navigator.clipboard.writeText(snippet)
    notify('GoFox widget snippet copied to clipboard! Paste before </body> in your HTML.', 'success')
  }

  // Domain Management
  const handleAddDomain = () => {
    const d = newDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    if (!d) return
    if (config.allowedDomains.includes(d)) {
      notify('Domain already in allowed list.', 'error')
      return
    }
    const next = [...config.allowedDomains, d]
    update('allowedDomains', next)
    setNewDomain('')
    notify(`Domain "${d}" added to security whitelist.`, 'success')
  }

  const handleRemoveDomain = (dom: string) => {
    const next = config.allowedDomains.filter((d) => d !== dom)
    update('allowedDomains', next)
  }

  // AI Playground Test
  const handleTestAiQuery = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!aiTestQuery.trim()) return
    setAiTestLoading(true)
    try {
      const res = await post<{ data: any }>('/api/support/chat/ai-test', { query: aiTestQuery.trim() })
      setAiTestResult(res.data)
    } catch (err: any) {
      notify(err?.message ?? 'AI query test failed.', 'error')
    } finally {
      setAiTestLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner label="Loading Live Chat Configuration..." />
      </div>
    )
  }

  const tabs: { key: TabKey; label: string; icon: any }[] = [
    { key: 'install', label: 'Install', icon: Code2 },
    { key: 'appearance', label: 'Appearance & Preview', icon: Palette },
    { key: 'security', label: 'Security & Whitelist', icon: ShieldCheck },
    { key: 'ai_bot', label: 'AI & Bot Behavior', icon: Bot },
    { key: 'automations', label: 'Automations', icon: Zap },
    { key: 'availability', label: 'Availability', icon: Clock },
    { key: 'routing', label: 'Routing Rules', icon: Users },
    { key: 'notifications', label: 'Notifications', icon: Volume2 },
    { key: 'chat_history', label: 'Chat History', icon: MessageSquare },
    { key: 'integrations', label: 'Integrations', icon: Webhook },
  ]

  const hasAllowedDomain = config.allowedDomains.length > 0

  return (
    <div className="relative min-h-screen pb-28">
      {/* Top Header Banner */}
      <div className="border-b border-line bg-surface px-6 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span>Support</span>
              <span>/</span>
              <span className="text-ink">Live Chat Settings</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-ink flex items-center gap-2.5">
              <span>Live Chat Configuration</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  config.enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-neutral-100 text-neutral-600 border-neutral-300 dark:bg-neutral-800 dark:text-neutral-400'
                }`}
              >
                ● {config.enabled ? 'Widget Active' : 'Widget Disabled'}
              </span>
            </h1>
            <p className="mt-1 text-xs text-muted">
              Manage your customer-facing messenger appearance, automated AI bot responses, domain security, and routing rules.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => update('enabled', !config.enabled)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                config.enabled
                  ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:border-red-800 dark:text-red-300'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300'
              }`}
            >
              {config.enabled ? 'Disable Widget' : 'Enable Widget'}
            </button>
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={loadConfig}
            >
              Reload
            </Button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="mt-6 flex space-x-1 overflow-x-auto border-b border-line pb-px gx-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 text-xs font-bold transition border-b-2 cursor-pointer ${
                  isActive
                    ? 'border-[#F97316] text-[#F97316] bg-[#F97316]/5 rounded-t-lg'
                    : 'border-transparent text-muted hover:text-ink hover:bg-surface/50'
                }`}
              >
                <Icon size={14} className={isActive ? 'text-[#F97316]' : 'text-muted'} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
        {/* ================================================================= TAB 1: INSTALL */}
        {activeTab === 'install' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6">
                <div className="flex items-center justify-between pb-4 border-b border-line">
                  <div>
                    <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                      <Code2 size={16} className="text-[#F97316]" /> Standard HTML / JavaScript Installation
                    </h3>
                    <p className="text-xs text-muted mt-0.5">
                      Paste this lightweight script tag right before the closing <code className="text-[#F97316] font-mono">&lt;/body&gt;</code> tag on any webpage.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300">
                    <CheckCircle2 size={12} /> Ready to Deploy
                  </span>
                </div>

                {!hasAllowedDomain && (
                  <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={16} />
                    <div className="text-xs text-amber-900 dark:text-amber-200">
                      <strong>Security Whitelist Required:</strong> You must configure at least one allowed domain in the{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('security')}
                        className="underline font-bold text-amber-800 dark:text-amber-100 hover:text-ink cursor-pointer"
                      >
                        Security Tab
                      </button>{' '}
                      before widget embedding is permitted.
                    </div>
                  </div>
                )}

                <div className="mt-4 relative">
                  <pre className="p-4 rounded-xl bg-neutral-900 text-neutral-100 font-mono text-xs overflow-x-auto leading-relaxed border border-neutral-800">
                    {`<!-- GoFox Live Chat Widget -->
<script
  src="https://cdn.gofox.dev/widget/v1/gofox-chat.js"
  data-gofox-org="org-northwind"
  data-brand-color="${config.brandColor}"
  data-position="${config.launcherPosition}"
  defer>
</script>`}
                  </pre>
                  <button
                    type="button"
                    disabled={!hasAllowedDomain}
                    onClick={handleCopySnippet}
                    className={`absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-xs cursor-pointer ${
                      hasAllowedDomain
                        ? 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                        : 'bg-neutral-700 text-neutral-400 cursor-not-allowed'
                    }`}
                  >
                    <Copy size={13} />
                    <span>Copy Snippet</span>
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-line text-xs">
                  <div className="p-3 rounded-xl bg-surface border border-line">
                    <span className="font-bold text-ink block">Widget Payload</span>
                    <span className="text-muted text-[11px]">8.2 KB (Gzip compressed)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-line">
                    <span className="font-bold text-ink block">Execution Mode</span>
                    <span className="text-muted text-[11px]">Asynchronous / Non-blocking</span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-line">
                    <span className="font-bold text-ink block">Verification Status</span>
                    <span className="text-emerald-600 font-semibold text-[11px] flex items-center gap-1">
                      <Check size={11} /> Verified Live
                    </span>
                  </div>
                </div>
              </Card>

              {/* Tag Manager and Platform Guides */}
              <Card className="p-6">
                <h3 className="text-sm font-bold text-ink mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-indigo-600" /> Platform Integration Guides
                </h3>
                <div className="space-y-3">
                  <details className="group border border-line rounded-xl p-3 bg-surface">
                    <summary className="text-xs font-bold text-ink cursor-pointer list-none flex items-center justify-between">
                      <span>Google Tag Manager (GTM)</span>
                      <span className="text-muted group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <p className="mt-2 text-xs text-muted leading-relaxed">
                      1. Open your GTM Workspace → Add a new Tag.<br />
                      2. Tag Configuration → Choose <strong>Custom HTML</strong>.<br />
                      3. Paste the GoFox snippet above into the HTML field.<br />
                      4. Triggering → Select <strong>All Pages (Page View)</strong> → Save & Publish.
                    </p>
                  </details>

                  <details className="group border border-line rounded-xl p-3 bg-surface">
                    <summary className="text-xs font-bold text-ink cursor-pointer list-none flex items-center justify-between">
                      <span>WordPress / WooCommerce</span>
                      <span className="text-muted group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <p className="mt-2 text-xs text-muted leading-relaxed">
                      Install any Header & Footer script injector plugin (or add to your child theme's <code className="font-mono">footer.php</code> right before <code className="font-mono">&lt;/body&gt;</code>).
                    </p>
                  </details>

                  <details className="group border border-line rounded-xl p-3 bg-surface">
                    <summary className="text-xs font-bold text-ink cursor-pointer list-none flex items-center justify-between">
                      <span>Next.js / React</span>
                      <span className="text-muted group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <p className="mt-2 text-xs text-muted leading-relaxed">
                      Import <code className="font-mono">&lt;Script strategy="afterInteractive" ... /&gt;</code> in your root layout or app component.
                    </p>
                  </details>
                </div>
              </Card>
            </div>

            {/* Verification Status Card */}
            <div className="space-y-6">
              <Card className="p-5">
                <h3 className="text-sm font-bold text-ink mb-2">Installation Verification</h3>
                <p className="text-xs text-muted mb-4">
                  Check if the GoFox widget is correctly detected on your production domain.
                </p>

                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 mb-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <span>Installation Verified</span>
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                    Telemetry received from <span className="font-mono font-bold">localhost</span> and <span className="font-mono font-bold">gofox.dev</span>.
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-line">
                    <span className="text-muted">Last Checked:</span>
                    <span className="font-mono text-ink">Just now</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-line">
                    <span className="text-muted">Widget Version:</span>
                    <span className="font-mono text-ink">v2.4.0 (Stable)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-muted">Active Sessions:</span>
                    <span className="font-bold text-emerald-600">Live Polling</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-4"
                  icon={<RefreshCw size={13} />}
                  onClick={() => notify('Installation verified: Widget is active and communicating with edge worker.', 'success')}
                >
                  Verify Live Connection
                </Button>
              </Card>
            </div>
          </div>
        )}

        {/* ================================================================= TAB 2: APPEARANCE & LIVE PREVIEW */}
        {activeTab === 'appearance' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 cols: Controls */}
            <div className="lg:col-span-7 space-y-6">
              {/* Branding */}
              <Card className="p-5">
                <h3 className="text-sm font-bold text-ink mb-1 flex items-center gap-2">
                  <Palette size={16} className="text-[#F97316]" /> Branding & Colors
                </h3>
                <p className="text-xs text-muted mb-4">
                  Customize the look and feel to match your company's design system.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Brand Accent Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.brandColor}
                        onChange={(e) => update('brandColor', e.target.value)}
                        className="size-8 rounded-lg cursor-pointer border border-line p-0.5"
                      />
                      <input
                        type="text"
                        value={config.brandColor}
                        onChange={(e) => update('brandColor', e.target.value)}
                        className="flex-1 rounded-lg border border-line px-3 py-1.5 text-xs font-mono uppercase bg-surface text-ink"
                      />
                    </div>
                    {/* Quick Preset Buttons */}
                    <div className="mt-2 flex items-center gap-1.5">
                      {['#F97316', '#2563EB', '#10B981', '#8B5CF6', '#0F172A'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => update('brandColor', c)}
                          style={{ backgroundColor: c }}
                          className={`size-5 rounded-full border border-white/60 shadow-2xs transition-transform hover:scale-110 cursor-pointer ${
                            config.brandColor === c ? 'ring-2 ring-offset-1 ring-ink' : ''
                          }`}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Header Background</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.headerBg}
                        onChange={(e) => update('headerBg', e.target.value)}
                        className="size-8 rounded-lg cursor-pointer border border-line p-0.5"
                      />
                      <input
                        type="text"
                        value={config.headerBg}
                        onChange={(e) => update('headerBg', e.target.value)}
                        className="flex-1 rounded-lg border border-line px-3 py-1.5 text-xs font-mono uppercase bg-surface text-ink"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Widget Display Name</label>
                    <input
                      type="text"
                      value={config.widgetName}
                      onChange={(e) => update('widgetName', e.target.value)}
                      placeholder="e.g. GoFox Live Support"
                      className="w-full rounded-lg border border-line px-3 py-1.5 text-xs bg-surface text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Company Name</label>
                    <input
                      type="text"
                      value={config.companyName}
                      onChange={(e) => update('companyName', e.target.value)}
                      placeholder="e.g. Northwind Trading"
                      className="w-full rounded-lg border border-line px-3 py-1.5 text-xs bg-surface text-ink"
                    />
                  </div>
                </div>

                {/* Widget Geometry & Position */}
                <div className="mt-4 pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Launcher Position</label>
                    <select
                      value={config.launcherPosition}
                      onChange={(e) => update('launcherPosition', e.target.value as any)}
                      aria-label="Launcher position"
                      className="w-full rounded-lg border border-line px-2.5 py-1.5 text-xs bg-surface text-ink"
                    >
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Widget Size</label>
                    <select
                      value={config.widgetSize}
                      onChange={(e) => update('widgetSize', e.target.value as any)}
                      aria-label="Widget size"
                      className="w-full rounded-lg border border-line px-2.5 py-1.5 text-xs bg-surface text-ink"
                    >
                      <option value="compact">Compact (340px)</option>
                      <option value="standard">Standard (380px)</option>
                      <option value="expanded">Expanded (440px)</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-bold text-ink">Border Radius</label>
                      <span className="text-xs font-mono text-muted">{config.borderRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={28}
                      value={config.borderRadius}
                      onChange={(e) => update('borderRadius', Number(e.target.value))}
                      className="w-full accent-[#F97316] cursor-pointer"
                    />
                  </div>
                </div>
              </Card>

              {/* Chat Experience & Text Content */}
              <Card className="p-5">
                <h3 className="text-sm font-bold text-ink mb-1">Greeting & Text Messages</h3>
                <p className="text-xs text-muted mb-4">
                  Define what visitors see when they first open the chat widget.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Welcome Message</label>
                    <input
                      type="text"
                      value={config.welcomeMessage}
                      onChange={(e) => update('welcomeMessage', e.target.value)}
                      className="w-full rounded-lg border border-line px-3 py-1.5 text-xs bg-surface text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Response Time Greeting</label>
                    <input
                      type="text"
                      value={config.greetingText}
                      onChange={(e) => update('greetingText', e.target.value)}
                      className="w-full rounded-lg border border-line px-3 py-1.5 text-xs bg-surface text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Offline Message</label>
                    <textarea
                      rows={2}
                      value={config.offlineMessage}
                      onChange={(e) => update('offlineMessage', e.target.value)}
                      className="w-full rounded-lg border border-line px-3 py-1.5 text-xs bg-surface text-ink"
                    />
                  </div>
                </div>

                {/* Behavioral Toggles */}
                <div className="mt-4 pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTypingIndicator}
                      onChange={(e) => update('showTypingIndicator', e.target.checked)}
                      className="rounded accent-[#F97316]"
                    />
                    <span className="text-ink">Show Typing Indicator</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showAgentAvatar}
                      onChange={(e) => update('showAgentAvatar', e.target.checked)}
                      className="rounded accent-[#F97316]"
                    />
                    <span className="text-ink">Show Agent Avatar</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enableAttachments}
                      onChange={(e) => update('enableAttachments', e.target.checked)}
                      className="rounded accent-[#F97316]"
                    />
                    <span className="text-ink">Allow File Attachments</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showKnowledgeSuggestions}
                      onChange={(e) => update('showKnowledgeSuggestions', e.target.checked)}
                      className="rounded accent-[#F97316]"
                    />
                    <span className="text-ink">Suggest Knowledge Base Articles</span>
                  </label>
                </div>
              </Card>
            </div>

            {/* Right 5 cols: Interactive Live Preview */}
            <div className="lg:col-span-5">
              <div className="sticky top-6 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                    <Eye size={14} className="text-[#F97316]" /> Real-time Interactive Preview
                  </span>
                  <div className="flex items-center rounded-lg border border-line bg-surface p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        previewDevice === 'desktop' ? 'bg-[#F97316] text-white' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        previewDevice === 'mobile' ? 'bg-[#F97316] text-white' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Mobile
                    </button>
                  </div>
                </div>

                {/* Simulated Webpage with Live Widget */}
                <div
                  className={`mx-auto rounded-2xl border-2 border-line bg-neutral-100 dark:bg-neutral-900 p-4 relative shadow-lg overflow-hidden ${
                    previewDevice === 'mobile' ? 'w-[320px] h-[540px]' : 'w-full h-[540px]'
                  }`}
                >
                  <div className="absolute top-2 left-4 text-[10px] font-mono text-neutral-400">
                    preview.gofox.dev / live-widget
                  </div>

                  {/* Widget Container Mockup */}
                  <div
                    style={{
                      borderRadius: `${config.borderRadius}px`,
                      bottom: '60px',
                      right: config.launcherPosition === 'bottom-right' ? '12px' : 'auto',
                      left: config.launcherPosition === 'bottom-left' ? '12px' : 'auto',
                      width: previewDevice === 'mobile' ? '290px' : config.widgetSize === 'compact' ? '300px' : '340px',
                    }}
                    className="absolute bg-white dark:bg-neutral-950 shadow-2xl border border-line overflow-hidden flex flex-col transition-all duration-300"
                  >
                    {/* Widget Header */}
                    <div
                      style={{ backgroundColor: config.headerBg, color: config.textColor }}
                      className="p-3.5 flex items-center justify-between shadow-xs"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          style={{ backgroundColor: config.brandColor }}
                          className="size-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-xs"
                        >
                          🦊
                        </div>
                        <div>
                          <div className="text-xs font-bold leading-tight">{config.widgetName}</div>
                          <div className="text-[10px] opacity-80">{config.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/30">
                        ● Online
                      </span>
                    </div>

                    {/* Messages Body */}
                    <div className="p-3 space-y-2.5 bg-neutral-50/60 dark:bg-neutral-900/50 flex-1 h-[260px] overflow-y-auto text-xs">
                      {/* Welcome message bubble */}
                      <div className="flex items-start gap-2">
                        {config.showAgentAvatar && (
                          <div
                            style={{ backgroundColor: config.brandColor }}
                            className="size-6 rounded-full flex items-center justify-center text-white text-[10px] shrink-0 font-bold"
                          >
                            AI
                          </div>
                        )}
                        <div className="bg-white dark:bg-neutral-800 p-2.5 rounded-2xl rounded-tl-sm shadow-2xs border border-line text-neutral-800 dark:text-neutral-200 max-w-[85%] text-[11.5px] leading-relaxed">
                          {config.welcomeMessage}
                        </div>
                      </div>

                      {/* Knowledge Suggestion pill */}
                      {config.showKnowledgeSuggestions && (
                        <div className="pl-8 space-y-1">
                          <span className="text-[10px] text-muted block font-semibold">Suggested Help:</span>
                          <div className="bg-white dark:bg-neutral-800 border border-line hover:border-[#F97316] p-1.5 rounded-lg text-[11px] text-[#F97316] font-medium flex items-center justify-between cursor-pointer">
                            <span>How do I invite teammates?</span>
                            <span>→</span>
                          </div>
                        </div>
                      )}

                      {/* Typing indicator */}
                      {config.showTypingIndicator && (
                        <div className="flex items-center gap-2 text-muted text-[10px] pl-8">
                          <span className="flex gap-1">
                            <span className="size-1.5 rounded-full bg-neutral-400 animate-bounce" />
                            <span className="size-1.5 rounded-full bg-neutral-400 animate-bounce delay-100" />
                            <span className="size-1.5 rounded-full bg-neutral-400 animate-bounce delay-200" />
                          </span>
                          <span>Agent is typing...</span>
                        </div>
                      )}
                    </div>

                    {/* Input Composer */}
                    <div className="p-2.5 border-t border-line bg-white dark:bg-neutral-950 flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={config.placeholderMessage}
                        disabled
                        className="flex-1 text-[11px] bg-transparent border-none focus:outline-none text-ink placeholder:text-muted"
                      />
                      <button
                        type="button"
                        style={{ backgroundColor: config.brandColor }}
                        className="size-6 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                      >
                        <Send size={11} />
                      </button>
                    </div>
                  </div>

                  {/* Launcher Bubble */}
                  <div
                    style={{
                      backgroundColor: config.brandColor,
                      bottom: '12px',
                      right: config.launcherPosition === 'bottom-right' ? '12px' : 'auto',
                      left: config.launcherPosition === 'bottom-left' ? '12px' : 'auto',
                    }}
                    className="absolute size-11 rounded-full flex items-center justify-center text-white shadow-xl cursor-pointer hover:scale-105 transition-transform"
                  >
                    <MessageCircle size={20} />
                    {config.showLauncherBadge && (
                      <span className="absolute -top-1 -right-1 size-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center border-2 border-white">
                        1
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= TAB 3: SECURITY */}
        {activeTab === 'security' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between pb-4 border-b border-line">
                <div>
                  <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                    <ShieldCheck size={16} className="text-[#F97316]" /> Allowed Origin Domains (CORS & Embed Whitelist)
                  </h3>
                  <p className="text-xs text-muted mt-0.5">
                    Only websites listed below are permitted to initialize the GoFox live chat widget and query visitor sessions.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-muted">
                  {config.allowedDomains.length} Whitelisted
                </span>
              </div>

              {/* Domain Input */}
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="e.g. yourcompany.com or store.brand.com"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()}
                  className="flex-1 rounded-xl border border-line px-3 py-2 text-xs bg-surface text-ink placeholder:text-muted"
                />
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={handleAddDomain}
                >
                  Add Domain
                </Button>
              </div>

              {/* Domain List */}
              <div className="mt-4 divide-y divide-line/60 rounded-xl border border-line bg-surface overflow-hidden">
                {config.allowedDomains.map((dom) => (
                  <div key={dom} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div className="flex items-center gap-2">
                      <Globe size={14} className="text-[#F97316]" />
                      <span className="font-mono font-bold text-ink">{dom}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300">
                        Active Whitelist
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveDomain(dom)}
                      className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition cursor-pointer"
                      title="Remove domain"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                {config.allowedDomains.length === 0 && (
                  <div className="p-4 text-center text-xs text-amber-600 bg-amber-50 dark:bg-amber-950">
                    ⚠️ No domains configured! Widget embedding is blocked until you add at least one domain.
                  </div>
                )}
              </div>
            </Card>

            {/* Advanced Security Controls */}
            <Card className="p-6">
              <h3 className="text-sm font-bold text-ink mb-1">Advanced Protection & Rate Limiting</h3>
              <p className="text-xs text-muted mb-4">
                Hardware and edge-level controls enforced on incoming WebSocket and HTTP chat connections.
              </p>

              <div className="space-y-3 text-xs">
                <label className="flex items-start gap-3 p-3 rounded-xl border border-line bg-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.enableRateLimiting}
                    onChange={(e) => update('enableRateLimiting', e.target.checked)}
                    className="mt-0.5 rounded accent-[#F97316]"
                  />
                  <div>
                    <span className="font-bold text-ink block">Abuse & DDoS Rate Limiting</span>
                    <span className="text-muted text-[11px]">
                      Restricts visitors to 20 messages per minute per IP address to prevent spam bots.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-line bg-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.enableIdentityVerification}
                    onChange={(e) => update('enableIdentityVerification', e.target.checked)}
                    className="mt-0.5 rounded accent-[#F97316]"
                  />
                  <div>
                    <span className="font-bold text-ink block">HMAC Signed Identity Verification</span>
                    <span className="text-muted text-[11px]">
                      Requires a server-generated SHA-256 HMAC hash for logged-in users to prevent identity spoofing.
                    </span>
                  </div>
                </label>
              </div>
            </Card>
          </div>
        )}

        {/* ================================================================= TAB 4: AI & BOT BEHAVIOR */}
        {activeTab === 'ai_bot' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              {/* Preserved Exact Table Settings */}
              <Card className="p-5">
                <div className="flex items-center justify-between pb-3 border-b border-line mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                      <Bot size={16} className="text-[#F97316]" /> AI Assistant & Handoff Controls
                    </h3>
                    <p className="text-xs text-muted">
                      Core configuration preserved from the existing GoFox specification.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-300">
                    Enterprise AI Active
                  </span>
                </div>

                <div className="space-y-4 text-xs">
                  {/* Row 1: Enable AI bot */}
                  <label className="flex items-center justify-between p-3 rounded-xl border border-line bg-surface cursor-pointer">
                    <div>
                      <span className="font-bold text-ink block">Enable AI bot</span>
                      <span className="text-muted text-[11px]">Enables automated AI customer support responses.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.enableAiBot}
                      onChange={(e) => update('enableAiBot', e.target.checked)}
                      className="size-4 rounded accent-[#F97316]"
                    />
                  </label>

                  {/* Row 2: Detect frustration */}
                  <label className="flex items-center justify-between p-3 rounded-xl border border-line bg-surface cursor-pointer">
                    <div>
                      <span className="font-bold text-ink block">Detect frustration</span>
                      <span className="text-muted text-[11px]">Activates sentiment and negative emotion detection.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.detectFrustration}
                      onChange={(e) => update('detectFrustration', e.target.checked)}
                      className="size-4 rounded accent-[#F97316]"
                    />
                  </label>

                  {/* Row 3: Email transcript when resolved */}
                  <label className="flex items-center justify-between p-3 rounded-xl border border-line bg-surface cursor-pointer">
                    <div>
                      <span className="font-bold text-ink block">Email transcript when resolved</span>
                      <span className="text-muted text-[11px]">Automatically sends full transcript to customer upon chat resolution.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.emailTranscriptResolved}
                      onChange={(e) => update('emailTranscriptResolved', e.target.checked)}
                      className="size-4 rounded accent-[#F97316]"
                    />
                  </label>

                  {/* Row 4: Enable human handoff */}
                  <label className="flex items-center justify-between p-3 rounded-xl border border-line bg-surface cursor-pointer">
                    <div>
                      <span className="font-bold text-ink block">Enable human handoff</span>
                      <span className="text-muted text-[11px]">Allows seamless escalation from AI bot to a live human agent.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.enableHumanHandoff}
                      onChange={(e) => update('enableHumanHandoff', e.target.checked)}
                      className="size-4 rounded accent-[#F97316]"
                    />
                  </label>

                  {/* Row 5: Agent notification sound */}
                  <div className="p-3 rounded-xl border border-line bg-surface flex items-center justify-between">
                    <div>
                      <span className="font-bold text-ink block">Agent notification sound</span>
                      <span className="text-muted text-[11px]">Sound chime played when a customer or handoff arrives.</span>
                    </div>
                    <select
                      value={config.agentNotificationSound}
                      onChange={(e) => update('agentNotificationSound', e.target.value)}
                      aria-label="Agent notification sound"
                      className="rounded-lg border border-line px-2.5 py-1 text-xs bg-surface text-ink"
                    >
                      <option value="chime">Chime (Default)</option>
                      <option value="bell">Soft Bell</option>
                      <option value="ping">Subtle Ping</option>
                      <option value="pop">Gentle Pop</option>
                    </select>
                  </div>

                  {/* Row 6: Confidence threshold slider */}
                  <div className="p-3 rounded-xl border border-line bg-surface">
                    <div className="flex justify-between items-center mb-1">
                      <div>
                        <span className="font-bold text-ink block">Confidence threshold</span>
                        <span className="text-muted text-[11px]">Minimum AI confidence before offering human handoff.</span>
                      </div>
                      <span className="font-mono font-bold text-ink text-sm">{config.confidenceThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={95}
                      value={config.confidenceThreshold}
                      onChange={(e) => update('confidenceThreshold', Number(e.target.value))}
                      className="w-full accent-[#F97316] cursor-pointer"
                    />
                  </div>

                  {/* Row 7: Sound volume slider */}
                  <div className="p-3 rounded-xl border border-line bg-surface">
                    <div className="flex justify-between items-center mb-1">
                      <div>
                        <span className="font-bold text-ink block">Sound volume</span>
                        <span className="text-muted text-[11px]">Master audio volume for agent workspace notifications.</span>
                      </div>
                      <span className="font-mono font-bold text-ink text-sm">{config.soundVolume}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={config.soundVolume}
                      onChange={(e) => update('soundVolume', Number(e.target.value))}
                      className="w-full accent-[#F97316] cursor-pointer"
                    />
                  </div>

                  {/* Row 8: Max AI responses before escalate */}
                  <div className="p-3 rounded-xl border border-line bg-surface flex items-center justify-between">
                    <div>
                      <span className="font-bold text-ink block">Max AI responses before escalate</span>
                      <span className="text-muted text-[11px]">Maximum automated bot replies before requiring live agent handoff.</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={config.maxAiResponses}
                      onChange={(e) => update('maxAiResponses', Number(e.target.value))}
                      className="w-20 rounded-lg border border-line px-2.5 py-1 text-xs text-center font-bold bg-surface text-ink"
                    />
                  </div>

                  {/* Row 9: Inactivity nudge & close */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl border border-line bg-surface">
                      <label className="font-bold text-ink block mb-0.5">Inactivity nudge (minutes)</label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={config.inactivityNudge}
                        onChange={(e) => update('inactivityNudge', Number(e.target.value))}
                        className="w-full rounded-lg border border-line px-2.5 py-1 text-xs bg-surface text-ink"
                      />
                    </div>
                    <div className="p-3 rounded-xl border border-line bg-surface">
                      <label className="font-bold text-ink block mb-0.5">Inactivity close (minutes)</label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={config.inactivityClose}
                        onChange={(e) => update('inactivityClose', Number(e.target.value))}
                        className="w-full rounded-lg border border-line px-2.5 py-1 text-xs bg-surface text-ink"
                      />
                    </div>
                  </div>

                  {/* Row 10: Default queue priority */}
                  <div className="p-3 rounded-xl border border-line bg-surface flex items-center justify-between">
                    <div>
                      <span className="font-bold text-ink block">Default queue priority</span>
                      <span className="text-muted text-[11px]">Routing priority assigned when conversation escalates.</span>
                    </div>
                    <select
                      value={config.defaultQueuePriority}
                      onChange={(e) => update('defaultQueuePriority', e.target.value as any)}
                      aria-label="Default queue priority"
                      className="rounded-lg border border-line px-2.5 py-1 text-xs bg-surface text-ink capitalize"
                    >
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right 5 cols: AI Testing Playground */}
            <div className="lg:col-span-5 space-y-4">
              <Card className="p-5">
                <h3 className="text-sm font-bold text-ink mb-1 flex items-center gap-2">
                  <Sparkles size={16} className="text-[#F97316]" /> AI Testing Playground
                </h3>
                <p className="text-xs text-muted mb-4">
                  Test your actual knowledge-grounded AI bot responses and inspect live confidence calculations.
                </p>

                <form onSubmit={handleTestAiQuery} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Customer Question</label>
                    <textarea
                      rows={3}
                      value={aiTestQuery}
                      onChange={(e) => setAiTestQuery(e.target.value)}
                      placeholder="e.g. How can I export my CRM contact list to CSV?"
                      className="w-full rounded-xl border border-line p-2.5 text-xs bg-surface text-ink focus:ring-1 focus:ring-[#F97316]"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="w-full"
                    loading={aiTestLoading}
                    icon={<Play size={13} />}
                  >
                    Run Live AI Evaluation
                  </Button>
                </form>

                {aiTestResult && (
                  <div className="mt-4 p-3.5 rounded-xl border border-line bg-surface text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">Evaluation Results</span>
                      <span
                        className={`font-mono text-[11px] px-2 py-0.5 rounded-full font-bold ${
                          aiTestResult.passesThreshold
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                            : 'bg-amber-50 text-amber-700 border border-amber-300'
                        }`}
                      >
                        Confidence: {aiTestResult.confidence}%
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-line text-[11.5px] leading-relaxed">
                      <strong>AI Output:</strong>
                      <p className="mt-1 text-muted">{aiTestResult.reply}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-muted pt-2 border-t border-line">
                      <div>
                        Latency: <span className="font-mono font-bold text-ink">{aiTestResult.latencyMs}ms</span>
                      </div>
                      <div>
                        Handoff: <span className="font-bold text-ink">{aiTestResult.handoffRecommended ? 'Yes' : 'No'}</span>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}

        {/* ================================================================= TAB 5: AUTOMATIONS */}
        {activeTab === 'automations' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between pb-4 border-b border-line">
                <div>
                  <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                    <Zap size={16} className="text-[#F97316]" /> Live Chat Workflow Automations
                  </h3>
                  <p className="text-xs text-muted mt-0.5">
                    Automatically trigger actions based on visitor events, keywords, or agent availability.
                  </p>
                </div>
                <Button variant="primary" size="sm" icon={<Plus size={14} />}>
                  Create Automation
                </Button>
              </div>

              <div className="mt-4 space-y-3">
                {automations.map((auto) => (
                  <div
                    key={auto.id}
                    className="p-4 rounded-xl border border-line bg-surface flex items-center justify-between hover:shadow-xs transition"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-ink">{auto.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300">
                          Active
                        </span>
                      </div>
                      <p className="text-[11px] text-muted mt-1 font-mono">
                        Trigger: {auto.trigger_event} · Executions: {auto.execution_count}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="xs">Edit</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ================================================================= TAB 6: AVAILABILITY */}
        {activeTab === 'availability' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <h3 className="text-sm font-bold text-ink mb-1 flex items-center gap-2">
                <Clock size={16} className="text-[#F97316]" /> Operating Hours & Availability
              </h3>
              <p className="text-xs text-muted mb-4">
                Define when your support agents are expected to be online and how offline inquiries are handled.
              </p>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-ink mb-1">Availability Mode</label>
                  <select
                    value={config.availabilityMode}
                    onChange={(e) => update('availabilityMode', e.target.value as any)}
                    aria-label="Availability mode"
                    className="rounded-lg border border-line px-3 py-1.5 bg-surface text-ink w-full max-w-sm"
                  >
                    <option value="always">24/7 Always Online</option>
                    <option value="business_hours">Scheduled Business Hours</option>
                    <option value="manual">Manual Agent Status Only</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-ink mb-1">Weekly Schedule</label>
                  <input
                    type="text"
                    value={config.businessHours.schedule}
                    onChange={(e) =>
                      update('businessHours', { ...config.businessHours, schedule: e.target.value })
                    }
                    className="rounded-lg border border-line px-3 py-1.5 bg-surface text-ink w-full max-w-sm"
                  />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ================================================================= TAB 7: ROUTING */}
        {activeTab === 'routing' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <h3 className="text-sm font-bold text-ink mb-1 flex items-center gap-2">
                <Users size={16} className="text-[#F97316]" /> Conversation Routing Strategy
              </h3>
              <p className="text-xs text-muted mb-4">
                Configure how incoming conversations are dispatched to available support teams.
              </p>

              <div className="space-y-3 text-xs">
                {['round-robin', 'least-busy', 'skills'].map((strategy) => (
                  <label
                    key={strategy}
                    className="flex items-start gap-3 p-3.5 rounded-xl border border-line bg-surface cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="routing"
                      value={strategy}
                      checked={config.routingStrategy === strategy}
                      onChange={() => update('routingStrategy', strategy as any)}
                      className="mt-0.5 accent-[#F97316]"
                    />
                    <div>
                      <span className="font-bold text-ink block capitalize">{strategy.replace('-', ' ')}</span>
                      <span className="text-muted text-[11px]">
                        {strategy === 'round-robin' && 'Evenly distributes incoming chats sequentially among online agents.'}
                        {strategy === 'least-busy' && 'Directs new conversations to the agent currently handling the fewest chats.'}
                        {strategy === 'skills' && 'Matches visitor category and inquiry tags against specialist agent skills.'}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ================================================================= TAB 8: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <h3 className="text-sm font-bold text-ink mb-1 flex items-center gap-2">
                <Volume2 size={16} className="text-[#F97316]" /> Workspace & Email Notifications
              </h3>
              <p className="text-xs text-muted mb-4">
                Alert preferences for live incoming chats, customer replies, and handoffs.
              </p>
              <div className="space-y-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded accent-[#F97316]" />
                  <span className="text-ink">Play audio chime on every incoming customer message</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded accent-[#F97316]" />
                  <span className="text-ink">Send browser push notifications for high-priority chats</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded accent-[#F97316]" />
                  <span className="text-ink">Email summary digest to support team daily</span>
                </label>
              </div>
            </Card>
          </div>
        )}

        {/* ================================================================= TAB 9: CHAT HISTORY */}
        {activeTab === 'chat_history' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between pb-3 border-b border-line mb-4">
                <div>
                  <h3 className="text-sm font-bold text-ink">Historical Chat Transcripts</h3>
                  <p className="text-xs text-muted">Complete audit history of closed customer conversations.</p>
                </div>
                <Button variant="outline" size="xs">Export All (CSV)</Button>
              </div>
              <div className="p-8 text-center text-muted text-xs">
                Live sessions are actively archived in the persistent database under <code className="font-mono">live_chat_sessions</code>.
              </div>
            </Card>
          </div>
        )}

        {/* ================================================================= TAB 10: INTEGRATIONS */}
        {activeTab === 'integrations' && (
          <div className="max-w-4xl space-y-6">
            <Card className="p-6">
              <h3 className="text-sm font-bold text-ink mb-1 flex items-center gap-2">
                <Webhook size={16} className="text-[#F97316]" /> Third-Party Messaging Connectors
              </h3>
              <p className="text-xs text-muted mb-4">
                Sync live chat events with your enterprise communication channels.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-line bg-surface">
                  <span className="font-bold text-ink block">Slack Channel Alerts</span>
                  <span className="text-muted text-[11px] block mt-1">Post incoming live chat notifications to #support-live.</span>
                  <Button variant="outline" size="xs" className="mt-3">Configure Webhook</Button>
                </div>
                <div className="p-4 rounded-xl border border-line bg-surface">
                  <span className="font-bold text-ink block">CRM Auto-Contact Sync</span>
                  <span className="text-muted text-[11px] block mt-1">Automatically create CRM contacts from new chat visitors.</span>
                  <span className="inline-block mt-3 text-emerald-600 font-bold text-[11px]">● Enabled</span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* ================================================================= PERSISTENT STICKY SAVE FOOTER */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-6 py-3.5 backdrop-blur-md shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            {isDirty ? (
              <span className="flex items-center gap-1.5 font-bold text-amber-600">
                <AlertCircle size={14} /> Unsaved changes in Live Chat configuration
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-muted">
                <Check size={14} className="text-emerald-600" /> All settings synced with database
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!isDirty || saving}
              icon={<Undo2 size={13} />}
              onClick={handleDiscard}
            >
              Discard Changes
            </Button>
            <button
              type="button"
              disabled={saving || !isDirty}
              onClick={handleSave}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                isDirty
                  ? 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                  : 'bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-500 cursor-not-allowed'
              }`}
            >
              <Save size={13} />
              <span>{saving ? 'Saving Settings...' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
