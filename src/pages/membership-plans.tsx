import { useState, useMemo } from 'react'
import {
  Check,
  Minus,
  Sparkles,
  Zap,
  Shield,
  HelpCircle,
  Users,
  CreditCard,
  ArrowRight,
  LogOut,
  Building2,
  Lock,
  Search,
  Filter,
  ChevronDown,
  Layers,
  CheckCircle2,
  PhoneCall,
  Bot,
} from 'lucide-react'
import {
  COMMERCIAL_PLANS,
  type ProductFamily,
  type PlanTier,
  type BillingFrequency,
  calculatePlanTotal,
  getPlan,
} from '../lib/commercial-plans'
import { useApp } from '../lib/app-context'
import { post } from '../lib/api'
import { useNavigate } from '../lib/router'
import { Button, Modal, Spinner, cx } from '../components/ui'

interface FeatureDefinition {
  id: string
  label: string
  category: 'capacity' | 'marketing' | 'sales' | 'support' | 'enterprise'
  description?: string
  values: [any, any, any, any] // Launch, Core, Prime, Elite
}

const COMPARISON_FEATURES: FeatureDefinition[] = [
  // 1. Capacity & Seats
  { id: 'seats', label: 'Included User Seats', category: 'capacity', description: 'Base team members included without extra seat charges', values: ['5 seats', '1 seat', '2 seats', '2 seats'] },
  { id: 'add_seat', label: 'Additional User Seat Cost', category: 'capacity', description: 'Monthly cost per extra seat added to your team', values: ['N/A', '$8.31/mo', '$20.00/mo', '$32.00/mo'] },
  { id: 'contacts', label: 'Active Contacts Capacity', category: 'capacity', description: 'Total stored customer and prospect profiles in CRM', values: ['250', '2,500', '15,000', '100,000'] },
  { id: 'leads', label: 'Monthly Leads Ingestion', category: 'capacity', description: 'Number of new inbound leads captured per month', values: ['100', '1,000', '5,000', '10,000'] },
  { id: 'companies', label: 'Account Companies', category: 'capacity', description: 'Maximum organizations and account hierarchies', values: ['250', '2,500', '15,000', '100,000'] },
  { id: 'storage', label: 'Cloud Storage Capacity', category: 'capacity', description: 'Secure attachment, PDF proposal and asset storage', values: ['512 MB', '2 GB', '10 GB', '30 GB'] },

  // 2. Marketing & Automation
  { id: 'email_sends', label: 'Marketing Email Sends / Month', category: 'marketing', description: 'Mass email, broadcast and newsletter volume', values: ['500', '5,000', '30,000', '200,000'] },
  { id: 'sequences', label: 'Active Drip Email Sequences', category: 'marketing', description: 'Autonomous multi-step email nurture tracks', values: ['5', '10', '50', '100'] },
  { id: 'email_ab', label: 'Email Subject & Content A/B Testing', category: 'marketing', description: 'Compare split variants to optimize open and click rates', values: [false, false, true, true] },
  { id: 'ai_templates', label: 'AI Email & Copy Generator', category: 'marketing', description: 'GoFox AI studio for generating responsive templates', values: [true, true, true, true] },
  { id: 'ai_forms', label: 'AI Interactive Lead Forms', category: 'marketing', description: 'Embeddable dynamic capture widgets with conditional logic', values: ['5', '20', '50', '100'] },
  { id: 'campaigns', label: 'Multi-Channel Email Campaigns', category: 'marketing', description: 'Simultaneous scheduled promotional and lifecycle campaigns', values: ['3', '20', '50', '100'] },
  { id: 'landing_pages', label: 'AI High-Converting Landing Pages', category: 'marketing', description: 'Full-screen studio drag-and-drop page builder', values: ['1', '10', '25', '50'] },
  { id: 'page_ab', label: 'Landing Page A/B Split Testing', category: 'marketing', description: 'Live split traffic variants with automatic conversion routing', values: [false, false, '10', '20'] },
  { id: 'custom_domain', label: 'Custom Domain (Forms & Pages)', category: 'marketing', description: 'Connect your own brand domain with automatic SSL certificates', values: [false, true, true, true] },
  { id: 'mktg_workflows', label: 'Autonomous Marketing Workflows', category: 'marketing', description: 'Trigger-action behavioral workflows with visual node canvas', values: [false, '10', '10', '50'] },
  { id: 'social_suite', label: 'Social Media Management & Ads', category: 'marketing', description: 'Publish and schedule across LinkedIn, X, Meta and Google Ads', values: [false, true, true, true] },

  // 3. Sales CRM & Deals
  { id: 'deal_milestones', label: 'Custom Deal Stages & Milestones', category: 'sales', description: 'Tailored pipeline stages with probability multipliers', values: [false, false, true, true] },
  { id: 'lead_scoring', label: 'Predictive Lead Scoring Engine', category: 'sales', description: 'Real-time AI behavioral activity scoring for warm leads', values: [false, false, true, true] },
  { id: 'deal_tracks', label: 'Multiple Deal Tracks / Pipelines', category: 'sales', description: 'Separate sales tracks for Enterprise, SMB, and Renewals', values: [false, false, true, true] },
  { id: 'multi_currency', label: 'Multi-Currency Deal Quoting', category: 'sales', description: 'Real-time forex exchange rates and localized billing currencies', values: [false, false, true, true] },
  { id: 'calendar', label: 'Meeting Scheduling & Calendar Sync', category: 'sales', description: 'Self-serve booking links with Google and Outlook synchronization', values: [true, true, true, true] },
  { id: 'call_logging', label: 'Call Logging & Telephony Integration', category: 'sales', description: 'One-click dialer, call recording notes and outcome tags', values: [false, true, true, true] },
  { id: 'proposals_quotes', label: 'Products, Proposals & CPQ Quotes', category: 'sales', description: 'Dynamic catalog with discount approvals and e-signatures', values: [false, true, true, true] },
  { id: 'invoices', label: 'Invoices & Stripe Payment Gateway', category: 'sales', description: 'Send invoices with online pay links and automated receipting', values: [false, true, true, true] },
  { id: 'email_sync', label: 'Two-Way Gmail / Outlook 365 Sync', category: 'sales', description: 'Full bidirectional thread tracking and open rate telemetry', values: [false, true, true, true] },
  { id: 'sales_workflows', label: 'AI Sales Automations & Workflows', category: 'sales', description: 'Auto-assign deals, trigger SLA reminders and update stages', values: [false, '10', '10', '50'] },

  // 4. Support & AI Helpdesk
  { id: 'tickets', label: 'Helpdesk Ticketing Management', category: 'support', description: 'Unified multi-channel ticket inbox with SLA timers', values: [true, true, true, true] },
  { id: 'ticket_views', label: 'Custom Saved Ticket Views', category: 'support', description: 'Personalized filters and segmented queues for tier-1 and tier-2', values: ['5', '10', '50', '100'] },
  { id: 'ticket_macros', label: 'Ticket Automation Macros', category: 'support', description: 'Single-click mass triage, tag and auto-response execution', values: [false, '10', '50', '100'] },
  { id: 'agent_groups', label: 'Agent Routing Groups & Tiers', category: 'support', description: 'Auto-dispatch tickets to specialized engineering or billing teams', values: [false, '10', '50', '100'] },
  { id: 'canned_responses', label: 'Templated Canned Responses', category: 'support', description: 'Pre-approved snippet shortcuts with dynamic placeholder tokens', values: [false, '10', '50', 'Unlimited'] },
  { id: 'live_chat_ai', label: 'Live Chat with Autonomous AI Bot', category: 'support', description: 'Customer-facing web widget with instant vector-search answers', values: [false, true, true, true] },
  { id: 'knowledge_base', label: 'Public Knowledge Base & Help Docs', category: 'support', description: 'SEO-optimized articles, categories, and self-service portal', values: [false, true, true, true] },
  { id: 'notifications', label: 'Real-Time Desktop & Push Notifications', category: 'support', description: 'Instant alerts on new tickets, VIP replies, and mentions', values: [true, true, true, true] },

  // 5. Enterprise & Security
  { id: 'sso', label: 'Enterprise Single Sign-On (SAML / SSO)', category: 'enterprise', description: 'Okta, Google Workspace, Azure AD enterprise identity', values: [false, false, true, true] },
  { id: 'rbac', label: 'Role-Based Access Control (RBAC)', category: 'enterprise', description: 'Custom role privileges, module hiding, and data governance', values: [false, false, true, true] },
  { id: 'api_webhooks', label: 'REST API & Real-Time Webhooks', category: 'enterprise', description: 'Programmatic access to contacts, deals, and event subscriptions', values: [false, true, true, true] },
  { id: 'ai_credits', label: 'Monthly AI Copilot Tokens / Credits', category: 'enterprise', description: 'Included monthly credits for copy, summaries, and forecasts', values: ['—', '500', '500', '2,000'] },
  { id: 'whatsapp', label: 'WhatsApp Business Messages / Month', category: 'enterprise', description: 'Direct WhatsApp broadcast and transactional notifications', values: ['—', '100', '1,000', '2,500'] },
  { id: 'account_manager', label: 'Dedicated Account Manager', category: 'enterprise', description: 'Named enterprise customer success manager with monthly reviews', values: [false, false, false, true] },
  { id: 'uptime_sla', label: '99.9% Uptime Financial SLA', category: 'enterprise', description: 'Contractually guaranteed platform availability with credits', values: [false, false, true, true] },
  { id: 'phone_support', label: '24/7 Phone & Urgent Escalation SLA', category: 'enterprise', description: 'Direct phone line and 1-hour critical response guarantee', values: [false, false, false, true] },
  { id: 'email_support', label: 'Standard Email & Ticket Support', category: 'enterprise', description: 'Business-hours support with 12-hour response guarantee', values: [true, true, true, true] },
]

