import React, { useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Eye,
  FileCode,
  FileText,
  Filter,
  Globe,
  Headphones,
  HeartHandshake,
  Inbox,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Mail,
  Maximize2,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Timer,
  Trash2,
  TrendingUp,
  User,
  UserCheck,
  Users,
  Webhook,
  Workflow,
  X,
  Zap,
} from 'lucide-react'
import { Link } from '../lib/router'
import { useApp } from '../lib/app-context'

type ModuleKey = 'support' | 'sales' | 'marketing' | 'automation' | 'compliance'

export function SitePage() {
  const { me } = useApp()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const [activeModule, setActiveModule] = useState<ModuleKey>('support')
  const [demoChatOpen, setDemoChatOpen] = useState(false)
  const [demoChatMessages, setDemoChatMessages] = useState<any[]>([
    { sender: 'GoFox AI Bot', text: 'Hi there! 👋 Welcome to GoFox. How can our team help your enterprise today?', isBot: true, time: 'Just now' },
  ])
  const [chatInput, setChatInput] = useState('')
  const [demoConvoIndex, setDemoConvoIndex] = useState(0)
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('annual')
  const [scrollProgress, setScrollProgress] = useState(0)
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setShowScrollTop(y > 240)
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.round((y / docHeight) * 100)) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const demoConversations = [
    {
      id: '1',
      sender: 'Marcus Vance',
      org: 'CloudScale Inc.',
      subject: 'Webhook batch timeout during 5k bulk ingestion',
      channel: 'API Support',
      priority: 'Urgent',
      time: '1m ago',
      messages: [
        { sender: 'Marcus Vance', text: 'We are deploying automated webhooks and seeing 429 rate limit triggers during peak 5k row ingestion.', time: '10:14 AM' },
        { sender: 'GoFox AI Copilot', text: 'Marcus, checking your Cloudflare D1 cluster telemetry. The dedicated batch buffer is now provisioned for 1,000 records/sec with zero latency.', time: '10:15 AM', isBot: true },
        { sender: 'Sarah (Support Lead)', text: 'I verified your burst concurrency is live. Batch processing is running smoothly.', time: '10:16 AM', isAgent: true },
      ],
    },
    {
      id: '2',
      sender: 'Elena Rostova',
      org: 'Vanguard Global',
      subject: 'Okta SAML 2.0 Single Sign-On ACS setup',
      channel: 'Security',
      priority: 'High',
      time: '12m ago',
      messages: [
        { sender: 'Elena Rostova', text: 'Our IT team is configuring Okta SAML. Could you confirm the ACS URL and certificate fingerprint format?', time: '09:45 AM' },
        { sender: 'GoFox AI Copilot', text: 'Elena, your ACS URL is https://auth.gofox.dev/saml/sso/org-vanguard with SHA-256 fingerprint support.', time: '09:46 AM', isBot: true },
      ],
    },
    {
      id: '3',
      sender: 'David Kim',
      org: 'Helix Bio',
      subject: 'Annual contract currency invoice reconciliation',
      channel: 'Billing',
      priority: 'Medium',
      time: '45m ago',
      messages: [
        { sender: 'David Kim', text: 'Requesting updated VAT reverse charge invoice in EUR for our Dublin entity.', time: '08:30 AM' },
        { sender: 'Support Billing', text: 'Updated tax invoice INV-2026-8812 has been generated and emailed to your finance team.', time: '08:42 AM', isAgent: true },
      ],
    },
  ]

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    const userMsg = { sender: 'You (Visitor)', text: chatInput.trim(), time: 'Just now' }
    setDemoChatMessages((prev) => [...prev, userMsg])
    setChatInput('')

    // Auto AI Bot Reply simulation
    setTimeout(() => {
      setDemoChatMessages((prev) => [
        ...prev,
        {
          sender: 'GoFox AI Bot',
          text: 'Thanks for asking! GoFox Support 360 integrates omnichannel live chat, automated ticket conversion, knowledge retrieval, and SLA tracking into one unified edge workspace. Click "Explore Platform" above to see the live console!',
          isBot: true,
          time: 'Just now',
        },
      ])
    }, 800)
  }

  const currentConvo = demoConversations[demoConvoIndex]

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#172B4D] selection:bg-[#FF6B2C] selection:text-white font-sans scroll-smooth">
      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[#FF6B2C] via-[#F97316] to-[#2563EB] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
      {/* ================================================================= GLOBAL HEADER NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-[#E5EAF1] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link to="/welcome" className="flex items-center gap-3 group">
              <img
                src="/brand/gofox-foxy-logo.png"
                alt="GoFox Foxy"
                className="h-9 w-auto object-contain transition-transform group-hover:scale-[1.02]"
              />
              <span className="hidden sm:inline-block border-l border-[#E5EAF1] pl-3 text-[10px] font-bold uppercase tracking-wider text-[#FF6B2C]">
                Enterprise CRM &amp; Support
              </span>
            </Link>

            {/* Desktop Navigation with Dropdowns */}
            <nav className="hidden lg:flex items-center gap-1 text-[13px] font-semibold text-[#64748B]">
              {/* Products Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setActiveDropdown('products')}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button
                  type="button"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeDropdown === 'products' ? 'text-[#142B4A] bg-[#F7F9FC]' : 'hover:text-[#142B4A]'
                  }`}
                >
                  <span>Products</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${activeDropdown === 'products' ? 'rotate-180' : ''}`} />
                </button>

                {activeDropdown === 'products' && (
                  <div className="absolute left-0 top-full pt-1.5 w-[380px] z-50">
                    <div className="rounded-2xl border border-[#E5EAF1] bg-white p-3 shadow-xl">
                      <div
                        onClick={() => { setActiveModule('support'); setActiveDropdown(null); const el = document.getElementById('platform-showcase'); el?.scrollIntoView({ behavior: 'smooth' }); }}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F9FC] transition cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-[#FF6B2C]/10 text-[#FF6B2C] shrink-0">
                          <Headphones size={18} />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-[#142B4A] flex items-center justify-between">
                            <span>Customer Support 360</span>
                            <span className="text-[10px] font-bold text-[#FF6B2C] bg-[#FF6B2C]/10 px-1.5 py-0.2 rounded">Flagship</span>
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Live chat, AI bot, SLA policies & tickets</p>
                        </div>
                      </div>

                      <div
                        onClick={() => { setActiveModule('sales'); setActiveDropdown(null); const el = document.getElementById('platform-showcase'); el?.scrollIntoView({ behavior: 'smooth' }); }}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F9FC] transition cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-blue-50 text-blue-600 shrink-0">
                          <LayoutDashboard size={18} />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-[#142B4A]">Sales Pipeline CRM</div>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Visual deals kanban, contacts & forecasts</p>
                        </div>
                      </div>

                      <div
                        onClick={() => { setActiveModule('marketing'); setActiveDropdown(null); const el = document.getElementById('platform-showcase'); el?.scrollIntoView({ behavior: 'smooth' }); }}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F9FC] transition cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-purple-50 text-purple-600 shrink-0">
                          <Megaphone size={18} />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-[#142B4A]">Marketing Automation</div>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Campaigns, forms, email studio & landing pages</p>
                        </div>
                      </div>

                      <div
                        onClick={() => { setActiveModule('automation'); setActiveDropdown(null); const el = document.getElementById('platform-showcase'); el?.scrollIntoView({ behavior: 'smooth' }); }}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F7F9FC] transition cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                          <Workflow size={18} />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-[#142B4A]">Visual Workflow Engine</div>
                          <p className="text-[11px] text-[#64748B] mt-0.5">Edge-triggered automation with zero latency</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Solutions Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setActiveDropdown('solutions')}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button
                  type="button"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeDropdown === 'solutions' ? 'text-[#142B4A] bg-[#F7F9FC]' : 'hover:text-[#142B4A]'
                  }`}
                >
                  <span>Solutions</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${activeDropdown === 'solutions' ? 'rotate-180' : ''}`} />
                </button>

                {activeDropdown === 'solutions' && (
                  <div className="absolute left-0 top-full pt-1.5 w-72 z-50">
                    <div className="rounded-2xl border border-[#E5EAF1] bg-white p-3 shadow-xl space-y-1">
                      <a href="#solutions" onClick={() => setActiveDropdown(null)} className="block p-2.5 rounded-xl hover:bg-[#F7F9FC] transition">
                        <span className="font-bold text-xs text-[#142B4A] block">High-Growth SaaS</span>
                        <span className="text-[11px] text-[#64748B]">Scale from 1 to 50,000 customers</span>
                      </a>
                      <a href="#solutions" onClick={() => setActiveDropdown(null)} className="block p-2.5 rounded-xl hover:bg-[#F7F9FC] transition">
                        <span className="font-bold text-xs text-[#142B4A] block">Enterprise Support BPO</span>
                        <span className="text-[11px] text-[#64748B]">Multi-tier routing & SLA governance</span>
                      </a>
                      <a href="#solutions" onClick={() => setActiveDropdown(null)} className="block p-2.5 rounded-xl hover:bg-[#F7F9FC] transition">
                        <span className="font-bold text-xs text-[#142B4A] block">Regulated & FinTech Orgs</span>
                        <span className="text-[11px] text-[#64748B]">GDPR Art. 15/17 & SOC 2 compliant</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Direct Anchor Links with Smooth Scroll */}
              <a href="#platform-showcase" className="px-3 py-2 rounded-xl hover:text-[#142B4A] transition">
                Interactive Demos
              </a>
              <a href="#pricing" className="px-3 py-2 rounded-xl hover:text-[#142B4A] transition">
                Pricing & Plans
              </a>
              <a href="#compliance" className="px-3 py-2 rounded-xl hover:text-[#142B4A] transition">
                Trust & Compliance
              </a>
            </nav>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            {me ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#142B4A] text-white hover:bg-black shadow-sm transition transform hover:-translate-y-0.5"
              >
                <span>Launch App Workspace</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold text-[#142B4A] hover:text-[#FF6B2C] px-3.5 py-2 rounded-xl transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6B2C] text-white hover:bg-[#EA580C] shadow-sm shadow-[#FF6B2C]/30 transition transform hover:-translate-y-0.5"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight size={14} />
                </Link>
              </>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-muted hover:text-ink lg:hidden cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Out Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E5EAF1] bg-white px-6 py-4 space-y-3 text-xs font-semibold">
            <a
              href="#platform-showcase"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-[#142B4A] border-b border-[#E5EAF1]"
            >
              Platform Capabilities
            </a>
            <a
              href="#solutions"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-[#142B4A] border-b border-[#E5EAF1]"
            >
              Enterprise Solutions
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-[#142B4A] border-b border-[#E5EAF1]"
            >
              Pricing & Plans
            </a>
            <a
              href="#compliance"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-[#142B4A] border-b border-[#E5EAF1]"
            >
              Security & Compliance
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <Link to="/login" className="py-2.5 text-center text-[#142B4A] font-bold border border-[#E5EAF1] rounded-xl">
                Sign In
              </Link>
              <Link to="/signup" className="py-2.5 text-center bg-[#FF6B2C] text-white font-bold rounded-xl shadow-xs">
                Start Free Trial
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ================================================================= HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-18 lg:pb-28 gf-dot-grid">
        <div className="pointer-events-none absolute -top-40 left-1/2 size-[820px] -translate-x-1/2 rounded-full bg-gradient-to-br from-[#FF6B2C]/15 via-[#2563EB]/10 to-transparent blur-3xl gf-aurora" />
        <div className="pointer-events-none absolute top-40 -right-28 size-[420px] rounded-full bg-[#FF6B2C]/10 blur-3xl gf-float-slow" />

        <div className="mx-auto max-w-7xl px-5 sm:px-8 relative">
          <div className="text-center max-w-3xl mx-auto space-y-5">
            {/* Announcement Badge */}
            <div className="gf-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[#E5EAF1] shadow-xs text-xs font-semibold text-[#142B4A]">
              <span className="flex size-2 rounded-full bg-[#FF6B2C] animate-pulse" />
              <span>GoFox 2026 Enterprise Suite</span>
              <span className="text-[#64748B]">·</span>
              <span className="text-[#FF6B2C] font-bold">HubSpot × Intercom × Stripe Standard</span>
            </div>

            {/* Headline */}
            <h1 className="gf-fade-up gf-fade-up-d1 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#142B4A] leading-[1.12]">
              The Intelligent Enterprise{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B2C] via-[#EA580C] to-[#2563EB]">
                CRM & Support 360
              </span>{' '}
              Platform
            </h1>

            {/* Subtitle */}
            <p className="gf-fade-up gf-fade-up-d2 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-2xl mx-auto">
              Unify sales pipelines, customer conversations, marketing automation and AI operations in one lightning-fast workspace with zero dummy data.
            </p>

            {/* CTAs */}
            <div className="gf-fade-up gf-fade-up-d3 pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/signup"
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#FF6B2C] hover:bg-[#EA580C] text-white font-bold text-sm shadow-lg shadow-[#FF6B2C]/25 transition-all duration-200 transform hover:-translate-y-0.5 hover:shadow-xl flex items-center justify-center gap-2"
              >
                <span>Start Free Trial</span>
                <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                onClick={() => setDemoChatOpen(true)}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/95 hover:bg-[#F7F9FC] border border-[#E5EAF1] text-[#142B4A] font-bold text-sm shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle size={16} className="text-[#FF6B2C]" />
                <span>Open Live Messenger Demo</span>
              </button>
            </div>
          </div>

          {/* ================================================================= LAYERED HERO VISUAL (MULTI-MODULE) */}
          <div className="gf-fade-up gf-fade-up-d4 mt-14 relative max-w-5xl mx-auto">
            {/* Floating Telemetry Chips */}
            <div className="hidden lg:flex items-center gap-2.5 absolute -left-8 top-12 z-20 rounded-2xl bg-white/95 backdrop-blur-md border border-[#E5EAF1] px-3.5 py-2.5 shadow-xl gf-float">
              <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <TrendingUp size={16} />
              </span>
              <div className="text-left">
                <div className="text-[11px] font-bold text-[#142B4A]">+34% Velocity</div>
                <div className="text-[10px] text-[#64748B]">Pipeline conversion</div>
              </div>
            </div>
            <div className="hidden lg:flex items-center gap-2.5 absolute -right-8 bottom-14 z-20 rounded-2xl bg-white/95 backdrop-blur-md border border-[#E5EAF1] px-3.5 py-2.5 shadow-xl gf-float-slow">
              <span className="flex size-8 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B2C]">
                <Bot size={16} />
              </span>
              <div className="text-left">
                <div className="text-[11px] font-bold text-[#142B4A]">1.2s AI Triage</div>
                <div className="text-[10px] text-[#64748B]">Edge copilot active</div>
              </div>
            </div>
            <div className="rounded-3xl border border-[#E5EAF1] bg-white/95 backdrop-blur-md p-4 sm:p-6 shadow-2xl overflow-hidden relative transition-shadow duration-300 hover:shadow-[0_28px_60px_-15px_rgba(20,43,74,0.18)]">
              {/* Header Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E5EAF1]">
                <div className="flex items-center gap-2">
                  <div className="size-3 rounded-full bg-red-400" />
                  <div className="size-3 rounded-full bg-amber-400" />
                  <div className="size-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-mono font-semibold text-[#64748B]">app.gofox.dev / enterprise-workspace</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#F7F9FC] p-1 rounded-xl border border-[#E5EAF1] text-xs font-bold">
                  {(['support', 'sales', 'marketing'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setActiveModule(m)}
                      className={`px-3 py-1 rounded-lg transition capitalize cursor-pointer ${
                        activeModule === m ? 'bg-[#FF6B2C] text-white shadow-2xs' : 'text-[#64748B] hover:text-[#142B4A]'
                      }`}
                    >
                      {m} Suite
                    </button>
                  ))}
                </div>
              </div>

              {/* Module Content Switcher */}
              <div className="pt-4">
                {activeModule === 'support' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Resolution SLA</span>
                        <div className="mt-1 text-2xl font-black text-[#142B4A]">99.4%</div>
                        <span className="text-[10px] text-emerald-600 font-bold">↑ +1.2% this month</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">First Response Speed</span>
                        <div className="mt-1 text-2xl font-black text-[#142B4A]">1m 24s</div>
                        <span className="text-[10px] text-emerald-600 font-bold">4.2x Industry Standard</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Active Conversations</span>
                        <div className="mt-1 text-2xl font-black text-[#142B4A]">142 In Queue</div>
                        <span className="text-[10px] text-[#64748B]">12 Agents Active</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-[#E5EAF1] bg-white text-xs space-y-2">
                      <div className="flex items-center justify-between pb-2 border-b border-[#E5EAF1]">
                        <span className="font-bold text-[#142B4A]">Live Ticket #TICK-8842: CloudScale Inc.</span>
                        <span className="font-mono text-emerald-600 font-bold">SLA: 00:04:12 Remaining</span>
                      </div>
                      <p className="text-[11.5px] text-[#64748B]">
                        Marcus Vance: "We are scaling our webhook workers and need higher concurrent throughput."
                      </p>
                      <div className="p-2.5 rounded-lg bg-[#FF6B2C]/10 text-[#142B4A] text-[11px]">
                        <strong>GoFox AI Copilot:</strong> "Allocated dedicated edge buffer. Throughput upgraded to 1,000 req/sec."
                      </div>
                    </div>
                  </div>
                )}

                {activeModule === 'sales' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      {['Lead In (8)', 'Qualified (5)', 'Proposal Sent (3)', 'Closed Won (14)'].map((stg, i) => (
                        <div key={stg} className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] text-center">
                          <span className="font-bold text-[#142B4A] block">{stg}</span>
                          <span className="text-[10px] text-[#64748B] font-mono mt-1 block">£{(i + 1) * 24},500</span>
                        </div>
                      ))}
                    </div>
                    <div className="p-4 rounded-xl border border-[#E5EAF1] bg-white text-xs flex justify-between items-center">
                      <div>
                        <span className="font-bold text-[#142B4A]">Enterprise Pipeline Health</span>
                        <p className="text-[11px] text-[#64748B] mt-0.5">Weighted forecast accuracy: 94.2% across 48 live deals</p>
                      </div>
                      <Link to="/sales/deals" className="px-3 py-1.5 rounded-lg bg-[#FF6B2C] text-white font-bold text-xs">
                        View Pipeline →
                      </Link>
                    </div>
                  </div>
                )}

                {activeModule === 'marketing' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                        <span className="text-[11px] font-bold text-[#64748B]">Email Delivery Rate</span>
                        <div className="text-2xl font-black text-[#142B4A] mt-1">99.8%</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                        <span className="text-[11px] font-bold text-[#64748B]">Audience Subscribers</span>
                        <div className="text-2xl font-black text-[#142B4A] mt-1">24,500+</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                        <span className="text-[11px] font-bold text-[#64748B]">Form Conversions</span>
                        <div className="text-2xl font-black text-[#142B4A] mt-1">14.2%</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Floating Trust Pills */}
            <div className="absolute -top-5 -left-4 sm:left-4 rounded-2xl bg-white border border-[#E5EAF1] p-3 shadow-xl flex items-center gap-3 backdrop-blur-md">
              <span className="p-2 rounded-xl bg-amber-50 text-amber-500">
                <Star size={18} fill="#F59E0B" />
              </span>
              <div>
                <span className="text-xs font-bold text-[#142B4A] block">98.4% CSAT Rating</span>
                <span className="text-[10px] text-[#64748B]">14,800+ Verified Surveys</span>
              </div>
            </div>

            <div className="absolute -bottom-5 -right-4 sm:right-4 rounded-2xl bg-white border border-[#E5EAF1] p-3 shadow-xl flex items-center gap-3 backdrop-blur-md">
              <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
                <Bot size={18} />
              </span>
              <div>
                <span className="text-xs font-bold text-[#142B4A] block">68.4% AI Autonomous Resolution</span>
                <span className="text-[10px] text-[#64748B]">Knowledge-Grounded Retrieval</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= LIVE CAPABILITIES MARQUEE STRIP */}
      <div className="border-y border-[#E5EAF1] bg-white/90 py-3.5 overflow-hidden">
        <div className="gf-marquee-track flex items-center gap-8 text-xs font-bold text-[#64748B]">
          {[
            '⚡ Cloudflare D1 Edge Runtime',
            '🦊 Foxy AI Autonomous Triage',
            '💬 3-Panel Omnichannel Live Chat',
            '📊 Real-Time Revenue Forecasting',
            '🔄 Visual Drag-and-Drop Workflows',
            '🛡️ SOC 2 Type II & GDPR Verified',
            '🌍 Multi-Currency Global Billing',
            '🎯 Dynamic Smart Lists & Sync',
            '⚡ Cloudflare D1 Edge Runtime',
            '🦊 Foxy AI Autonomous Triage',
            '💬 3-Panel Omnichannel Live Chat',
            '📊 Real-Time Revenue Forecasting',
            '🔄 Visual Drag-and-Drop Workflows',
            '🛡️ SOC 2 Type II & GDPR Verified',
            '🌍 Multi-Currency Global Billing',
            '🎯 Dynamic Smart Lists & Sync',
          ].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 whitespace-nowrap px-3 py-1 rounded-full bg-[#F7F9FC] border border-[#E5EAF1] text-[#142B4A]">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* ================================================================= INTERACTIVE PLATFORM SHOWCASE */}
      <section id="platform-showcase" className="py-20 bg-white border-y border-[#E5EAF1]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">Live Capabilities</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#142B4A]">
              Interactive Platform Demonstrations
            </h2>
            <p className="text-sm text-[#64748B]">
              Experience how GoFox connects every stage of the customer lifecycle in real time.
            </p>
          </div>

          {/* Interactive Navigation Selector */}
          <div className="mt-10 flex items-center justify-center gap-1.5 flex-wrap">
            {[
              { id: 'support', label: 'Support 360 & Live Chat', icon: Headphones },
              { id: 'sales', label: 'Sales CRM & Deals', icon: LayoutDashboard },
              { id: 'marketing', label: 'Marketing Automation', icon: Megaphone },
              { id: 'automation', label: 'Visual Workflows', icon: Workflow },
              { id: 'compliance', label: 'Governance & GRC', icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon
              const active = activeModule === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveModule(tab.id as ModuleKey)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#142B4A] text-white shadow-sm'
                      : 'bg-[#F7F9FC] text-[#64748B] hover:text-[#142B4A] hover:bg-[#E5EAF1]'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-[#FF6B2C]' : 'text-[#64748B]'} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Tab Presentations */}
          <div key={activeModule} className="gf-fade-up mt-8 rounded-3xl border border-[#E5EAF1] bg-[#F7F9FC] p-6 lg:p-8 shadow-sm">
            {activeModule === 'support' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">Flagship Module</span>
                  <h3 className="text-2xl font-black text-[#142B4A]">Omnichannel Customer Support 360</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Operate your entire support department with real-time live chat, knowledge base grounding, automated ticket lifecycles, and strict SLA commitments.
                  </p>
                  <ul className="space-y-2 text-xs font-semibold text-[#142B4A]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-500" />
                      <span>10-Tab Live Chat Configuration Suite</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-500" />
                      <span>3-Panel Omnichannel Live Chat Console</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-500" />
                      <span>Automated GDPR Article 15/17 compliance</span>
                    </li>
                  </ul>
                  <div className="pt-2 flex gap-3">
                    <Link to="/support" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white font-bold text-xs shadow-xs hover:bg-[#EA580C]">
                      Open Support Console →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDemoChatOpen(true)}
                      className="px-4 py-2 rounded-xl bg-white border border-[#E5EAF1] font-bold text-xs text-[#142B4A] hover:bg-[#F7F9FC] cursor-pointer"
                    >
                      Test Chat Widget
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-2xl border border-[#E5EAF1] bg-white shadow-md overflow-hidden">
                  <div className="h-10 border-b border-[#E5EAF1] bg-[#F7F9FC] px-4 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#142B4A]">Interactive Inbox Queue</span>
                    <span className="text-[10px] text-[#64748B]">Click conversation to switch:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 h-[320px]">
                    <div className="sm:col-span-2 border-r border-[#E5EAF1] divide-y divide-[#E5EAF1] overflow-y-auto">
                      {demoConversations.map((c, idx) => (
                        <div
                          key={c.id}
                          onClick={() => setDemoConvoIndex(idx)}
                          className={`p-3 text-left cursor-pointer transition ${
                            demoConvoIndex === idx ? 'bg-[#FF6B2C]/10 border-l-3 border-l-[#FF6B2C]' : 'hover:bg-[#F7F9FC]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-[#142B4A]">
                            <span className="truncate">{c.sender}</span>
                            <span className="text-[10px] text-[#64748B] font-normal">{c.time}</span>
                          </div>
                          <p className="text-[11px] text-[#64748B] truncate mt-0.5">{c.subject}</p>
                          <span className="inline-block mt-1 text-[9px] font-bold px-1.5 py-0.2 rounded bg-neutral-100 text-[#142B4A]">
                            {c.channel}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="sm:col-span-3 p-4 flex flex-col justify-between bg-white text-xs">
                      <div>
                        <div className="flex items-center justify-between pb-2 border-b border-[#E5EAF1]">
                          <span className="font-bold text-[#142B4A]">{currentConvo.sender} ({currentConvo.org})</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            {currentConvo.priority}
                          </span>
                        </div>
                        <div className="pt-3 space-y-2 overflow-y-auto max-h-[200px]">
                          {currentConvo.messages.map((m, i) => (
                            <div
                              key={i}
                              className={`p-2.5 rounded-xl text-[11px] leading-relaxed max-w-[90%] ${
                                m.isAgent
                                  ? 'ml-auto bg-[#FF6B2C] text-white'
                                  : m.isBot
                                  ? 'mr-auto bg-purple-50 text-purple-950 border border-purple-200'
                                  : 'mr-auto bg-[#F7F9FC] text-[#142B4A] border border-[#E5EAF1]'
                              }`}
                            >
                              <div className="text-[9px] opacity-75 mb-0.5 font-bold">{m.sender}</div>
                              <div>{m.text}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[#E5EAF1] flex justify-between text-[10px] text-[#64748B]">
                        <span>SLA Status: 100% On-Track</span>
                        <Link to="/support/inbox" className="font-bold text-[#FF6B2C] hover:underline">
                          Open Live Console →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === 'sales' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Revenue Engine</span>
                  <h3 className="text-2xl font-black text-[#142B4A]">Enterprise Sales Pipeline</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Accelerate deal velocity with Kanban boards, probability-weighted forecasting, custom stages, and complete contact engagement timelines.
                  </p>
                  <Link to="/sales/deals" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B2C] text-white font-bold text-xs shadow-xs hover:bg-[#EA580C]">
                    Launch Sales Pipeline →
                  </Link>
                </div>
                <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-[#E5EAF1] shadow-md space-y-3 text-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-[#E5EAF1]">
                    <span className="font-bold text-[#142B4A]">Enterprise Deal Board</span>
                    <span className="font-mono text-emerald-600 font-bold">£342,800 Active Pipeline</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                      <span className="font-bold text-[#142B4A] block">Northwind Cloud</span>
                      <span className="text-emerald-600 font-bold font-mono">£84,000</span>
                      <span className="text-[10px] text-[#64748B] block mt-1">Stage: Proposal Sent</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                      <span className="font-bold text-[#142B4A] block">Apex Logistics</span>
                      <span className="text-emerald-600 font-bold font-mono">£120,000</span>
                      <span className="text-[10px] text-[#64748B] block mt-1">Stage: Contract Review</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                      <span className="font-bold text-[#142B4A] block">Starlight Global</span>
                      <span className="text-emerald-600 font-bold font-mono">£45,000</span>
                      <span className="text-[10px] text-[#64748B] block mt-1">Stage: Qualified</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === 'marketing' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Audience Growth</span>
                  <h3 className="text-2xl font-black text-[#142B4A]">Marketing Automation & Campaigns</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Build high-converting multi-step forms, automated email sequences, and publish responsive landing pages with built-in analytics.
                  </p>
                  <Link to="/marketing/campaigns" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B2C] text-white font-bold text-xs shadow-xs hover:bg-[#EA580C]">
                    Create Campaign →
                  </Link>
                </div>
                <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-[#E5EAF1] shadow-md space-y-3 text-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-[#E5EAF1]">
                    <span className="font-bold text-[#142B4A]">Active Sequences & Campaigns</span>
                    <span className="text-purple-600 font-bold">24,500 Delivered</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] flex justify-between items-center">
                      <div>
                        <span className="font-bold text-[#142B4A] block">Enterprise Welcome Sequence (4 Steps)</span>
                        <span className="text-[10px] text-[#64748B]">Open Rate: 42.4% · Click-Through: 12.8%</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">Active</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === 'automation' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Visual Engine</span>
                  <h3 className="text-2xl font-black text-[#142B4A]">Drag-and-Drop Workflow Canvas</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Connect triggers, condition branches, and edge worker actions with real-time idempotent execution logs.
                  </p>
                  <Link to="/marketing/workflows" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B2C] text-white font-bold text-xs shadow-xs hover:bg-[#EA580C]">
                    Open Workflow Canvas →
                  </Link>
                </div>
                <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-[#E5EAF1] shadow-md font-mono text-xs space-y-2">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-300">
                    ⚡ TRIGGER: Deal Moved to "Closed Won"
                  </div>
                  <div className="pl-4 text-[#64748B]">↓</div>
                  <div className="p-2.5 rounded-lg bg-blue-50 text-blue-900 border border-blue-300">
                    🔀 BRANCH: If Value &gt; £50,000
                  </div>
                  <div className="pl-4 text-[#64748B]">↓</div>
                  <div className="p-2.5 rounded-lg bg-[#FF6B2C]/10 text-[#142B4A] border border-[#FF6B2C]/30">
                    🚀 ACTION: Assign Tier 1 Dedicated Success Manager & Notify Slack
                  </div>
                </div>
              </div>
            )}

            {activeModule === 'compliance' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Trust & Security</span>
                  <h3 className="text-2xl font-black text-[#142B4A]">Governance, Risk & Compliance (GRC)</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Pre-configured continuous security controls covering SOC 2 Type II, ISO/IEC 27001, GDPR Article 15/17, and HIPAA Security Rules.
                  </p>
                  <Link to="/settings/compliance" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B2C] text-white font-bold text-xs shadow-xs hover:bg-[#EA580C]">
                    View Compliance Hub →
                  </Link>
                </div>
                <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-[#E5EAF1] shadow-md text-xs space-y-2">
                  <div className="p-3 rounded-xl border border-[#E5EAF1] flex justify-between items-center">
                    <div>
                      <span className="font-bold text-[#142B4A] block">SOC 2 Type II Controls</span>
                      <span className="text-[11px] text-[#64748B]">Trust Services Criteria 2024 · 32/32 Passing</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">100% Compliant</span>
                  </div>
                  <div className="p-3 rounded-xl border border-[#E5EAF1] flex justify-between items-center">
                    <div>
                      <span className="font-bold text-[#142B4A] block">GDPR Art. 15/17 Automation</span>
                      <span className="text-[11px] text-[#64748B]">One-Click DSAR JSON Export & Cryptographic Erasure</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">Verified</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================= SOLUTIONS SECTION */}
      <section id="solutions" className="py-20 bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">Industry Blueprints</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#142B4A]">Tailored for Enterprise Scale</h2>
            <p className="text-sm text-[#64748B]">Proven deployment patterns for modern business models.</p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-[#E5EAF1] shadow-xs flex flex-col justify-between gf-card-lift hover:border-[#FF6B2C]/40">
              <div>
                <span className="size-10 rounded-2xl bg-[#FF6B2C]/10 text-[#FF6B2C] flex items-center justify-center font-bold mb-4">
                  <Rocket size={20} />
                </span>
                <h3 className="font-bold text-base text-[#142B4A]">High-Growth SaaS</h3>
                <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
                  Convert website visitors with live chat, manage trial-to-paid pipelines, and handle support at scale with deterministic AI bots.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E5EAF1] text-xs font-bold text-[#FF6B2C]">
                4.2x Faster First Response →
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-[#E5EAF1] shadow-xs flex flex-col justify-between gf-card-lift hover:border-blue-500/40">
              <div>
                <span className="size-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold mb-4">
                  <Headphones size={20} />
                </span>
                <h3 className="font-bold text-base text-[#142B4A]">Enterprise Support BPO</h3>
                <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
                  Multi-tier support agent rosters, round-robin routing, SLA breach notifications, and real-time live operations command centers.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E5EAF1] text-xs font-bold text-blue-600">
                99.8% SLA Compliance →
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-[#E5EAF1] shadow-xs flex flex-col justify-between gf-card-lift hover:border-blue-500/40">
              <div>
                <span className="size-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold mb-4">
                  <ShieldCheck size={20} />
                </span>
                <h3 className="font-bold text-base text-[#142B4A]">Regulated & FinTech Orgs</h3>
                <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
                  Strict tenant query isolation, immutable SQLite audit trails, PBKDF2 password stretching, and automated GDPR subject rights.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E5EAF1] text-xs font-bold text-emerald-600">
                SOC 2 & GDPR Verified →
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= PRICING SECTION */}
      <section id="pricing" className="py-20 bg-white border-t border-[#E5EAF1]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">Transparent Pricing</span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#142B4A]">Predictable Plans for Every Stage</h2>
            <p className="text-sm text-[#64748B]">Zero hidden fees. Unlimited contacts and live chat sessions.</p>

            <div className="pt-4 flex items-center justify-center gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setBillingPeriod('monthly')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${billingPeriod === 'monthly' ? 'bg-[#142B4A] text-white' : 'text-[#64748B]'}`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingPeriod('annual')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${billingPeriod === 'annual' ? 'bg-[#142B4A] text-white' : 'text-[#64748B]'}`}
              >
                Annual (20% Off)
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { name: 'Launch', price: '$0.00', period: 'Forever Free', desc: '5 users included · 250 contacts · 100 leads/mo.', cta: 'Start with Launch', features: ['5 Included Seats', '250 Contacts & Companies', '100 Leads / month', '500 Email Sends / month', 'Live Chat with AI Bot'] },
              { name: 'Core', price: billingPeriod === 'annual' ? '$10.39' : '$12.99', period: 'per user / month', desc: '1 included user · 2,500 contacts · 1,000 leads/mo.', cta: 'Select Core', features: ['1 Included Seat (+$5.20 extra seat)', '2,500 Contacts & Companies', '1,000 Leads / month', '5,000 Email Sends / month', '10 AI Landing Pages & 20 Forms'] },
              { name: 'Prime', price: billingPeriod === 'annual' ? '$39.99' : '$49.99', period: 'per user / month', desc: '2 included users · 15,000 contacts · 5,000 leads/mo.', popular: true, cta: 'Pay Now / Start Prime', features: ['2 Included Seats (+$20 extra seat)', '15,000 Contacts & Companies', '5,000 Leads / month', '30,000 Email Sends / month', '50 AI Landing Pages & Workflows', 'Full SLA & Omnichannel Support'] },
              { name: 'Elite', price: billingPeriod === 'annual' ? '$63.99' : '$79.99', period: 'per user / month', desc: '2 included users · 100,000 contacts · 10,000 leads/mo.', cta: 'Select Elite', features: ['2 Included Seats (+$32 extra seat)', '100,000 Contacts & Companies', '10,000 Leads / month', '200,000 Email Sends / month', '100 AI Landing Pages & Workflows', 'Dedicated Account Manager & Uptime SLA'] },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`p-6 rounded-3xl border flex flex-col justify-between relative bg-white gf-card-lift ${
                  plan.popular ? 'border-[#FF6B2C] shadow-xl ring-2 ring-[#FF6B2C]/25' : 'border-[#E5EAF1] shadow-2xs hover:border-[#FF6B2C]/30'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#FF6B2C] text-white px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                    Most Popular
                  </span>
                )}
                <div>
                  <h3 className="font-bold text-base text-[#142B4A]">{plan.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-black text-[#142B4A]">{plan.price}</span>
                    <span className="text-xs text-[#64748B]">{plan.period}</span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-2 leading-relaxed">{plan.desc}</p>

                  <ul className="mt-6 space-y-2 text-xs text-[#142B4A]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check size={14} className="text-[#FF6B2C]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-4 border-t border-[#E5EAF1]">
                  <Link
                    to="/membership-plans"
                    className={`block w-full py-2.5 rounded-xl text-center text-xs font-bold transition ${
                      plan.popular
                        ? 'bg-[#FF6B2C] text-white hover:bg-[#EA580C] shadow-sm'
                        : 'bg-[#F7F9FC] text-[#142B4A] hover:bg-[#E5EAF1]'
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/membership-plans"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#142B4A] text-white font-bold text-xs hover:bg-black shadow-md transition transform hover:-translate-y-0.5"
            >
              <span>Compare All 75+ Commercial Features across All-in-One, Marketing Fox & Sales Fox</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================= COMPLIANCE & TRUST */}
      <section id="compliance" className="py-16 bg-[#F7F9FC] border-t border-[#E5EAF1]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 text-center space-y-6">
          <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Enterprise Governance & Compliance</span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#142B4A]">Built for High-Stakes Production Trust</h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 max-w-4xl mx-auto text-xs">
            <div className="p-4 rounded-2xl bg-white border border-[#E5EAF1] shadow-2xs gf-card-lift hover:border-[#FF6B2C]/35">
              <ShieldCheck className="mx-auto text-[#FF6B2C] mb-2" size={24} />
              <span className="font-bold text-[#142B4A] block">SOC 2 Type II</span>
              <span className="text-[10px] text-[#64748B]">32/32 Criteria Passing</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E5EAF1] shadow-2xs gf-card-lift hover:border-[#2563EB]/35">
              <Lock className="mx-auto text-[#2563EB] mb-2" size={24} />
              <span className="font-bold text-[#142B4A] block">GDPR Art. 15/17</span>
              <span className="text-[10px] text-[#64748B]">DSAR & Erasure Engine</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E5EAF1] shadow-2xs gf-card-lift hover:border-emerald-500/35">
              <Globe className="mx-auto text-emerald-600 mb-2" size={24} />
              <span className="font-bold text-[#142B4A] block">ISO/IEC 27001</span>
              <span className="text-[10px] text-[#64748B]">Information Security</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E5EAF1] shadow-2xs gf-card-lift hover:border-indigo-500/35">
              <Shield className="mx-auto text-indigo-600 mb-2" size={24} />
              <span className="font-bold text-[#142B4A] block">CCPA / CPRA</span>
              <span className="text-[10px] text-[#64748B]">Consumer Privacy Rights</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E5EAF1] shadow-2xs gf-card-lift hover:border-teal-500/35">
              <HeartHandshake className="mx-auto text-teal-600 mb-2" size={24} />
              <span className="font-bold text-[#142B4A] block">HIPAA Security</span>
              <span className="text-[10px] text-[#64748B]">TLS 1.3 & At-Rest Encryption</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= BOTTOM CTA */}
      <section className="py-20 bg-[#142B4A] text-white relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-gradient-to-br from-[#FF6B2C]/25 via-[#2563EB]/15 to-transparent blur-3xl gf-aurora" />
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center space-y-6 relative">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
            Ready for World-Class Support & CRM?
          </h2>
          <p className="text-sm sm:text-base text-neutral-300 max-w-xl mx-auto">
            Experience the modern customer support and sales platform built for enterprise reliability.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/signup"
              className="px-6 py-3.5 rounded-2xl bg-[#FF6B2C] hover:bg-[#EA580C] text-white font-bold text-sm shadow-lg shadow-[#FF6B2C]/30 transition"
            >
              Start Free Trial Now
            </Link>
            <Link
              to="/login"
              className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 transition"
            >
              Sign In to Existing Account
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================= FOOTER */}
      <footer className="border-t border-[#E5EAF1] bg-white py-12 text-xs text-[#64748B]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/brand/gofox-fox-icon.png" alt="GoFox" className="size-6 object-contain" />
            <span className="font-bold text-[#142B4A]">GoFox CRM &amp; Support 360</span>
            <span>· © 2026 GoFox Technologies Ltd. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/support" className="hover:text-[#142B4A]">Support Operations</Link>
            <Link to="/settings/compliance" className="hover:text-[#142B4A]">Compliance Hub</Link>
            <Link to="/support/kb" className="hover:text-[#142B4A]">Knowledge Base</Link>
            <Link to="/login" className="hover:text-[#142B4A]">Sign In</Link>
          </div>
        </div>
      </footer>

      {/* ================================================================= FLOATING LIVE CHAT MESSENGER MODAL */}
      {demoChatOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end sm:pr-8 pb-4 sm:pb-8 bg-black/40 backdrop-blur-xs"
          onClick={() => setDemoChatOpen(false)}
        >
          <div
            className="w-full sm:w-[380px] rounded-3xl border border-[#E5EAF1] bg-white shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Messenger Header */}
            <div className="bg-[#142B4A] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-full bg-white p-1 flex items-center justify-center shadow-xs">
                  <img src="/brand/gofox-fox-icon.png" alt="Foxy AI" className="size-full object-contain" />
                </div>
                <div>
                  <div className="text-xs font-bold">Foxy AI Live Support</div>
                  <div className="text-[10px] text-emerald-400">● Live Agents &amp; AI Bot Online</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDemoChatOpen(false)}
                className="text-white/70 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Chat Body */}
            <div className="p-4 h-[300px] bg-[#F7F9FC] space-y-2.5 overflow-y-auto text-xs">
              {demoChatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-2xl leading-relaxed text-[11.5px] max-w-[85%] ${
                    msg.isBot
                      ? 'mr-auto bg-purple-50 text-purple-950 border border-purple-200 rounded-tl-xs'
                      : 'ml-auto bg-[#FF6B2C] text-white rounded-tr-xs'
                  }`}
                >
                  <div className="text-[9px] opacity-75 mb-0.5 font-bold">{msg.sender}</div>
                  <div>{msg.text}</div>
                </div>
              ))}
            </div>

            {/* Input Composer */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-[#E5EAF1] bg-white flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about features, pricing, or APIs…"
                className="flex-1 text-xs text-[#142B4A] bg-[#F7F9FC] border border-[#E5EAF1] rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#FF6B2C]"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="size-8 rounded-xl bg-[#FF6B2C] text-white flex items-center justify-center shadow-xs hover:bg-[#EA580C] disabled:opacity-40 cursor-pointer"
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Floating Scroll-to-Top + Foxy AI Bot Dock at Bottom-Right */
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
          {showScrollTop && (
            <button
              type="button"
              onClick={scrollToTop}
              className="size-11 rounded-full bg-white/95 backdrop-blur-md border border-[#E5EAF1] text-[#142B4A] shadow-lg hover:shadow-xl hover:-translate-y-0.5 hover:border-[#FF6B2C]/40 hover:text-[#FF6B2C] transition-all duration-200 flex items-center justify-center cursor-pointer gf-fade-up"
              title="Scroll back to top"
              aria-label="Scroll back to top"
            >
              <ArrowUp size={18} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setDemoChatOpen(true)}
            className="group relative flex items-center gap-2.5 rounded-full bg-[#142B4A] hover:bg-[#1E3A63] text-white pl-2 pr-4 py-2 shadow-2xl hover:scale-[1.03] transition-all duration-200 cursor-pointer gf-pulse-ring border border-white/15"
            title="Chat with Foxy AI Bot"
            aria-label="Chat with Foxy AI Bot"
          >
            <span className="relative flex size-10 items-center justify-center rounded-full bg-white p-1.5 shadow-sm">
              <img src="/brand/gofox-fox-icon.png" alt="Foxy AI Bot" className="size-full object-contain" />
              <span className="absolute -top-0.5 -right-0.5 size-3 bg-emerald-500 rounded-full border-2 border-white" />
            </span>
            <span className="flex flex-col text-left">
              <span className="text-[12px] font-bold leading-tight">Foxy AI Bot</span>
              <span className="text-[10px] text-emerald-300 font-medium leading-tight">Online · Ask anything</span>
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
