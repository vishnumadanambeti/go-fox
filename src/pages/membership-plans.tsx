import { useState, useMemo } from 'react'
import { Check, Minus, Sparkles, ArrowRight, LogOut, Search, Layers } from 'lucide-react'
import { type ProductFamily, type PlanTier, type BillingFrequency, calculatePlanTotal, getPlan } from '../lib/commercial-plans'
import { getPlanComparisonValue } from '../lib/plan-comparison'
import { useApp } from '../lib/app-context'
import { post } from '../lib/api'
import { useNavigate } from '../lib/router'
import { Button, Modal, cx } from '../components/ui'

interface FeatureDefinition {
  id: string
  label: string
  category: 'capacity' | 'marketing' | 'sales' | 'support' | 'enterprise'
  description?: string
}

const COMPARISON_FEATURES: FeatureDefinition[] = [
  { id: 'seats', label: 'Included User Seats', category: 'capacity' },
  { id: 'add_seat', label: 'Additional User Seat Cost', category: 'capacity', description: 'Monthly equivalent; the billing term changes the billed total.' },
  { id: 'contacts', label: 'Contact Capacity', category: 'capacity' },
  { id: 'leads', label: 'Monthly Lead Capacity', category: 'capacity' },
  { id: 'companies', label: 'Company Capacity', category: 'capacity' },
  { id: 'storage', label: 'Storage Capacity', category: 'capacity' },
  { id: 'email_sends', label: 'Email Sends / Month', category: 'marketing' },
  { id: 'sequences', label: 'Active Email Sequences', category: 'marketing' },
  { id: 'email_ab', label: 'Email A/B Testing', category: 'marketing' },
  { id: 'ai_templates', label: 'AI Email Templates', category: 'marketing' },
  { id: 'ai_forms', label: 'Forms', category: 'marketing' },
  { id: 'campaigns', label: 'Email Campaigns', category: 'marketing' },
  { id: 'landing_pages', label: 'Landing Pages', category: 'marketing' },
  { id: 'page_ab', label: 'Landing Page A/B Tests', category: 'marketing' },
  { id: 'custom_domain', label: 'Custom Domain', category: 'marketing' },
  { id: 'mktg_workflows', label: 'Marketing Workflows', category: 'marketing' },
  { id: 'social_suite', label: 'Social Media Suite', category: 'marketing' },
  { id: 'deal_milestones', label: 'Custom Deal Stages', category: 'sales' },
  { id: 'lead_scoring', label: 'Lead Scoring', category: 'sales' },
  { id: 'deal_tracks', label: 'Multiple Deal Pipelines', category: 'sales' },
  { id: 'multi_currency', label: 'Multi-Currency', category: 'sales' },
  { id: 'calendar', label: 'Calendar', category: 'sales' },
  { id: 'call_logging', label: 'Call Records', category: 'sales' },
  { id: 'proposals_quotes', label: 'Proposals and Quotes', category: 'sales' },
  { id: 'invoices', label: 'Invoices', category: 'sales' },
  { id: 'email_sync', label: 'Gmail and Microsoft 365 Sync', category: 'sales' },
  { id: 'sales_workflows', label: 'Sales Workflows', category: 'sales' },
  { id: 'tickets', label: 'Ticketing', category: 'support' },
  { id: 'ticket_views', label: 'Ticket Views', category: 'support' },
  { id: 'ticket_macros', label: 'Ticket Macros', category: 'support' },
  { id: 'agent_groups', label: 'Support Groups', category: 'support' },
  { id: 'canned_responses', label: 'Canned Responses', category: 'support' },
  { id: 'live_chat_ai', label: 'Live Chat', category: 'support' },
  { id: 'knowledge_base', label: 'Knowledge Base', category: 'support' },
  { id: 'notifications', label: 'Desktop or Push Notifications', category: 'support' },
  { id: 'sso', label: 'Single Sign-On', category: 'enterprise', description: 'Provider availability depends on configured identity integrations.' },
  { id: 'rbac', label: 'Role Management', category: 'enterprise' },
  { id: 'api_webhooks', label: 'API and Webhooks', category: 'enterprise' },
  { id: 'ai_credits', label: 'AI Credits / Month', category: 'enterprise' },
  { id: 'whatsapp', label: 'WhatsApp Messages / Month', category: 'enterprise', description: 'Message delivery also requires a configured WhatsApp provider.' },
  { id: 'account_manager', label: 'Dedicated Account Manager', category: 'enterprise' },
  { id: 'uptime_sla', label: 'Contracted Uptime SLA', category: 'enterprise', description: 'Availability terms must be confirmed in the applicable service agreement.' },
  { id: 'phone_support', label: 'Phone Support', category: 'enterprise' },
  { id: 'email_support', label: 'Email or Chat Support', category: 'enterprise' },
]

