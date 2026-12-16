import { useState } from 'react'
import { ArrowRight, Bot, CheckCircle2, ChevronDown, ChevronRight, Circle, FileText, Layers, Mail, MessageSquare, Mic, Phone, Sparkles, Target } from 'lucide-react'
import { Link, useNavigate } from '../lib/router'
import { useApp, useFetch } from '../lib/app-context'
import { money } from '../lib/format'
import { cx } from '../components/ui'

export function ExplorePage() {
  const { me, meta, toast } = useApp()
  const navigate = useNavigate()
  const [essentialsOpen, setEssentialsOpen] = useState(true)
  const [expandedCard, setExpandedCard] = useState<string | null>('leads-pipelines')

  const contactsCount = meta?.contacts?.length ?? 0
  const dealsCount = meta?.deals?.length ?? 0
  const usersCount = meta?.users?.length ?? 0
  const emailAccounts = useFetch<{ accounts?: any[] }>('/api/email/accounts')
  const homeRes = useFetch<any>('/api/dashboards/home?days=30d')
  const hasConnectedEmail = (emailAccounts.data?.accounts?.length ?? 0) > 0

  const currency = me?.currency ?? meta?.currentUser?.currency ?? 'USD'
  const counts = (homeRes.data?.counts ?? {}) as Record<string, number>
  const pipelineValue = Number(counts.pipeline_value || 0)
  const wonValue = Number(counts.won_value || 0)
  const openDeals = Number(counts.open_deals || 0)
  const leadsCount = Number(counts.leads || 0)
  const wonDeals = Number(counts.won_deals || 0)
  const lostDeals = Number(counts.lost_deals || 0)
  const winRate = wonDeals + lostDeals > 0 ? `${Math.round((wonDeals / (wonDeals + lostDeals)) * 1000) / 10}%` : '—'

  const checklist = [
    {
      id: 'account',
      label: 'Create your GoFox workspace',
      done: Boolean(me?.id),
      to: '/settings/general',
    },
    {
      id: 'email-cal',
      label: 'Connect your email and calendar',
      done: hasConnectedEmail,
      to: '/settings/email',
    },
    {
      id: 'leads',
      label: 'Explore your lead board',
      done: dealsCount > 0,
      to: '/leads',
    },
    {
      id: 'import',
      label: 'Import your data',
      done: contactsCount > 0,
      to: '/settings/import',
    },
    {
      id: 'teammate',
      label: 'Invite a teammate',
      done: usersCount > 1,
      to: '/settings/users',
    },
  ]

  const completedCount = checklist.filter((c) => c.done).length

  const exploreCards = [
    {
      id: 'leads-pipelines',
      title: 'Get started with leads and pipelines',
      desc: "Try GoFox's speedy lead board and powerful automation so you never miss the follow-up.",
      status: dealsCount > 0 ? 'In progress' : 'To explore',
      icon: <Target size={18} className="text-emerald-600" />,
      bg: 'bg-emerald-50',
      actions: [
        { label: 'Create or customize a pipeline', to: '/sales/deals', done: (meta?.pipelines?.length ?? 0) > 0 },
        { label: 'Add your first lead or deal', to: '/leads', done: dealsCount > 0 },
        { label: 'Report on leads & pipeline', to: '/reports', done: false },
      ],
    },
    {
      id: 'forms-chat',
      title: 'Capture leads with forms and chatbot',
      desc: 'Convert your web visitors with embedded forms and a live support bot.',
      status: (meta?.forms?.length ?? 0) > 0 ? 'In progress' : 'To explore',
      icon: <MessageSquare size={18} className="text-purple-600" />,
      bg: 'bg-purple-50',
      actions: [
        { label: 'Build a lead capture form', to: '/marketing/forms', done: (meta?.forms?.length ?? 0) > 0 },
        { label: 'Configure website chatbot widget', to: '/support/chat-settings', done: false },
      ],
    },
    {
      id: 'emails',
      title: 'Send emails that get noticed',
      desc: 'Use broadcasts to market to entire audiences, or craft personal sequences for each rep.',
      status: (meta?.templates?.length ?? 0) > 0 ? 'In progress' : 'To explore',
      icon: <Mail size={18} className="text-sky-600" />,
      bg: 'bg-sky-50',
      actions: [
        { label: 'Create an email broadcast', to: '/marketing/campaigns', done: false },
        { label: 'Launch a smart sequence', to: '/marketing/sequences', done: (meta?.sequences?.length ?? 0) > 0 },
      ],
    },
    {
      id: 'calls-meetings',
      title: 'Make phone calls and sync video meetings',
      desc: 'Automatic activity logging & summaries with click-to-call, phone, and meeting integrations.',
      status: 'To explore',
      icon: <Phone size={18} className="text-indigo-600" />,
      bg: 'bg-indigo-50',
      actions: [
        { label: 'Configure phone settings', to: '/settings/phone', done: false },
        { label: 'Connect Zoom / Google Meet / Teams', to: '/settings/meetings', done: false },
      ],
    },
    {
      id: 'organize',
      title: 'Get your data organized',
      desc: 'Use simple tags and activity types, or craft the custom fields that fit your business.',
      status: 'To explore',
      icon: <Layers size={18} className="text-violet-600" />,
      bg: 'bg-violet-50',
      actions: [
        { label: 'Manage custom fields', to: '/settings/custom-fields', done: false },
        { label: 'Configure tags & sources', to: '/settings/tags', done: false },
      ],
    },
    {
      id: 'proposals-invoices',
      title: 'Create proposals & invoices',
      desc: "Create quotes from a deal with one click. Track when they're opened and approved.",
      status: (meta?.documents?.length ?? 0) > 0 ? 'In progress' : 'To explore',
      icon: <FileText size={18} className="text-emerald-700" />,
      bg: 'bg-emerald-50',
      actions: [
        { label: 'Create a quote', to: '/sales/quotes', done: (meta?.documents?.length ?? 0) > 0 },
        { label: 'Manage invoices', to: '/sales/invoices', done: false },
      ],
    },
  ]

  const progressPct = Math.round((completedCount / checklist.length) * 100)
  const firstName = me?.name?.split(' ')[0] || 'there'

  return (
    <div className="anim-view -mx-5 -my-5 lg:-mx-8">
      {/* Executive Enterprise Welcome Banner */}
      <div className="foxy-banner border-b border-orange-100/80 px-6 sm:px-8 py-8 sm:py-9">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-700 text-[11px] font-semibold mb-3 border border-orange-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              GoFox CRM Enterprise · Live Workspace
            </span>
            <h1 className="font-display text-3xl sm:text-[36px] font-bold text-slate-900 tracking-tight leading-tight">
              Welcome to GoFox CRM, {firstName}!
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              Learn the essentials, knock out quick wins, and watch your revenue pipeline come to life — one smart step at a time.
            </p>

            {/* Live 4-KPI Executive Snapshot Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => navigate('/sales/deals')}
                className="kpi-glass rounded-xl px-3 py-2.5 text-left cursor-pointer"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Pipeline</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">{money(pipelineValue, currency, true)}</div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/leads')}
                className="kpi-glass rounded-xl px-3 py-2.5 text-left cursor-pointer"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Active Leads</div>
                <div className="text-sm font-bold text-orange-600 tabular-nums mt-0.5">{leadsCount} Active</div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/sales')}
                className="kpi-glass rounded-xl px-3 py-2.5 text-left cursor-pointer"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Open Deals</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">{openDeals} Open</div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/settings/ai-features')}
                className="kpi-glass rounded-xl px-3 py-2.5 text-left cursor-pointer"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Win Rate</div>
                <div className="text-sm font-bold text-emerald-600 tabular-nums mt-0.5">{winRate}</div>
              </button>
            </div>
          </div>

          {/* Interactive Revenue Command Orbit & Kinetic Telemetry Cluster */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              navigate('/sales')
              toast('Opening Sales Command Dashboard', 'info')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                navigate('/sales')
              }
            }}
            className="shrink-0 w-80 h-52 flex items-center justify-center relative cursor-pointer group"
          >
            <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute -top-2 right-3 bg-slate-900 text-white text-[11px] font-medium px-2.5 py-1 rounded-full shadow-lg z-20 pointer-events-none">
              Open Revenue Command →
            </div>
            <svg viewBox="0 0 320 205" className="w-full h-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="gfSparkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F97316" />
                  <stop offset="55%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#0EA5E9" />
                </linearGradient>
                <linearGradient id="gfAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
                <filter id="gfCardShadow" x="-15%" y="-15%" width="130%" height="140%">
                  <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0F172A" floodOpacity="0.09" />
                </filter>
              </defs>

              {/* Orbital Telemetry Rings */}
              <g className="anim-orbit">
                <circle cx="160" cy="102" r="88" fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="5 7" opacity="0.75" />
                <circle cx="160" cy="14" r="4.5" fill="#F97316" />
                <circle cx="248" cy="102" r="3.5" fill="#0EA5E9" />
              </g>
              <g className="anim-orbit-rev">
                <circle cx="160" cy="102" r="66" fill="none" stroke="#FED7AA" strokeWidth="1.2" strokeDasharray="10 6" opacity="0.8" />
                <circle cx="94" cy="102" r="4" fill="#10B981" />
              </g>

              {/* Floating Left Deal Card */}
              <g className="anim-float" filter="url(#gfCardShadow)">
                <rect x="-4" y="22" width="88" height="56" rx="11" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
                <rect x="-4" y="22" width="88" height="19" rx="9" fill="#0F172A" />
                <text x="7" y="34" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  {openDeals} Open Deals
                </text>
                <circle cx="75" cy="31.5" r="3" fill="#10B981" />
                <polyline
                  points="6,66 20,58 34,62 49,49 72,45"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              {/* Floating Right AI Copilot Pill */}
              <g className="anim-float-alt" filter="url(#gfCardShadow)">
                <rect x="226" y="18" width="90" height="52" rx="11" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
                <circle cx="243" cy="36" r="8.5" fill="#FFF7ED" />
                <path d="M243 31 L244.5 34.5 L248 36 L244.5 37.5 L243 41 L241.5 37.5 L238 36 L241.5 34.5 Z" fill="#F97316" />
                <rect x="256" y="31" width="46" height="5" rx="2.5" fill="#1E293B" />
                <rect x="256" y="40" width="34" height="4" rx="2" fill="#94A3B8" />
                <rect x="236" y="54" width="68" height="5" rx="2.5" fill="#E0F2FE" />
              </g>

              {/* Central Executive Revenue Velocity Card */}
              <g filter="url(#gfCardShadow)">
                <rect x="66" y="54" width="188" height="114" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
                <text x="82" y="75" fontSize="9" fontWeight="600" fill="#64748B">
                  CLOSED-WON REVENUE
                </text>
                <rect x="196" y="64" width="44" height="16" rx="8" fill="#DCFCE7" />
                <text x="204" y="75" fontSize="8.5" fontWeight="700" fill="#15803D">
                  {winRate}
                </text>
                <text x="82" y="99" fontSize="19" fontWeight="700" fill="#0F172A">
                  {money(wonValue, currency, true)}
                </text>
                <path
                  d="M82 148 L108 138 L134 142 L162 124 L190 128 L216 112 L238 106 L238 154 L82 154 Z"
                  fill="url(#gfAreaGrad)"
                />
                <path
                  d="M82 148 L108 138 L134 142 L162 124 L190 128 L216 112 L238 106"
                  fill="none"
                  stroke="url(#gfSparkGrad)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="anim-spark"
                />
                <circle cx="238" cy="106" r="4" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.5" />
              </g>
            </svg>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-8 space-y-10">
        {/* Tailored for you */}
        <section className="stagger" style={{ animationDelay: '0.05s' }}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Tailored for you</h2>
              <p className="text-xs text-slate-500">GoFox essentials — quick setup checklist</p>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-orange-600 tabular-nums">{progressPct}% complete</span>
              <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full progress-foxy rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
              </div>
              <button
                type="button"
                onClick={() => setEssentialsOpen((v) => !v)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Toggle checklist"
              >
                <ChevronDown size={15} className={cx('transition-transform', essentialsOpen && 'rotate-180')} />
              </button>
            </div>
          </div>

          {essentialsOpen && (
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-xs overflow-hidden">
              {checklist.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className="flex w-full items-center justify-between px-4 py-3 hover:bg-orange-50/30 transition group text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cx(
                        'w-5 h-5 rounded-full flex items-center justify-center border transition shrink-0',
                        item.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 group-hover:border-orange-500 text-transparent'
                      )}
                    >
                      <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M3 8.5 L6.5 12 L13 4.5" className={item.done ? 'anim-check' : ''} />
                      </svg>
                    </span>
                    <span className={cx('text-xs sm:text-sm font-medium', item.done ? 'line-through text-slate-400' : 'text-slate-800')}>
                      {idx + 1}. {item.label}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-orange-600 group-hover:text-orange-700 flex items-center gap-1">
                    <span>{item.done ? 'Review' : 'Start'}</span>
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Explore further */}
        <section className="stagger" style={{ animationDelay: '0.12s' }}>
          <h2 className="text-base font-semibold text-slate-900 mb-3">Explore further</h2>
          <div className="space-y-2.5">
            {exploreCards.map((card) => {
              const open = expandedCard === card.id
              return (
                <div key={card.id} className="border border-slate-200 rounded-xl bg-white overflow-hidden transition">
                  <button
                    type="button"
                    onClick={() => setExpandedCard(open ? null : card.id)}
                    className="flex w-full items-center justify-between px-4 py-3.5 hover:bg-slate-50 transition text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/60', card.bg)}>
                        {card.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900">{card.title}</div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">{card.desc}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={cx(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-medium border',
                          card.status === 'In progress'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        )}
                      >
                        {card.status}
                      </span>
                      <ChevronDown size={16} className={cx('text-slate-400 transition-transform', open && 'rotate-180')} />
                    </div>
                  </button>
                  {open && (
                    <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 space-y-2 anim-view">
                      {card.actions.map((act) => (
                        <button
                          key={act.to}
                          type="button"
                          onClick={() => navigate(act.to)}
                          className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-slate-700 hover:border-orange-300 hover:text-orange-700 transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            {act.done ? (
                              <CheckCircle2 size={14} className="text-emerald-600" />
                            ) : (
                              <Circle size={14} className="text-slate-300" />
                            )}
                            {act.label}
                          </span>
                          <ArrowRight size={13} className="text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* GoFox AI Discovery */}
        <section className="stagger" style={{ animationDelay: '0.18s' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-orange-500" />
              <h2 className="text-base font-semibold text-slate-900">GoFox AI</h2>
            </div>
            <Link to="/settings/ai-features" className="text-xs font-medium text-orange-600 hover:underline flex items-center gap-1">
              <span>See all features</span>
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: 'Lead researcher',
                desc: 'Get fast, focused context the moment a lead hits your CRM.',
                icon: <Sparkles size={16} className="text-orange-600" />,
                to: '/ai',
              },
              {
                title: 'Email reply starter',
                desc: 'Get smart reply suggestions directly inside GoFox CRM.',
                icon: <Mail size={16} className="text-orange-600" />,
                to: '/sales/inbox',
              },
              {
                title: 'Note transcriber',
                desc: 'Turn meeting notes and activity logs into concise summaries.',
                icon: <Mic size={16} className="text-orange-600" />,
                to: '/ai',
              },
            ].map((aiCard) => (
              <button
                key={aiCard.title}
                type="button"
                onClick={() => navigate(aiCard.to)}
                className="card-foxy rounded-xl border border-slate-200 bg-white p-4 text-left cursor-pointer flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center mb-3">{aiCard.icon}</div>
                  <div className="text-sm font-semibold text-slate-900">{aiCard.title}</div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{aiCard.desc}</p>
                </div>
                <span className="text-xs font-medium text-orange-600">Explore →</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Kinetic Coastal & Alpine Horizon */}
      <div className="w-full overflow-hidden mt-4 border-t border-slate-100">
        <svg viewBox="0 0 1200 230" className="w-full h-48 sm:h-60 block" preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id="gfSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <linearGradient id="gfLakeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
            <linearGradient id="gfBeaconGrad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="1200" height="230" fill="url(#gfSkyGrad)" />

          {/* Drifting Clouds */}
          <g className="anim-cloud" opacity="0.78">
            <path d="M20 42 Q35 28 55 36 Q72 24 90 38 Q106 38 106 50 L14 50 Q8 42 20 42 Z" fill="#FFFFFF" />
          </g>
          <g className="anim-cloud" style={{ animationDelay: '-18s' }} opacity="0.65">
            <path d="M20 68 Q32 56 48 62 Q64 52 78 64 Q92 64 92 74 L14 74 Q10 68 20 68 Z" fill="#FFFFFF" />
          </g>

          {/* Soaring Coastal Birds */}
          <g className="anim-birds">
            <path d="M220 56 Q226 49 232 56 Q238 49 244 56" fill="none" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M250 48 Q255 42 260 48 Q265 42 270 48" fill="none" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M236 66 Q240 61 244 66 Q248 61 252 66" fill="none" stroke="#64748B" strokeWidth="1.3" strokeLinecap="round" />
          </g>

          {/* Distant Alpine Mountains */}
          <path d="M460 185 L620 75 L760 155 L910 42 L1140 185 Z" fill="#DBEAFE" />
          <path d="M760 155 L910 42 L1010 185 Z" fill="#BFDBFE" opacity="0.6" />

          {/* Back Green Hills */}
          <path d="M0 152 Q180 88 410 138 T820 152 L0 152 Z" fill="#86EFAC" />
          <path d="M740 158 Q960 98 1200 132 L1200 158 Z" fill="#4ADE80" />

          {/* Crystal Lake */}
          <rect x="0" y="148" width="1200" height="82" fill="url(#gfLakeGrad)" />
          <line x1="380" y1="176" x2="450" y2="176" stroke="#DBEAFE" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <line x1="560" y1="194" x2="640" y2="194" stroke="#DBEAFE" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          <line x1="470" y1="164" x2="518" y2="164" stroke="#EFF6FF" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />

          {/* Distant Sailboat */}
          <g className="anim-sail-far">
            <polygon points="0,150 20,150 17,154 3,154" fill="#334155" />
            <polygon points="10,132 10,149 2,149" fill="#FFFFFF" />
            <polygon points="11,135 11,149 18,149" fill="#38BDF8" />
          </g>

          {/* Peninsula Lighthouse & Sweeping Beacon */}
          <g>
            <polygon points="738,110 850,90 850,130" fill="url(#gfBeaconGrad)" className="anim-beacon" />
            <rect x="733" y="114" width="10" height="36" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
            <rect x="733" y="124" width="10" height="8" fill="#F97316" />
            <rect x="731" y="108" width="14" height="7" rx="2" fill="#0F172A" />
            <circle cx="738" cy="111.5" r="2.5" fill="#FDE047" />
          </g>

          {/* Foreground Regatta Sailboat */}
          <g className="anim-sail">
            <polygon points="0,148 34,148 28,156 5,156" fill="#1E293B" />
            <polygon points="16,115 16,146 2,146" fill="#FFFFFF" />
            <polygon points="18,120 18,146 31,146" fill="#F97316" />
            <line x1="16" y1="115" x2="16" y2="148" stroke="#0F172A" strokeWidth="1.5" />
          </g>

          {/* Wooden Pier */}
          <rect x="615" y="160" width="84" height="5" fill="#B45309" />
          <rect x="625" y="160" width="4" height="18" fill="#78350F" />
          <rect x="655" y="160" width="4" height="18" fill="#78350F" />
          <rect x="685" y="160" width="4" height="18" fill="#78350F" />

          {/* Right Green Headland & Swaying Tree */}
          <path d="M680 230 Q940 120 1200 96 L1200 230 Z" fill="#16A34A" />
          <g className="anim-sway" style={{ transformOrigin: '973px 156px' }}>
            <rect x="970" y="132" width="7" height="24" fill="#78350F" />
            <circle cx="973.5" cy="122" r="18" fill="#15803D" />
          </g>

          {/* Lakeside Pine Trees */}
          <polygon points="256,175 270,122 284,175" fill="#14532D" />
          <polygon points="282,182 300,128 318,182" fill="#166534" />

          {/* Foreground Left Rolling Hill & Swaying Oak Tree */}
          <path d="M0 168 Q250 132 610 230 L0 230 Z" fill="#22C55E" />
          <g className="anim-sway" style={{ transformOrigin: '117px 192px', animationDelay: '-2s' }}>
            <rect x="112" y="156" width="10" height="36" fill="#78350F" />
            <circle cx="117" cy="144" r="26" fill="#15803D" />
          </g>

          {/* Drifting Golden Fireflies */}
          <circle cx="210" cy="128" r="2.8" fill="#FACC15" className="anim-firefly" />
          <circle cx="480" cy="112" r="2.5" fill="#F97316" className="anim-firefly" style={{ animationDelay: '1.4s' }} />
          <circle cx="840" cy="116" r="2.8" fill="#FACC15" className="anim-firefly" style={{ animationDelay: '0.8s' }} />
        </svg>
      </div>
    </div>
  )
}

export function GoFoxAiPage() {
  const navigate = useNavigate()
  const [prompt, setPrompt] = useState('')
  const [reply, setReply] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runAi = async (text: string) => {
    const q = text.trim()
    if (!q || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q }),
      })
      const json = (await res.json().catch(() => ({}))) as { reply?: string; error?: { message?: string }; data?: { reply?: string } }
      if (!res.ok) {
        setError(json?.error?.message || 'AI provider not configured for this workspace.')
      } else {
        setReply(json?.reply || json?.data?.reply || JSON.stringify(json))
      }
    } catch (err: any) {
      setError(err?.message || 'Network error calling AI assistant.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10 anim-view">
      <div className="foxy-banner rounded-xl border border-orange-100/80 px-6 py-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold text-slate-900 tracking-tight">GoFox AI</h1>
          <p className="text-[13px] text-slate-600 mt-0.5">AI-assisted lead research, reply drafting, timeline summaries, and smart reporting.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/settings/ai-features')}
          className="btn-foxy rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Manage AI Features
        </button>
      </div>

      <div className="card-foxy rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-slate-900">
          <Bot size={17} className="text-indigo-600" />
          <span>Ask GoFox AI</span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Summarize open pipeline, draft a follow-up email, or research a lead..."
            className="flex-1 h-9 rounded-md border border-slate-300 px-3 text-[13px] focus:outline-none focus:border-sky-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter') void runAi(prompt)
            }}
          />
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => void runAi(prompt)}
            className="h-9 rounded-md bg-sky-600 px-4 text-[13px] font-medium text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Thinking…' : 'Ask AI'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            'Summarize my open deals and next follow-ups',
            'Draft a discovery call follow-up email',
            'Which leads need attention this week?',
          ].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setPrompt(chip)
                void runAi(chip)
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11.5px] text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>
        {error && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-800">
            {error}
          </div>
        )}
        {reply && (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-[13px] text-slate-800 whitespace-pre-wrap leading-relaxed">
            {reply}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: 'Lead researcher', desc: 'Company & contact enrichment brief on every lead.', to: '/leads' },
          { title: 'Email reply starter', desc: 'Context-aware reply drafts inside your Inbox.', to: '/sales/inbox' },
          { title: 'One-click campaign builder', desc: 'Generate broadcast copy and subject lines.', to: '/marketing/campaigns' },
        ].map((item) => (
          <Link
            key={item.title}
            to={item.to}
            className="rounded-lg border border-slate-200 bg-white p-4 hover:border-sky-300 transition space-y-1.5"
          >
            <div className="text-[13.5px] font-semibold text-slate-900">{item.title}</div>
            <p className="text-[12px] text-slate-500">{item.desc}</p>
            <div className="text-[12px] font-medium text-sky-600 pt-1">Open →</div>
          </Link>
        ))}
      </div>
    </div>
  )
}
