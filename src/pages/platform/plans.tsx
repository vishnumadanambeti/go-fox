import { useState } from 'react'
import {
  CreditCard,
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  Save,
  Layers,
  DollarSign,
  Users,
  Mail,
  MessageSquare,
  Bot,
  Database,
  Shield,
  Zap,
} from 'lucide-react'
import { get, post, patch, del, type Row } from '../../lib/api'
import { useFetch, useApp } from '../../lib/app-context'
import { Card, CardHeader, Button, Badge, Spinner, EmptyState, Modal, FormRow, cx } from '../../components/ui'

export function PlatformPlansPage() {
  const { toast } = useApp()
  const [editModal, setEditModal] = useState<{ plan?: Row; mode: 'create' | 'edit' } | null>(null)
  const plans = useFetch<{ plans: Row[] }>('/api/platform/plans')

  if (plans.loading) return <Spinner label="Loading membership plans" />
  if (plans.error || !plans.data) {
    return (
      <EmptyState
        title="Unable to load plans"
        description={plans.error?.message}
        onRetry={plans.reload}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#142B4A]">Membership Plans & Entitlements</h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#64748B]">
              {plans.data.plans.length} Tiers Configured
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Configure commercial pricing tiers, seats, marketing quotas, and enterprise feature gates
          </p>
        </div>
        <Button
          size="sm"
          variant="primary"
          onClick={() => setEditModal({ mode: 'create' })}
          className="gap-1.5 bg-[#FF641E] hover:bg-[#E55515] text-white"
        >
          <Plus size={14} />
          <span>Create New Tier</span>
        </Button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.data.plans.map((plan: Row) => (
          <PlanCard key={plan.id} plan={plan} onEdit={() => setEditModal({ plan, mode: 'edit' })} />
        ))}
      </div>

      {/* Edit/Create Modal */}
      {editModal && (
        <PlanEditModal
          plan={editModal.plan}
          mode={editModal.mode}
          onClose={() => setEditModal(null)}
          onComplete={() => {
            setEditModal(null)
            plans.reload()
          }}
        />
      )}
    </div>
  )
}