export function MembershipPlansPage() {
  const { refreshMeta } = useApp()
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
    if (tier === 'launch' && family !== 'all-in-one') return
    const summary = calculatePlanTotal(family, tier, frequency, userCounts[tier])
    if (tier === 'launch') {
      setProcessingTier('launch')
      try {
        await post('/api/subscriptions/activate', {
          family,
          tier,
          frequency,
          userCount: userCounts[tier],
        })
        void refreshMeta()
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#142B4A] pb-28 font-sans antialiased">
      {/* ----------------- Top Navigation Bar ----------------- */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md px-6 shadow-xs">
        <div className="flex items-center gap-3">
          <img src="/brand/gofox-foxy-logo.png" alt="GoFox Foxy" className="h-8 w-auto object-contain" />
          <div className="flex items-baseline gap-2 border-l border-[#E2E8F0] pl-3">
            <span className="rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-black text-[#FF641E] uppercase">
              Plan comparison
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
                Choose a plan
              </h2>
              <p className="mt-0.5 text-[11.5px] text-amber-800">
                Launch is available for All-in-One. Paid plans are shown for comparison; checkout needs a payment provider before activation can be offered.
              </p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-100/90 border border-amber-300 px-3 py-1.5 text-[11.5px] font-bold text-amber-950">
            <span className="rounded-md bg-amber-950 px-1.5 py-0.5 text-[9.5px] font-black text-amber-300 uppercase">
              Billing
            </span>
            <span>Yearly 10% off · 2 years 20% off</span>
          </div>
        </div>

        {/* Hero Title */}
        <div className="mt-10 text-center max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#142B4A] leading-tight">
            Flexible, Scalable Plans for Modern Revenue Teams
          </h1>
          <p className="mt-2.5 text-sm font-medium text-[#64748B]">
            Compare capacity, features, and billing terms. Plan entitlements are sourced from the shared commercial plan matrix.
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
              aria-pressed={family === tab.id}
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
              aria-pressed={frequency === 'monthly'}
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
              aria-pressed={frequency === 'yearly'}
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
              aria-pressed={frequency === 'biennial'}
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
          {plans.map(({ tier, plan, count, selected: _selected }) => {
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
                {/* Featured plan */}
                {isPrime && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#FF641E] px-3.5 py-1 text-[10.5px] font-black uppercase tracking-wider text-white shadow-md flex items-center gap-1">
                    <Sparkles size={11} />
                    <span>Featured</span>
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
                        : 'For teams needing the highest listed capacity'}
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
                        Free plan · {plan.matrix.includedSeats} included seats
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
                        disabled={processingTier === 'launch' || family !== 'all-in-one'}
                        className="w-full rounded-2xl bg-white border border-[#CBD5E1] py-3 text-xs font-bold text-[#142B4A] hover:border-slate-400 hover:bg-slate-50 transition-all shadow-xs"
                      >
                        {processingTier === 'launch' ? 'Activating…' : family === 'all-in-one' ? 'Start with Free Launch' : 'All-in-One Launch only'}
                      </button>
                    ) : isPrime ? (
                      <button
                        type="button"
                        onClick={() => handleSelectPlan('prime')}
                        disabled={processingTier === 'prime'}
                        className="w-full rounded-2xl bg-[#FF641E] py-3 text-xs font-black text-white shadow-md hover:bg-[#E55515] active:scale-[0.99] transition-all"
                      >
                        {processingTier === 'prime' ? 'Processing…' : 'View Prime plan'}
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
                    {getHighlights(plan, frequency).map((item, idx) => (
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
                    <span>View all features</span>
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
                  Compare plan capacities and feature entitlements for this product family.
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
                  aria-label="Filter plan features"
                  placeholder="Filter features..."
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
                    aria-pressed={selectedCategory === cat.id}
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
              <caption className="sr-only">
                Plan capabilities for {family.replace(/-/g, ' ')} with {frequency} billing
              </caption>
              <thead className="sticky top-16 z-20 bg-white/95 backdrop-blur-md shadow-2xs">
                <tr className="border-b border-[#E2E8F0]">
                  <th className="py-3.5 px-4 font-black uppercase text-[10.5px] tracking-wider text-[#64748B] w-2/5">
                    Capability / quota ({filteredFeatures.length})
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
                    {plans.map(({ plan }, idx) => {
                      const isPrime = idx === 2
                      const val = getPlanComparisonValue(f.id, plan, frequency)
                      return (
                        <td
                          key={plan.id}
                          className={cx(
                            'py-3 px-4 text-center font-semibold tabular-nums',
                            isPrime ? 'bg-orange-50/30 font-bold text-[#FF641E] border-x border-[#FF641E]/15' : 'text-[#475569]'
                          )}
                        >
                          {typeof val === 'boolean' ? (
                            val ? (
                              <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                <Check size={12} strokeWidth={3} aria-hidden="true" />
                                <span className="sr-only">Included</span>
                              </span>
                            ) : (
                              <span className="inline-flex size-5 items-center justify-center text-slate-300">
                                <Minus size={12} aria-hidden="true" />
                                <span className="sr-only">Not included</span>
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
          title={`Paid checkout unavailable — GoFox ${getPlan(family, checkoutModal.tier).name}`}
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
                <span className="font-bold text-[#142B4A]">Estimated total for this term:</span>
                <span className="font-black text-[#FF641E]">${checkoutModal.summary.billedAmount.toFixed(2)} USD</span>
              </div>
            </div>

            <p className="text-[11.5px] text-[#64748B]">
              Paid checkout is not configured yet. This estimate is for comparison only; no payment or plan activation will occur. Configure a payment provider before offering paid self-service checkout.
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button size="sm" variant="ghost" onClick={() => setCheckoutModal(null)}>Cancel</Button>
              <Button
                size="sm"
                variant="primary"
                disabled
                className="gap-1.5 bg-slate-300 text-slate-600 font-bold"
              >
                <span>Payment provider required</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function getHighlights(plan: ReturnType<typeof getPlan>, frequency: BillingFrequency) {
  const matrix = plan.matrix
  const candidates = [
    { label: `${matrix.includedSeats} included ${matrix.includedSeats === 1 ? 'seat' : 'seats'}`, bold: true },
    { label: `${matrix.contacts.toLocaleString('en-US')} contacts` },
    { label: `${matrix.leadsPerMonth.toLocaleString('en-US')} leads / month` },
    { label: `${matrix.emailSendsPerMonth.toLocaleString('en-US')} email sends / month` },
    matrix.emailSequencesActive > 0 ? { label: `${matrix.emailSequencesActive} active email sequences` } : null,
    matrix.aiForms > 0 ? { label: `${matrix.aiForms} forms` } : null,
    matrix.emailCampaigns > 0 ? { label: `${matrix.emailCampaigns} email campaigns` } : null,
    matrix.landingPages && matrix.aiLandingPages > 0 ? { label: `${matrix.aiLandingPages} landing pages` } : null,
    matrix.aiEmailTemplates ? { label: 'AI email templates' } : null,
    matrix.liveChatWithAibot ? { label: 'Live chat' } : null,
    matrix.knowledgeBaseHelpCenter ? { label: 'Knowledge base' } : null,
    matrix.singleSignOn ? { label: 'Single Sign-On entitlement' } : null,
    matrix.dedicatedAccountManager ? { label: 'Dedicated account manager' } : null,
    matrix.phoneSupport ? { label: 'Phone support' } : null,
    plan.tier !== 'launch'
      ? { label: `Additional seats: $${plan.pricing[frequency === 'monthly' ? 'additionalUserMonthly' : frequency === 'yearly' ? 'additionalUserYearly' : 'additionalUserBiennial'].toFixed(2)} / month` }
      : null,
  ].filter((item): item is { label: string; bold?: boolean } => item !== null)

  return candidates.slice(0, 8)
}