export function MembershipPlansPage() {
  const { me, reload } = useApp()
  const navigate = useNavigate()

  const [family, setFamily] = useState<ProductFamily>('all-in-one')
  const [frequency, setFrequency] = useState<BillingFrequency>('biennial')
  const [coreUsers, setCoreUsers] = useState<number>(1)
  const [primeUsers, setPrimeUsers] = useState<number>(2)
  const [eliteUsers, setEliteUsers] = useState<number>(2)

  const [processingTier, setProcessingTier] = useState<PlanTier | null>(null)
  const [checkoutModal, setCheckoutModal] = useState<{
    tier: PlanTier
    summary: ReturnType<typeof calculatePlanTotal>
  } | null>(null)

  const [featureSearch, setFeatureSearch] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const userCounts = useMemo(() => ({
    launch: 5,
    core: coreUsers,
    prime: primeUsers,
    elite: eliteUsers,
  }), [coreUsers, primeUsers, eliteUsers])

  const plans = useMemo(() => [
    { tier: 'launch' as PlanTier, plan: getPlan(family, 'launch'), count: userCounts.launch },
    { tier: 'core' as PlanTier, plan: getPlan(family, 'core'), count: userCounts.core },
    { tier: 'prime' as PlanTier, plan: getPlan(family, 'prime'), count: userCounts.prime, selected: true },
    { tier: 'elite' as PlanTier, plan: getPlan(family, 'elite'), count: userCounts.elite },
  ], [family, userCounts])

  const filteredFeatures = useMemo(() => {
    return COMPARISON_FEATURES.filter((f) => {
      if (selectedCategory !== 'all' && f.category !== selectedCategory) return false
      if (featureSearch.trim()) {
        const query = featureSearch.toLowerCase()
        return (
          f.label.toLowerCase().includes(query) ||
          (f.description && f.description.toLowerCase().includes(query))
        )
      }
      return true
    })
  }, [selectedCategory, featureSearch])

  const handleSelectPlan = async (tier: PlanTier) => {
    const summary = calculatePlanTotal(family, tier, frequency, userCounts[tier])
    if (tier === 'launch') {
      setProcessingTier('launch')
      try {
        await post('/api/platform/subscriptions/activate', {
          family,
          tier,
          frequency,
          userCount: userCounts[tier],
        })
        reload()
        navigate('/app')
      } catch (e: any) {
        alert(e?.message || 'Failed to activate plan')
      } finally {
        setProcessingTier(null)
      }
      return
    }

    setCheckoutModal({ tier, summary })
  }

  const handleConfirmCheckout = async () => {
    if (!checkoutModal) return
    setProcessingTier(checkoutModal.tier)
    try {
      await post('/api/platform/subscriptions/activate', {
        family,
        tier: checkoutModal.tier,
        frequency,
        userCount: userCounts[checkoutModal.tier],
        amount: checkoutModal.summary.billedAmount,
      })
      setCheckoutModal(null)
      reload()
      navigate('/app')
    } catch (e: any) {
      alert(e?.message || 'Checkout failed')
    } finally {
      setProcessingTier(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#142B4A] pb-28 font-sans antialiased">
      {/* ----------------- Top Navigation Bar ----------------- */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md px-6 shadow-xs">
        <div className="flex items-center gap-3">
          <img src="/brand/gofox-foxy-logo.png" alt="GoFox Foxy" className="h-8 w-auto object-contain" />
          <div className="flex items-baseline gap-2 border-l border-[#E2E8F0] pl-3">
            <span className="rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-black text-[#FF641E] uppercase">
              Commercial Tier Matrix
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/app')}
            className="flex items-center gap-1.5 text-xs font-bold text-[#142B4A] hover:bg-slate-100 transition-colors shadow-2xs"
          >
            <span>Go to CRM Workspace</span>
            <ArrowRight size={13} />
          </Button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#142B4A] transition-colors px-2 py-1.5 rounded-lg hover:bg-slate-100"
          >
            <LogOut size={13} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* ----------------- Hero / Alert Section ----------------- */}
      <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-8">
        {/* Soft Notification Banner */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-900 font-bold">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-xs font-bold text-amber-950">
                14-Day Free Trial Notice & Subscription Selection
              </h2>
              <p className="mt-0.5 text-[11.5px] text-amber-800">
                Activate the free tier or pick a commercial plan to unlock full enterprise pipelines, marketing studios, and AI Copilot.
              </p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-100/90 border border-amber-300 px-3 py-1.5 text-[11.5px] font-bold text-amber-950">
            <span className="rounded-md bg-amber-950 px-1.5 py-0.5 text-[9.5px] font-black text-amber-300 uppercase">
              Special Promo
            </span>
            <span>Save 20% on Yearly, 40% on Biennial</span>
          </div>
        </div>

        {/* Hero Title */}
        <div className="mt-10 text-center max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#142B4A] leading-tight">
            Flexible, Scalable Plans for Modern Revenue Teams
          </h1>
          <p className="mt-2.5 text-sm font-medium text-[#64748B]">
            All plans include continuous product updates, automated Cloudflare-backed encryption, and unified customer profiles.
          </p>
        </div>

        {/* ----------------- Product Family Switcher Tabs ----------------- */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3 max-w-3xl mx-auto">
          {[
            { id: 'all-in-one', label: 'All-in-One Enterprise CRM', sub: 'Sales + Marketing + Support + AI' },
            { id: 'marketing-fox', label: 'Marketing Fox', sub: 'Campaigns, Sequences & Landing Pages' },
            { id: 'sales-fox', label: 'Sales Fox', sub: 'Pipelines, Quotes & Contact Enrichment' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFamily(tab.id as ProductFamily)}
              className={cx(
                'rounded-2xl border p-4 text-left transition-all',
                family === tab.id
                  ? 'border-[#FF641E] bg-white shadow-md ring-2 ring-[#FF641E]/20'
                  : 'border-[#E2E8F0] bg-white/70 hover:bg-white hover:border-slate-300'
              )}
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#FF641E]">{family === tab.id ? 'Active Matrix' : 'Product Family'}</div>
              <div className="text-sm font-black text-[#142B4A] mt-0.5">{tab.label}</div>
              <div className="text-[11px] text-[#64748B] mt-1">{tab.sub}</div>
            </button>
          ))}
        </div>

        {/* ----------------- Billing Frequency Switcher ----------------- */}
        <div className="mt-8 flex justify-center">
          <div className="inline-flex rounded-2xl bg-slate-200/90 p-1 text-xs font-bold shadow-inner">
            <button
              type="button"
              onClick={() => setFrequency('monthly')}
              className={cx(
                'rounded-xl px-5 py-2 transition-all',
                frequency === 'monthly' ? 'bg-white text-[#142B4A] shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setFrequency('yearly')}
              className={cx(
                'rounded-xl px-5 py-2 transition-all',
                frequency === 'yearly' ? 'bg-white text-[#142B4A] shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
              )}
            >
              Yearly <span className="ml-1 text-[10px] text-emerald-600 font-extrabold">(Save 10%)</span>
            </button>
            <button
              type="button"
              onClick={() => setFrequency('biennial')}
              className={cx(
                'rounded-xl px-5 py-2 transition-all flex items-center gap-1.5',
                frequency === 'biennial' ? 'bg-[#FF641E] text-white shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
              )}
            >
              <span>Biennial</span>
              <span className={cx('rounded-md px-1.5 py-0.5 text-[9.5px] font-black uppercase', frequency === 'biennial' ? 'bg-black text-amber-300' : 'bg-orange-100 text-[#FF641E]')}>
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* ----------------- 4 Plan Column Cards (Elevated SaaS Design) ----------------- */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {plans.map(({ tier, plan, count, selected }) => {
            const summary = calculatePlanTotal(family, tier, frequency, count)
            const isPrime = tier === 'prime'
            const isLaunch = tier === 'launch'

            return (
              <div
                key={tier}
                className={cx(
                  'relative flex flex-col justify-between rounded-3xl bg-white border p-6 sm:p-7 transition-all',
                  isPrime
                    ? 'border-[#FF641E] ring-2 ring-[#FF641E]/40 shadow-xl shadow-orange-500/5'
                    : 'border-[#E2E8F0] shadow-sm hover:border-slate-300'
                )}
              >
                {/* Selected / Most Popular Badge */}
                {isPrime && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#FF641E] px-3.5 py-1 text-[10.5px] font-black uppercase tracking-wider text-white shadow-md flex items-center gap-1">
                    <Sparkles size={11} />
                    <span>Most Popular Choice</span>
                  </div>
                )}

                <div>
                  {/* Plan Title & Subtitle */}
                  <div className="text-center pt-1">
                    <h3 className="text-base font-black uppercase tracking-wider text-[#142B4A]">
                      {plan.name}
                    </h3>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      {tier === 'launch'
                        ? 'For small startups & early projects'
                        : tier === 'core'
                        ? 'For growing single-operator businesses'
                        : tier === 'prime'
                        ? 'Ideal for scaling multi-seat revenue teams'
                        : 'Custom security, SLA & massive throughput'}
                    </p>
                  </div>

                  {/* Price Display */}
                  <div className="mt-5 text-center">
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="text-4xl font-black text-[#142B4A] tracking-tight">
                        ${isLaunch ? '0.00' : summary.basePerMonth.toFixed(2)}
                      </span>
                      {!isLaunch && (
                        <span className="text-xs font-semibold text-[#64748B]">/ month</span>
                      )}
                    </div>
                    {!isLaunch ? (
                      <div className="mt-1 text-[11px] text-[#64748B]">
                        Includes {plan.matrix.includedSeats} {plan.matrix.includedSeats === 1 ? 'seat' : 'seats'} • Billed {frequency}
                      </div>
                    ) : (
                      <div className="mt-1 text-[11px] text-emerald-600 font-bold">
                        Free forever for up to 5 team members
                      </div>
                    )}
                  </div>

                  {/* Seat Stepper for paid plans */}
                  {!isLaunch ? (
                    <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-slate-50/80 p-3 text-center">
                      <label className="text-[11px] font-bold text-[#64748B] block">
                        Team Seats: <span className="text-[#142B4A] font-black">{count}</span>
                      </label>
                      <div className="mt-1.5 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (tier === 'core') setCoreUsers(Math.max(1, coreUsers - 1))
                            if (tier === 'prime') setPrimeUsers(Math.max(2, primeUsers - 1))
                            if (tier === 'elite') setEliteUsers(Math.max(2, eliteUsers - 1))
                          }}
                          disabled={count <= plan.matrix.includedSeats}
                          className="flex size-7 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white font-black text-sm text-[#142B4A] hover:bg-slate-100 disabled:opacity-30 transition-colors shadow-2xs"
                        >
                          -
                        </button>
                        <span className="font-mono font-black text-base text-[#142B4A] min-w-6">{count}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (tier === 'core') setCoreUsers(coreUsers + 1)
                            if (tier === 'prime') setPrimeUsers(primeUsers + 1)
                            if (tier === 'elite') setEliteUsers(eliteUsers + 1)
                          }}
                          className="flex size-7 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white font-black text-sm text-[#142B4A] hover:bg-slate-100 transition-colors shadow-2xs"
                        >
                          +
                        </button>
                      </div>
                      <div className="mt-1.5 text-[10.5px] font-semibold text-[#64748B]">
                        Subtotal: <span className="font-bold text-[#142B4A]">${summary.totalPerMonth.toFixed(2)}/mo</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 h-[76px] rounded-2xl border border-dashed border-[#E2E8F0] bg-slate-50/50 flex items-center justify-center text-xs text-[#64748B] font-medium">
                      Standard 5 User Seats Included
                    </div>
                  )}

                  {/* Action CTA Button */}
                  <div className="mt-5">
                    {isLaunch ? (
                      <button
                        type="button"
                        onClick={() => handleSelectPlan('launch')}
                        disabled={processingTier === 'launch'}
                        className="w-full rounded-2xl bg-white border border-[#CBD5E1] py-3 text-xs font-bold text-[#142B4A] hover:border-slate-400 hover:bg-slate-50 transition-all shadow-xs"
                      >
                        {processingTier === 'launch' ? 'Activating…' : 'Start with Free Launch'}
                      </button>
                    ) : isPrime ? (
                      <button
                        type="button"
                        onClick={() => handleSelectPlan('prime')}
                        disabled={processingTier === 'prime'}
                        className="w-full rounded-2xl bg-[#FF641E] py-3 text-xs font-black text-white shadow-md hover:bg-[#E55515] active:scale-[0.99] transition-all"
                      >
                        {processingTier === 'prime' ? 'Processing…' : 'Choose Prime (Best Value)'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectPlan(tier)}
                        disabled={processingTier === tier}
                        className="w-full rounded-2xl border border-[#CBD5E1] bg-white py-3 text-xs font-bold text-[#142B4A] hover:border-[#142B4A] hover:bg-slate-50 transition-all shadow-xs"
                      >
                        {processingTier === tier ? 'Processing…' : `Select ${plan.name}`}
                      </button>
                    )}
                  </div>

                  {/* ----------------- Clean Curated Key Highlights ----------------- */}
                  <div className="mt-6 border-t border-[#E2E8F0] pt-4 space-y-2.5 text-[11.5px] text-[#142B4A]">
                    <div className="text-[10px] font-black uppercase tracking-wider text-[#64748B] mb-2">
                      Key Plan Highlights
                    </div>
                    {getHighlights(tier).map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mt-0.5">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className={cx(item.bold ? 'font-black text-[#142B4A]' : 'font-medium text-[#475569]')}>
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer link to compare full matrix */}
                <div className="mt-6 pt-3 border-t border-slate-100 text-center">
                  <a
                    href="#comparison-matrix"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF641E] hover:underline"
                  >
                    <span>View all 50+ features</span>
                    <ArrowRight size={11} />
                  </a>
                </div>
              </div>
            )
          })}
        </div>

        {/* ----------------- Interactive Feature Comparison Matrix ----------------- */}
        <div id="comparison-matrix" className="mt-20 scroll-mt-20 rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm">
          {/* Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E2E8F0] pb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-orange-100 text-[#FF641E] p-1">
                  <Layers size={14} />
                </span>
                <h3 className="text-xl font-black text-[#142B4A]">
                  Complete Feature & Entitlement Matrix
                </h3>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Explore every quota, security policy, and autonomous capability side-by-side with instant filtering.
              </p>
            </div>

            {/* Search & Category Filter */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={featureSearch}
                  onChange={(e) => setFeatureSearch(e.target.value)}
                  placeholder="Filter 50+ features..."
                  className="h-9 w-56 rounded-xl border border-[#CBD5E1] bg-slate-50 pl-9 pr-3 text-xs font-medium text-[#142B4A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FF641E]"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'capacity', label: 'Capacity' },
                  { id: 'marketing', label: 'Marketing' },
                  { id: 'sales', label: 'Sales' },
                  { id: 'support', label: 'Support' },
                  { id: 'enterprise', label: 'Enterprise' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cx(
                      'rounded-lg px-2.5 py-1 transition-all',
                      selectedCategory === cat.id
                        ? 'bg-white text-[#142B4A] shadow-xs'
                        : 'text-[#64748B] hover:text-[#142B4A]'
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table with Sticky Header */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-16 z-20 bg-white/95 backdrop-blur-md shadow-2xs">
                <tr className="border-b border-[#E2E8F0]">
                  <th className="py-3.5 px-4 font-black uppercase text-[10.5px] tracking-wider text-[#64748B] w-2/5">
                    Capability / Quota ({filteredFeatures.length})
                  </th>
                  <th className="py-3.5 px-4 text-center font-black uppercase text-[11px] text-[#142B4A] w-[15%]">
                    Launch
                  </th>
                  <th className="py-3.5 px-4 text-center font-black uppercase text-[11px] text-[#142B4A] w-[15%]">
                    Core
                  </th>
                  <th className="py-3.5 px-4 text-center font-black uppercase text-[11px] text-[#FF641E] bg-orange-50/70 border-x border-[#FF641E]/20 w-[15%]">
                    Prime ★
                  </th>
                  <th className="py-3.5 px-4 text-center font-black uppercase text-[11px] text-[#142B4A] w-[15%]">
                    Elite
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredFeatures.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#142B4A]">{f.label}</div>
                      {f.description && (
                        <div className="text-[10.5px] text-[#64748B] mt-0.5 leading-snug">
                          {f.description}
                        </div>
                      )}
                    </td>
                    {f.values.map((val, idx) => {
                      const isPrime = idx === 2
                      return (
                        <td
                          key={idx}
                          className={cx(
                            'py-3 px-4 text-center font-semibold tabular-nums',
                            isPrime ? 'bg-orange-50/30 font-bold text-[#FF641E] border-x border-[#FF641E]/15' : 'text-[#475569]'
                          )}
                        >
                          {typeof val === 'boolean' ? (
                            val ? (
                              <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                <Check size={12} strokeWidth={3} />
                              </span>
                            ) : (
                              <span className="inline-flex size-5 items-center justify-center text-slate-300">
                                <Minus size={12} />
                              </span>
                            )
                          ) : (
                            <span className="text-xs font-bold text-[#142B4A]">{val}</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ----------------- Checkout Confirmation Modal ----------------- */}
      {checkoutModal && (
        <Modal
          open={Boolean(checkoutModal)}
          onClose={() => setCheckoutModal(null)}
          title={`Confirm Subscription — GoFox ${getPlan(family, checkoutModal.tier).name}`}
          size="md"
        >
          <div className="space-y-4 p-1">
            <div className="rounded-2xl bg-slate-50 border border-[#E2E8F0] p-4 text-xs space-y-2.5">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Product Family:</span>
                <span className="font-bold text-[#142B4A] capitalize">{family.replace(/-/g, ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Plan Tier:</span>
                <span className="font-black text-[#FF641E] uppercase">{checkoutModal.tier}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Billing Term:</span>
                <span className="font-bold text-[#142B4A] capitalize">{frequency} ({checkoutModal.summary.monthsMultiplier} months)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">User Seats:</span>
                <span className="font-bold text-[#142B4A]">{userCounts[checkoutModal.tier]} seats</span>
              </div>
              <div className="border-t border-[#E2E8F0] pt-2.5 flex justify-between text-sm">
                <span className="font-bold text-[#142B4A]">Total Billed Today:</span>
                <span className="font-black text-[#FF641E]">${checkoutModal.summary.billedAmount.toFixed(2)} USD</span>
              </div>
            </div>

            <p className="text-[11.5px] text-[#64748B]">
              By proceeding, your tenant organization will immediately be upgraded with the full entitlement matrix and quotas.
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button size="sm" variant="ghost" onClick={() => setCheckoutModal(null)}>Cancel</Button>
              <Button
                size="sm"
                variant="primary"
                disabled={processingTier !== null}
                onClick={handleConfirmCheckout}
                className="gap-1.5 bg-[#FF641E] hover:bg-[#E55515] text-white font-bold"
              >
                <CreditCard size={14} />
                <span>Confirm & Activate</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function getHighlights(tier: PlanTier) {
  switch (tier) {
    case 'launch':
      return [
        { label: '5 Included Team Seats', bold: true },
        { label: '250 Contacts & 100 Leads / mo' },
        { label: '500 Email Sends / month' },
        { label: '5 AI Forms & 3 Campaigns' },
        { label: '1 AI Landing Page' },
        { label: 'Conversational Shared Inbox' },
        { label: 'Ticketing & View Management' },
        { label: 'Standard Email Support' },
      ]
    case 'core':
      return [
        { label: '1 Included Seat (+$8.31/mo add user)', bold: true },
        { label: '2,500 Contacts & 1,000 Leads / mo' },
        { label: '5,000 Email Sends / month' },
        { label: '10 Active Email Sequences' },
        { label: '20 AI Forms & 10 Landing Pages' },
        { label: 'Custom Domain (Forms & Pages)' },
        { label: '10 AI Marketing Workflows' },
        { label: 'Live Chatbot & Help Center' },
      ]
    case 'prime':
      return [
        { label: '2 Included Seats (+$20/mo add user)', bold: true },
        { label: '15,000 Contacts & 5,000 Leads / mo' },
        { label: '30,000 Email Sends / month' },
        { label: '50 Active Sequences & A/B Tests' },
        { label: '500 AI Credits & 1,000 WhatsApp / mo' },
        { label: 'Lead Scoring & Custom Deal Tracks' },
        { label: 'Invoicing & Multi-Currency' },
        { label: '99.9% Uptime SLA & Priority Support', bold: true },
      ]
    case 'elite':
      return [
        { label: '2 Included Seats (+$32/mo add user)', bold: true },
        { label: '100,000 Contacts & 10,000 Leads / mo' },
        { label: '200,000 Email Sends / month' },
        { label: '100 Active Sequences & Custom Automations' },
        { label: '2,000 AI Credits & 2,500 WhatsApp / mo' },
        { label: 'Single Sign-On (SSO) & Custom Reports' },
        { label: 'Unlimited Canned Responses & 100 Views' },
        { label: 'Dedicated Account Manager & Phone SLA', bold: true },
      ]
  }
}