function PlanCard({ plan, onEdit }: { plan: Row; onEdit: () => void }) {
  const features = typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features || {}
  const limits = typeof plan.limits === 'string' ? JSON.parse(plan.limits) : plan.limits || {}
  const isActive = plan.status === 'active'

  return (
    <Card className={cx(
      'rounded-2xl border bg-white p-5 shadow-xs transition-all flex flex-col justify-between',
      isActive ? 'border-slate-200/90 hover:shadow-md hover:border-slate-300' : 'border-dashed border-slate-300 opacity-70'
    )}>
      <div>
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="text-base font-extrabold text-[#142B4A]">{plan.name}</h3>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{plan.slug}</p>
          </div>
          <span
            className={cx(
              'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
              isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
            )}
          >
            {plan.status}
          </span>
        </div>

        <div className="mb-4">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-[#142B4A]">${plan.monthly_price}</span>
            <span className="text-xs font-semibold text-slate-400">/mo</span>
          </div>
          {Number(plan.monthly_price) > 0 && (
            <div className="text-[11px] font-semibold text-emerald-600 mt-0.5">
              ${plan.annual_price}/yr billed annually (save {Math.round((1 - plan.annual_price / 12 / plan.monthly_price) * 100)}%)
            </div>
          )}
        </div>

        {/* Quotas */}
        <div className="space-y-2 py-3 border-y border-slate-100 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="flex items-center gap-1.5"><Users size={13} className="text-slate-400" /> Seats</span>
            <span className="font-bold text-[#142B4A]">{plan.included_users} users</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span className="flex items-center gap-1.5"><Mail size={13} className="text-slate-400" /> Emails</span>
            <span className="font-bold text-[#142B4A]">{(plan.email_quota_monthly || 0).toLocaleString()} /mo</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span className="flex items-center gap-1.5"><Database size={13} className="text-slate-400" /> Storage</span>
            <span className="font-bold text-[#142B4A]">{(plan.storage_quota_mb || 0).toLocaleString()} MB</span>
          </div>
        </div>

        {/* Key Features */}
        <div className="pt-3 space-y-1.5">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Enabled Features</div>
          {features.crm && (
            <div className="text-xs text-slate-700 flex items-center gap-1.5">
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check size={10} strokeWidth={3} /></span>
              Full Sales & Pipeline CRM
            </div>
          )}
          {features.support_full && (
            <div className="text-xs text-slate-700 flex items-center gap-1.5">
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check size={10} strokeWidth={3} /></span>
              Support 360 & Tickets
            </div>
          )}
          {features.workflows && (
            <div className="text-xs text-slate-700 flex items-center gap-1.5">
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check size={10} strokeWidth={3} /></span>
              Visual Workflow Automation
            </div>
          )}
          {features.api_access && (
            <div className="text-xs text-slate-700 flex items-center gap-1.5">
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check size={10} strokeWidth={3} /></span>
              REST API & Webhooks
            </div>
          )}
          {features.sso && (
            <div className="text-xs text-slate-700 flex items-center gap-1.5">
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check size={10} strokeWidth={3} /></span>
              SAML 2.0 / Firebase SSO
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100">
        <Button size="sm" variant="ghost" className="w-full justify-center border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#142B4A]" onClick={onEdit}>
          <Edit size={13} className="mr-1.5" />
          Edit Entitlements
        </Button>
      </div>
    </Card>
  )
}

function PlanEditModal({ plan, mode, onClose, onComplete }: { plan?: Row; mode: 'create' | 'edit'; onClose: () => void; onComplete: () => void }) {
  const { toast } = useApp()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: plan?.name || '',
    slug: plan?.slug || '',
    description: plan?.description || '',
    monthly_price: plan?.monthly_price || 0,
    annual_price: plan?.annual_price || 0,
    trial_days: plan?.trial_days || 14,
    included_users: plan?.included_users || 1,
    additional_user_price: plan?.additional_user_price || 0,
    max_contacts: plan?.max_contacts || null,
    max_leads: plan?.max_leads || null,
    email_quota_monthly: plan?.email_quota_monthly || 0,
    sequence_quota_monthly: plan?.sequence_quota_monthly || 0,
    whatsapp_quota_monthly: plan?.whatsapp_quota_monthly || 0,
    sms_quota_monthly: plan?.sms_quota_monthly || 0,
    ai_credits_monthly: plan?.ai_credits_monthly || 0,
    storage_quota_mb: plan?.storage_quota_mb || 0,
    grace_period_days: plan?.grace_period_days || 7,
    sort_order: plan?.sort_order || 0,
    is_public: plan?.is_public ?? true,
    status: plan?.status || 'active',
  })

  const [features, setFeatures] = useState(
    typeof plan?.features === 'string' ? JSON.parse(plan.features) : plan?.features || {}
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        features,
        limits: { users: form.included_users, contacts: form.max_contacts, leads: form.max_leads },
        overage_rules: { hard_limit: false, overage_rate: 0.02 },
      }
      if (mode === 'create') {
        await post('/api/platform/plans', payload)
        toast('New membership tier created successfully.', 'good')
      } else {
        await patch(`/api/platform/plans/${plan?.id}`, payload)
        toast('Plan entitlements saved successfully.', 'good')
      }
      onComplete()
    } catch (error: any) {
      toast(error?.message || 'Failed to save plan', 'bad')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={true} onClose={onClose} title={mode === 'create' ? 'Create Membership Tier' : `Edit Tier: ${plan?.name}`} size="xl">
      <form onSubmit={handleSubmit} className="space-y-5 p-1 max-h-[72vh] overflow-y-auto">
        {/* Basic Info */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-[#142B4A]">Plan Display Name *</label>
            <input
              required
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#142B4A]">Slug / Identifier *</label>
            <input
              required
              className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-mono font-semibold text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#142B4A]">Description</label>
          <textarea
            rows={2}
            className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs text-[#142B4A] focus:border-[#FF641E] focus:outline-none"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        {/* Pricing */}
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#142B4A] mb-3">Pricing & Trial</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Monthly ($/mo)</label>
              <input
                type="number"
                step="0.01"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.monthly_price}
                onChange={(e) => setForm({ ...form, monthly_price: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Annual ($/yr)</label>
              <input
                type="number"
                step="0.01"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.annual_price}
                onChange={(e) => setForm({ ...form, annual_price: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Trial Days</label>
              <input
                type="number"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.trial_days}
                onChange={(e) => setForm({ ...form, trial_days: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Extra User ($/mo)</label>
              <input
                type="number"
                step="0.01"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.additional_user_price}
                onChange={(e) => setForm({ ...form, additional_user_price: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>

        {/* Limits & Quotas */}
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#142B4A] mb-3">Capacity Quotas</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Included Seats</label>
              <input
                type="number"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.included_users}
                onChange={(e) => setForm({ ...form, included_users: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Email Quota/Mo</label>
              <input
                type="number"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.email_quota_monthly}
                onChange={(e) => setForm({ ...form, email_quota_monthly: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">AI Credits/Mo</label>
              <input
                type="number"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.ai_credits_monthly}
                onChange={(e) => setForm({ ...form, ai_credits_monthly: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#142B4A]">Storage (MB)</label>
              <input
                type="number"
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#142B4A]"
                value={form.storage_quota_mb}
                onChange={(e) => setForm({ ...form, storage_quota_mb: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>

        {/* Feature Switches */}
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#142B4A] mb-3">Feature Entitlements</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { key: 'crm', label: 'Full Sales CRM' },
              { key: 'support_full', label: 'Support 360' },
              { key: 'live_chat', label: 'Live Chat Widget' },
              { key: 'knowledge_base', label: 'Knowledge Base' },
              { key: 'sla_policies', label: 'SLA Tracking' },
              { key: 'campaigns', label: 'Marketing Campaigns' },
              { key: 'sequences', label: 'Email Sequences' },
              { key: 'workflows', label: 'Automation Workflows' },
              { key: 'landing_pages', label: 'AI Landing Pages' },
              { key: 'whatsapp', label: 'WhatsApp Suite' },
              { key: 'api_access', label: 'Enterprise API' },
              { key: 'sso', label: 'Single Sign-On (SSO)' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(features[key])}
                  onChange={(e) => setFeatures({ ...features, [key]: e.target.checked })}
                  className="size-4 rounded border-slate-300 text-[#FF641E] focus:ring-[#FF641E]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
          <Button size="sm" variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            type="submit"
            disabled={loading}
            className="bg-[#FF641E] hover:bg-[#E55515] text-white"
          >
            {loading ? 'Saving...' : 'Save Tier Entitlements'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
