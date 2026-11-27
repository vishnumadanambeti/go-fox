import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  FileText,
  Info,
  Layers,
  LayoutGrid,
  Palette,
  Plug,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Upload,
  User,
  UserPlus,
  Wallet,
} from 'lucide-react'
import { get, patch, post, del, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { formatDateTime, initials, titleCase } from '../lib/format'
import { Link } from '../lib/router'
import {
  THEME_PRESETS,
  DEFAULT_THEME_CONFIG,
  FONT_FAMILY_MAP,
  FONT_SIZE_MAP,
  FONT_WEIGHT_MAP,
  LINE_HEIGHT_MAP,
  LETTER_SPACING_MAP,
  type ThemeId,
  type Density,
  type Radius,
  type FontFamily,
  type FontSizeScale,
  type FontWeightScale,
  type LineHeightScale,
  type LetterSpacingScale,
  type SidebarStyle,
  type ColorMode,
} from '../lib/theme'
import { LANGUAGES, type LocaleCode } from '../lib/i18n'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  FormRow,
  Kpi,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
  TableSkeleton,
  cx,
} from '../components/ui'

/* ---------------------------------------------------------------- account */
export function AccountSettingsPage() {
  const { toast } = useApp()
  const users = useFetch<{ users: Row[]; invitations: Row[] }>('/api/users')
  const org = useFetch<{ org: Row }>('/api/org')
  const entitlements = useFetch<{
    tier: string
    family: string
    status: string
    usage: Record<string, { current: number; limit: number | null; percent: number }>
  }>('/api/entitlements/usage')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invite, setInvite] = useState({ email: '', role: 'sales' })
  const [inviteSubmitting, setInviteSubmitting] = useState(false)
  const [userSearch, setUserSearch] = useState('')

  if (users.loading || org.loading) return <Spinner label="Loading account" />
  if (users.error || !users.data) return <ErrorState message={users.error?.message ?? 'Could not load users'} onRetry={users.reload} />

  const filteredUsers = (users.data.users || []).filter((u) => {
    if (!userSearch.trim()) return true
    const term = userSearch.toLowerCase()
    return `${u.name ?? ''} ${u.email ?? ''} ${u.role ?? ''}`.toLowerCase().includes(term)
  })
  const invitations = users.data.invitations || []

  return (
    <SettingsShell>
      <div className="p-5 space-y-5">
        {/* Subscription Plan & Entitlements Usage Strip */}
        {entitlements.data?.usage && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Subscription Entitlement Plan</span>
                  <span className="rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-extrabold uppercase text-[#FF641E]">
                    {entitlements.data.tier} Tier
                  </span>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700 capitalize">
                    {entitlements.data.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Server-enforced capacity quotas, marketing allowances, and seat allocations.
                </p>
              </div>
              <Link
                to="/membership-plans"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF641E] hover:bg-[#E55515] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors shrink-0"
              >
                <span>Upgrade Plan / Purchase Seats</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
              {[
                { label: 'Contacts', key: 'contacts' },
                { label: 'Leads / Mo', key: 'leads' },
                { label: 'User Seats', key: 'users' },
                { label: 'Storage', key: 'storage_mb', unit: 'MB' },
              ].map(({ label, key, unit }) => {
                const u = entitlements.data.usage[key]
                if (!u) return null
                return (
                  <div key={key} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span>{label}</span>
                      <span>{u.percent}%</span>
                    </div>
                    <div className="mt-1 text-sm font-extrabold text-[#142B4A]">
                      {u.current.toLocaleString()} / {u.limit ? u.limit.toLocaleString() : '∞'} {unit || ''}
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={cx(
                          'h-full rounded-full transition-all',
                          u.percent > 90 ? 'bg-rose-500' : u.percent > 75 ? 'bg-amber-500' : 'bg-[#FF641E]'
                        )}
                        style={{ width: `${Math.min(100, Math.max(3, u.percent))}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-bold text-ink tracking-tight">Users</h2>
          <Button size="sm" variant="primary" onClick={() => setInviteOpen(true)}>
            <UserPlus size={13} /> Invite user
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input
            className="gx-input gx-input-icon text-[12.5px] h-9"
            placeholder="Search users..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
        </div>

        <Card className="overflow-hidden bg-surface border-line shadow-xs">
          <div className="border-b border-line p-4 flex items-center justify-between">
            <div>
              <h3 className="text-[13.5px] font-bold text-ink">Team members</h3>
              <p className="text-[11.5px] text-muted mt-0.5">Workspace users and their assigned roles.</p>
            </div>
            <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              {filteredUsers.length} members
            </span>
          </div>
          {filteredUsers.length ? (
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-line bg-surface-2/60 text-[11px] font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-surface-2/40 transition">
                    <td className="px-4 py-3 font-semibold text-ink">{user.name}</td>
                    <td className="px-4 py-3 text-muted">{user.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-sky-50 border border-sky-200 text-sky-700 px-2 py-0.5 text-[11px] font-semibold capitalize">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={user.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState title="No users found" description="Try a different name, email, or role." />
          )}
        </Card>

        <Card className="overflow-hidden bg-surface border-line shadow-xs">
          <div className="border-b border-line p-4 flex items-center justify-between">
            <div>
              <h3 className="text-[13.5px] font-bold text-ink">Invitations</h3>
              <p className="text-[11.5px] text-muted mt-0.5">Delivery requires a connected Gmail account; failed delivery is reported instead of marked as sent.</p>
            </div>
            <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-muted">{invitations.length}</span>
          </div>
          {invitations.length ? (
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-line bg-surface-2/60 text-[11px] font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Invited</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-2/40 transition">
                    <td className="px-4 py-3 font-medium text-ink">{inv.email}</td>
                    <td className="px-4 py-3 capitalize text-muted">{inv.role}</td>
                    <td className="px-4 py-3"><StatusBadge value={inv.status} /></td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(inv.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      {inv.status === 'pending' ? (
                        <Button size="sm" variant="ghost" onClick={async () => {
                          try {
                            await del(`/api/resources/invitations/${inv.id}`)
                            toast('Invitation revoked.', 'good')
                            users.reload()
                          } catch (error: any) {
                            toast(error?.message ?? 'Could not revoke the invitation.', 'bad')
                          }
                        }}>
                          Revoke invite
                        </Button>
                      ) : <span className="text-faint">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState title="No invitations yet" description="Invitations you send will appear here." />
          )}
        </Card>
      </div>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Team Member">
        <div className="space-y-3.5 p-1 text-[13px]">
          <p className="rounded-lg border border-line bg-surface-2 p-3 text-[11.5px] text-muted">
            Invitation emails are sent through the connected Gmail account. The recipient must already have a workspace account; this email directs them to sign in or contact the inviter for access setup.
          </p>
          <FormRow label="Email Address">
            <input
              className="gx-input"
              type="email"
              placeholder="colleague@company.com"
              value={invite.email}
              onChange={(e) => setInvite({ ...invite, email: e.target.value })}
            />
          </FormRow>
          <FormRow label="Assigned Role">
            <select
              className="gx-select capitalize"
              value={invite.role}
              onChange={(e) => setInvite({ ...invite, role: e.target.value })}
            >
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="sales">Sales</option>
              <option value="marketer">Marketer</option>
              <option value="support">Support</option>
            </select>
          </FormRow>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" onClick={() => setInviteOpen(false)}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            disabled={inviteSubmitting || !invite.email.trim()}
            onClick={async () => {
              if (!invite.email.trim()) return
              setInviteSubmitting(true)
              try {
                const result = await post<{ delivery: string; message: string }>('/api/invitations', invite)
                toast(`Invitation created for ${invite.email}`, 'good')
                setInviteOpen(false)
                setInvite({ email: '', role: 'sales' })
                users.reload()
              } catch (err: any) {
                toast(err?.message ?? 'Could not send invitation.', 'bad')
              } finally {
                setInviteSubmitting(false)
              }
            }}
          >
            {inviteSubmitting ? 'Sending…' : 'Send Invitation'}
          </Button>
        </div>
      </Modal>
    </SettingsShell>
  )
}


export function ProfileSettingsPage() {
  const { me, meta, toast, refreshMe } = useApp()
  const organization = useFetch<{ org: Row }>('/api/org')
  const [activeTab, setActiveTab] = useState<'general' | 'regional' | 'advanced'>('general')
  const [form, setForm] = useState({
    name: '',
    title: '',
    phone: '',
    timezone: '',
    locale: 'en',
    avatar_url: '',
    photo_url: '',
  })
  const [orgForm, setOrgForm] = useState<Record<string, string>>({
    name: '',
    logo_url: '',
    website: '',
    phone: '',
    address: '',
    city: '',
    country: '',
  })
  const [busy, setBusy] = useState(false)
  const [orgBusy, setOrgBusy] = useState(false)
  const canManageSettings = Boolean(meta?.permissions.canManageSettings)

  useEffect(() => {
    if (me) {
      setForm({
        name: me.name ?? '',
        title: me.title ?? '',
        phone: me.phone ?? '',
        timezone: me.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
        locale: me.locale || 'en',
        avatar_url: me.avatar_url ?? me.photo_url ?? '',
        photo_url: me.photo_url ?? me.avatar_url ?? '',
      })
    }
  }, [me])

  useEffect(() => {
    const org = organization.data?.org
    if (!org) return
    setOrgForm({
      name: String(org.name ?? ''),
      logo_url: String(org.logo_url ?? ''),
      website: String(org.website ?? ''),
      phone: String(org.phone ?? ''),
      address: String(org.address ?? ''),
      city: String(org.city ?? ''),
      country: String(org.country ?? ''),
    })
  }, [organization.data])

  if (!me) return null

  return (
    <SettingsShell>
      <div className="p-5 space-y-5">
        <h2 className="text-[18px] font-bold text-ink tracking-tight">Profile Settings</h2>

        {/* Sub-tabs */}
        <div className="flex items-center gap-6 border-b border-line text-[13px]">
          {([
            ['general', 'General'],
            ['regional', 'Date & Region'],
            ['advanced', 'Advanced Settings'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`relative pb-2.5 font-medium ${activeTab === key ? 'font-semibold text-accent' : 'text-muted hover:text-ink'}`}
            >
              {label}
              {activeTab === key ? <div className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-accent" /> : null}
            </button>
          ))}
        </div>

        {activeTab === 'general' ? (
        <>
        {/* Card 1: Personal Information */}
        <Card className="p-5 bg-surface border-line shadow-xs">
          <div className="flex items-start justify-between gap-4 border-b border-line pb-4 mb-4">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <User size={16} />
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-ink">Personal Information</h3>
                <p className="text-[11.5px] text-muted mt-0.5">
                  Manage your profile photo, contact details, and organization preferences.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-line bg-surface-2/60 px-2.5 py-1 text-[11px] font-medium text-ink flex items-center gap-1.5">
                <Building2 size={12} className="text-muted" />
                Organization: <strong className="font-semibold">{me.org_name || 'Workspace'}</strong>
              </span>
              <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                Role: <strong className="font-semibold">{titleCase(me.role ?? '')}</strong>
              </span>
            </div>
          </div>

          {/* Profile Photo */}
          <div className="mb-5">
            <label className="block text-[12px] font-semibold text-muted mb-2">Profile Photo</label>
            <div className="flex items-center gap-4">
              {form.avatar_url || form.photo_url || me.avatar_url || me.photo_url ? (
                <img
                  src={form.avatar_url || form.photo_url || me.avatar_url || me.photo_url || ''}
                  alt="Profile avatar"
                  className="size-14 rounded-full object-cover border border-line shadow-xs"
                />
              ) : (
                <div className="flex size-14 items-center justify-center rounded-full bg-accent text-xl font-bold text-white shadow-xs">
                  {initials(form.name || me.name) || 'V'}
                </div>
              )}
              <div>
                <label className="gx-btn gx-btn-primary gx-btn-sm inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm transition">
                  <Upload size={13} /> Upload avatar
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
                          toast('Choose a JPG, PNG, GIF, or WEBP image.', 'bad')
                          e.target.value = ''
                          return
                        }
                        if (file.size > 1 * 1024 * 1024) {
                          toast('Profile photo must be 1 MB or smaller so it can be stored safely.', 'bad')
                          e.target.value = ''
                          return
                        }
                        const reader = new FileReader()
                        reader.onload = (ev) => {
                          const url = ev.target?.result as string
                          setForm((prev: any) => ({ ...prev, avatar_url: url, photo_url: url }))
                          toast('Avatar image loaded. Click "Save changes" to apply.', 'good')
                        }
                        reader.readAsDataURL(file)
                      }
                    }}
                  />
                </label>
                <p className="text-[11px] text-muted mt-1.5">
                  JPG, PNG, GIF or WEBP · maximum 1 MB.
                </p>
              </div>
            </div>
          </div>

          {/* 2x2 Form Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">Name</label>
              <input
                className="gx-input text-[13px]"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">Email</label>
              <input
                className="gx-input text-[13px]"
                value={me.email ?? ''}
                readOnly
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">Role</label>
              <input
                className="gx-input text-[13px] bg-surface-2/40 cursor-not-allowed"
                value={titleCase(me.role ?? '')}
                readOnly
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">Currency</label>
              <input
                className="gx-input text-[13px]"
                value={me.currency ?? 'USD'}
                readOnly
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">Job title</label>
              <input
                className="gx-input text-[13px]"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Sales Manager"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">Phone</label>
              <input
                className="gx-input text-[13px]"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555 0100"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={async () => {
                setBusy(true)
                try {
                  await patch('/api/auth/profile', form)
                  toast('Profile updated successfully.', 'good')
                  await refreshMe()
                } catch (err: any) {
                  toast(err?.message ?? 'Could not save profile.', 'bad')
                } finally {
                  setBusy(false)
                }
              }}
              disabled={busy}
              className="gx-btn gx-btn-primary gx-btn-sm rounded-lg px-4 font-semibold text-white shadow-sm"
            >
              Save changes
            </button>
          </div>
        </Card>

        {/* Card 2: Company Letterhead matching Screenshot 7 */}
        <Card className="p-5 bg-surface border-line shadow-xs">
          <div className="flex items-start gap-3 border-b border-line pb-4 mb-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <FileText size={16} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-ink">Company letterhead</h3>
              <p className="text-[11.5px] text-muted mt-0.5">
                Company name, logo, and address shown on quotes, invoices, and proposals.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {organization.loading ? <Spinner label="Loading organization profile" /> : organization.error ? (
              <ErrorState message={organization.error.message} onRetry={organization.reload} />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormRow label="Company name">
                    <input className="gx-input" value={orgForm.name} onChange={(event) => setOrgForm({ ...orgForm, name: event.target.value })} />
                  </FormRow>
                  <FormRow label="Company logo URL" hint="Use a publicly accessible HTTPS image URL.">
                    <input className="gx-input" type="url" value={orgForm.logo_url} onChange={(event) => setOrgForm({ ...orgForm, logo_url: event.target.value })} placeholder="https://example.com/logo.png" />
                  </FormRow>
                  <FormRow label="Website">
                    <input className="gx-input" type="url" value={orgForm.website} onChange={(event) => setOrgForm({ ...orgForm, website: event.target.value })} placeholder="https://example.com" />
                  </FormRow>
                  <FormRow label="Business phone">
                    <input className="gx-input" type="tel" value={orgForm.phone} onChange={(event) => setOrgForm({ ...orgForm, phone: event.target.value })} />
                  </FormRow>
                  <FormRow label="Address">
                    <input className="gx-input" value={orgForm.address} onChange={(event) => setOrgForm({ ...orgForm, address: event.target.value })} />
                  </FormRow>
                  <FormRow label="City">
                    <input className="gx-input" value={orgForm.city} onChange={(event) => setOrgForm({ ...orgForm, city: event.target.value })} />
                  </FormRow>
                  <FormRow label="Country">
                    <input className="gx-input" value={orgForm.country} onChange={(event) => setOrgForm({ ...orgForm, country: event.target.value })} />
                  </FormRow>
                </div>
                {orgForm.logo_url ? (
                  <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-2 p-3">
                    <img src={orgForm.logo_url} alt="Company logo preview" className="max-h-12 max-w-36 object-contain" />
                    <span className="text-[11px] text-muted">Logo preview for document letterheads</span>
                  </div>
                ) : null}
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="primary"
                    loading={orgBusy}
                    disabled={!canManageSettings || !orgForm.name.trim()}
                    onClick={async () => {
                      setOrgBusy(true)
                      try {
                        await patch('/api/org', orgForm)
                        await organization.reload()
                        await refreshMe()
                        toast('Company letterhead settings saved.', 'good')
                      } catch (error: any) {
                        toast(error?.message ?? 'Could not save company details.', 'bad')
                      } finally {
                        setOrgBusy(false)
                      }
                    }}
                  >
                    Save company details
                  </Button>
                </div>
                {!canManageSettings ? <p className="text-[11px] text-muted">Your role can view but not edit organization settings.</p> : null}
              </>
            )}
          </div>
        </Card>
        </>
        ) : activeTab === 'regional' ? (
          <Card className="p-5">
            <h3 className="text-[14px] font-bold text-ink">Date, time & region</h3>
            <p className="mt-1 text-[12px] text-muted">Choose how dates and times are displayed across GoFox.</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <FormRow label="Timezone">
                <input className="gx-input" value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} />
              </FormRow>
              <FormRow label="Language">
                <select className="gx-select" value={form.locale} onChange={(event) => setForm({ ...form, locale: event.target.value })}>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                </select>
              </FormRow>
            </div>
            <div className="mt-4 flex justify-end">
              <button className="gx-btn gx-btn-primary gx-btn-sm" disabled={busy} onClick={async () => {
                setBusy(true)
                try {
                  await patch('/api/auth/profile', form)
                  await refreshMe()
                  toast('Regional preferences updated.', 'good')
                } catch (error: any) {
                  toast(error?.message ?? 'Could not update preferences.', 'bad')
                } finally {
                  setBusy(false)
                }
              }}>Save preferences</button>
            </div>
          </Card>
        ) : (
          <Card className="p-5">
            <h3 className="text-[14px] font-bold text-ink">Advanced profile settings</h3>
            <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted">
              Security sessions, connected devices, API access, and account recovery controls are managed in Account & Users and Connected Apps.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/settings/account" className="gx-btn gx-btn-sm">Manage account & users</Link>
              <Link to="/settings/apps" className="gx-btn gx-btn-sm">Connected apps</Link>
            </div>
          </Card>
        )}
      </div>
    </SettingsShell>
  )
}


export function FinancialSettingsPage() {
  const { meta, toast } = useApp()
  const org = useFetch<{ org: Row; integrations: Row[] }>('/api/org')
  const currencyData = useFetch<{ baseCurrency: string; supportedCurrencies: string[]; rates: Row[] }>('/api/currencies')
  const docs = useFetch<{ data: Row[] }>('/api/resources/documents?doc_type=invoice&limit=50')
  const [currency, setCurrency] = useState('USD')
  const [currencies, setCurrencies] = useState<string[]>(['USD'])
  const [currencyBusy, setCurrencyBusy] = useState(false)
  const [rateFrom, setRateFrom] = useState('USD')
  const [rateTo, setRateTo] = useState('INR')
  const [rateValue, setRateValue] = useState('')
  const [rateBusy, setRateBusy] = useState(false)
  const [tickBusy, setTickBusy] = useState(false)

  useEffect(() => {
    if (org.data?.org) {
      const defaultCurrency = String(org.data.org.currency ?? 'USD')
      const supported = String(org.data.org.currencies ?? defaultCurrency).split(',').map((code) => code.trim()).filter(Boolean)
      setCurrency(defaultCurrency)
      setCurrencies(supported.includes(defaultCurrency) ? supported : [defaultCurrency, ...supported])
    }
  }, [org.data])

  if (org.loading) return <Spinner label="Loading financial settings" />
  if (org.error || !org.data) return <ErrorState message={org.error?.message ?? 'Unavailable'} onRetry={org.reload} />
  const gateways = org.data.integrations.filter((integration) => integration.category === 'Payments')
  const invoices = docs.data?.data ?? []
  const paid = invoices.filter((invoice) => invoice.status === 'paid')
  const outstanding = invoices.filter((invoice) => ['sent', 'overdue'].includes(invoice.status))

  return (
    <SettingsShell>
      <div className="p-5">
        <PageHeader title="Financial settings" subtitle="Currency defaults, gateways and invoice status" />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Kpi label="Paid invoices" value={paid.length} hint="Verified payment or manual mark-paid" icon={<Wallet size={15} />} tone="good" />
        <Kpi label="Outstanding" value={outstanding.length} hint="Sent or overdue" tone="info" />
        <Kpi label="Payment gateways" value={`${gateways.filter((g) => g.status === 'connected').length}/${gateways.length}`} hint="Connected" tone="accent" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h3 className="mb-3 text-[13px] font-semibold">Currency</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormRow label="Default currency">
              <select
                className="gx-select"
                value={currency}
                onChange={(event) => {
                  const nextCurrency = event.target.value
                  setCurrency(nextCurrency)
                  setCurrencies((current) => current.includes(nextCurrency) ? current : [...current, nextCurrency])
                }}
              >
                {['USD', 'EUR', 'GBP', 'INR', 'AED', 'CAD', 'AUD', 'SGD', 'JPY'].map((code) => <option key={code}>{code}</option>)}
              </select>
            </FormRow>
            <fieldset>
              <legend className="mb-1.5 text-[12px] font-medium text-ink">Supported currencies</legend>
              <div className="flex flex-wrap gap-2">
                {['USD', 'EUR', 'GBP', 'INR', 'AED', 'CAD', 'AUD', 'SGD', 'JPY'].map((code) => (
                  <label key={code} className="flex items-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-[11.5px]">
                    <input
                      type="checkbox"
                      className="accent-[var(--color-accent)]"
                      checked={currencies.includes(code)}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...new Set([...currencies, code])]
                          : currencies.filter((item) => item !== code)
                        setCurrencies(next)
                        if (!next.includes(currency) && next.length) setCurrency(next[0])
                      }}
                    />
                    {code}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <Button
            size="sm"
            variant="primary"
            className="mt-3"
            onClick={async () => {
              setCurrencyBusy(true)
              try {
                await patch('/api/org', { currency, currencies: currencies.join(',') })
                toast('Currency updated.', 'good')
                org.reload()
              } catch (error: any) {
                toast(error?.message ?? 'Could not update the currency.', 'bad')
              } finally {
                setCurrencyBusy(false)
              }
            }}
            loading={currencyBusy}
            disabled={!meta?.permissions.canManageSettings || !currencies.length || !currencies.includes(currency)}
          >
            Save currency
          </Button>
          <p className="mt-2 text-[11px] text-muted">
            Historical deals and invoices retain their original transaction currency and exchange-rate snapshot when base currency changes.
          </p>

          {/* Exchange Rate Management */}
          <div className="mt-4 pt-4 border-t border-line space-y-3">
            <h4 className="text-[12.5px] font-semibold text-ink">Exchange Rates</h4>
            <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
              <select className="gx-select text-[12px]" value={rateFrom} onChange={(e) => setRateFrom(e.target.value)}>
                {['USD', 'EUR', 'GBP', 'INR', 'AED', 'CAD', 'AUD', 'SGD', 'JPY'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <select className="gx-select text-[12px]" value={rateTo} onChange={(e) => setRateTo(e.target.value)}>
                {['USD', 'EUR', 'GBP', 'INR', 'AED', 'CAD', 'AUD', 'SGD', 'JPY'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <input
                type="number"
                step="0.0001"
                min="0"
                placeholder="Rate"
                value={rateValue}
                onChange={(e) => setRateValue(e.target.value)}
                className="gx-input text-[12px]"
              />
              <Button
                size="sm"
                variant="primary"
                loading={rateBusy}
                disabled={!meta?.permissions.canManageSettings || !rateValue || Number(rateValue) <= 0 || rateFrom === rateTo}
                onClick={async () => {
                  setRateBusy(true)
                  try {
                    await post('/api/currencies/rates', {
                      from_currency: rateFrom,
                      to_currency: rateTo,
                      rate: Number(rateValue),
                    })
                    setRateValue('')
                    currencyData.reload()
                    toast(`Exchange rate ${rateFrom} → ${rateTo} saved.`, 'good')
                  } catch (err: any) {
                    toast(err?.message ?? 'Could not save exchange rate.', 'bad')
                  } finally {
                    setRateBusy(false)
                  }
                }}
              >
                Save Rate
              </Button>
            </div>

            {(currencyData.data?.rates?.length ?? 0) > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto gx-scroll">
                {currencyData.data?.rates.slice(0, 8).map((r) => (
                  <div key={String(r.id)} className="flex items-center justify-between rounded-lg bg-surface-2 px-2.5 py-1.5 text-[11.5px]">
                    <span className="font-medium text-ink">1 {String(r.from_currency)} = {String(r.rate)} {String(r.to_currency)}</span>
                    <span className="text-faint">{String(r.effective_date)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="mb-3 text-[13px] font-semibold">Payment gateways</h3>
          <div className="space-y-2">
            {gateways.map((gateway) => (
              <div key={gateway.id} className="flex items-center justify-between gap-2 rounded-lg border border-line p-2.5">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium">{gateway.label}</div>
                  <div className="truncate text-[11px] text-muted">{gateway.note}</div>
                </div>
                <StatusBadge value={gateway.status} />
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Checkout and webhook reconciliation require provider keys. Add them in Connected Apps; no payment is marked successful from a browser
            redirect.
          </p>
        </Card>
      </div>

      <Card className="mt-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-semibold">Background scheduler</h3>
            <p className="text-[11.5px] text-muted">Resumes waiting workflow runs, sends due campaigns and advances sequence steps for this tenant.</p>
          </div>
          <Button
            size="sm"
            loading={tickBusy}
            onClick={async () => {
              setTickBusy(true)
              try {
                const result = await post<{ resumed: number; campaigns: number; sequences: number }>('/api/scheduler/tick')
                toast(`Resumed ${result.resumed} runs, sent ${result.campaigns} campaigns, advanced ${result.sequences} sequences.`, 'good')
              } catch (error: any) {
                toast(error?.message ?? 'Scheduler run failed.', 'bad')
              } finally {
                setTickBusy(false)
              }
            }}
          >
            <RefreshCw size={13} /> Run scheduler now
          </Button>
        </div>
      </Card>
      </div>
    </SettingsShell>
  )
}

/* ------------------------------------------------------------ connected apps */
type Integration = {
  id: string
  provider: string
  label: string
  category: string
  description: string
  features: string[]
  auth: 'oauth' | 'apikey' | 'unavailable'
  keyHint: string | null
  docs: string
  color: string
  mono: string
  featured: boolean
  connectable: boolean
  status: string
  mode: string
  account: string | null
  last_sync: string | null
  note: string | null
  credential_stored: boolean
}

const STATUS_LABEL: Record<string, string> = {
  connected: 'Connected',
  not_connected: 'Available',
  error: 'Needs attention',
}

export function ConnectedAppsPage() {
  const { toast, meta } = useApp()
  const { data, loading, error, reload } = useFetch<{ integrations: Integration[]; categories: string[] }>('/api/integrations')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [filter, setFilter] = useState<'all' | 'connected' | 'available'>('all')
  const [detail, setDetail] = useState<Integration | null>(null)
  const [connectModal, setConnectModal] = useState<Integration | null>(null)
  const [twilioForm, setTwilioForm] = useState({ account_sid: '', auth_token: '', from_number: '' })
  const [whatsappForm, setWhatsappForm] = useState({ token: '', app_id: '', business_name: '' })
  const [smtpForm, setSmtpForm] = useState({ smtp_server: '', smtp_port: '587', username: '', password: '', from_email: '', from_name: '' })
  const [elevenlabsForm, setElevenlabsForm] = useState({ api_key: '' })
  const [apiKey, setApiKey] = useState('')
  const [from, setFrom] = useState('')
  const [busy, setBusy] = useState(false)
  const [logs, setLogs] = useState<Row[] | null>(null)
  const [logsError, setLogsError] = useState<string | null>(null)
  const canManage = Boolean(meta?.permissions.canManageSettings)
  const [notice, setNotice] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const connected = params.get('connected')
    const failure = params.get('connect_error')
    const detail = params.get('detail')
    const vars = params.get('vars')
    if (connected) return { tone: 'good' as const, text: `${connected === 'gmail' ? 'Gmail' : connected} connected. Open Email accounts to run the first synchronisation.` }
    if (!failure) return null
    const messages: Record<string, string> = {
      not_configured: `This deployment has no OAuth client for that provider. Add ${vars || 'the client credentials'} as Worker secrets, then reconnect.`,
      denied: 'Sign-in was cancelled or permission was not granted. Nothing was connected.',
      state: 'The OAuth state check failed (expired or tampered link). Start again from this page.',
      exchange: 'The provider rejected the authorization code. Check the client secret and redirect URI.',
      no_oauth: 'This provider does not use OAuth.',
      unknown_provider: 'The provider is not registered for this workspace.',
      provider: 'The provider returned an error instead of an authorization code.',
    }
    return { tone: 'bad' as const, text: `${messages[failure] ?? 'The connection did not complete.'}${detail ? ` (${detail})` : ''}` }
  })

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') reload()
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [reload])

  useEffect(() => {
    if (!detail) return
    let active = true
    setLogs(null)
    setLogsError(null)
    get<{ logs: Row[] }>(`/api/integrations/${detail.provider}/logs`)
      .then((result) => {
        if (active) setLogs(result.logs)
      })
      .catch((error: any) => {
        if (active) setLogsError(error?.message ?? 'Could not load connection activity.')
      })
    return () => {
      active = false
    }
  }, [detail?.provider])

  if (loading) return <Spinner label="Loading marketplace" />
  if (error || !data) return <ErrorState message={error?.message ?? 'Unavailable'} onRetry={reload} />

  const items = data.integrations
  const connected = items.filter((item) => item.status === 'connected')
  const term = query.trim().toLowerCase()
  const visible = items.filter((item) => {
    if (category !== 'All' && item.category !== category) return false
    if (filter === 'connected' && item.status !== 'connected') return false
    if (filter === 'available' && item.status === 'connected') return false
    if (!term) return true
    return [item.label, item.category, item.description, ...(item.features ?? [])].join(' ').toLowerCase().includes(term)
  })
  const featured = items.filter((item) => item.featured && item.status !== 'connected').slice(0, 3)

  const openConnect = (item: Integration) => {
    if (item.auth === 'oauth') {
      window.location.assign(`/api/integrations/${item.provider}/connect`)
      return
    }
    setConnectModal(item)
  }

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!connectModal) return
    setBusy(true)
    try {
      let config: Record<string, unknown> = {}
      let key = ''
      if (connectModal.provider === 'twilio') {
        config = { ...twilioForm }
        key = `${twilioForm.account_sid}:${twilioForm.auth_token}`
      } else if (connectModal.provider === 'whatsapp') {
        config = { ...whatsappForm }
        key = whatsappForm.token
      } else if (connectModal.provider === 'smtp') {
        config = { ...smtpForm }
        key = smtpForm.password
      } else if (connectModal.provider === 'elevenlabs') {
        config = { ...elevenlabsForm }
        key = elevenlabsForm.api_key
      }

      const result = await post<{ account?: string }>(`/api/integrations/${connectModal.provider}`, {
        action: 'connect',
        apiKey: key,
        config,
      })
      toast(`${connectModal.label} connected${result.account ? ` · ${result.account}` : ''}.`, 'good')
      setConnectModal(null)
      setTwilioForm({ account_sid: '', auth_token: '', from_number: '' })
      setWhatsappForm({ token: '', app_id: '', business_name: '' })
      setSmtpForm({ smtp_server: '', smtp_port: '587', username: '', password: '', from_email: '', from_name: '' })
      setElevenlabsForm({ api_key: '' })
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'The provider rejected those credentials.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const openDetail = (item: Integration) => {
    setDetail(item)
    setApiKey('')
    setFrom('')
    setLogs(null)
    setLogsError(null)
  }

  const refreshDetail = async (provider: string) => {
    try {
      const result = await get<{ integrations: Integration[] }>('/api/integrations')
      const next = result.integrations.find((item) => item.provider === provider)
      if (next) setDetail((current) => current?.provider === provider ? next : current)
    } catch (error: any) {
      toast(error?.message ?? `Could not refresh ${provider} connection status.`, 'bad')
    }
  }

  const closeConnect = () => {
    if (busy) return
    setConnectModal(null)
    setTwilioForm({ account_sid: '', auth_token: '', from_number: '' })
    setWhatsappForm({ token: '', app_id: '', business_name: '' })
    setSmtpForm({ smtp_server: '', smtp_port: '587', username: '', password: '', from_email: '', from_name: '' })
    setElevenlabsForm({ api_key: '' })
  }

  const closeDetail = () => {
    setDetail(null)
    setApiKey('')
    setFrom('')
    setLogs(null)
    setLogsError(null)
  }

  const connect = async () => {
    if (!detail) return
    setBusy(true)
    try {
      const result = await post<{ account?: string }>(`/api/integrations/${detail.provider}`, {
        action: 'connect',
        apiKey,
        config: detail.provider === 'twilio' && from.trim() ? { from: from.trim() } : {},
      })
      toast(`${detail.label} connected${result.account ? ` · ${result.account}` : ''}.`, 'good')
      setApiKey('')
      reload()
      await refreshDetail(detail.provider)
    } catch (err: any) {
      toast(err?.message ?? 'The provider rejected those credentials.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const test = async (provider: string) => {
    setBusy(true)
    try {
      const result = await post<{ account?: string }>(`/api/integrations/${provider}/test`, {})
      toast(`Connection verified${result.account ? ` · ${result.account}` : ''}.`, 'good')
      reload()
      await refreshDetail(provider)
    } catch (err: any) {
      toast(err?.message ?? 'The connection test failed.', 'bad')
      reload()
      await refreshDetail(provider)
    } finally {
      setBusy(false)
    }
  }

  const disconnect = async (provider: string) => {
    if (!window.confirm('Disconnect this app? The stored credential is deleted and connected automations stop using it.')) return
    setBusy(true)
    try {
      await post(`/api/integrations/${provider}`, { action: 'disconnect' })
      toast('Disconnected.', 'good')
      reload()
      if (detail?.provider === provider) setDetail(null)
    } catch (err: any) {
      toast(err?.message ?? 'Could not disconnect.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  const buttonFor = (item: Integration) => {
    if (item.status === 'connected') {
      return (
        <div className="flex items-center gap-1.5">
          <Button size="sm" onClick={() => void test(item.provider)} disabled={busy || !canManage}>
            Test
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void disconnect(item.provider)} disabled={busy || !canManage}>
            Disconnect
          </Button>
        </div>
      )
    }
    return (
      <Button size="sm" variant="primary" disabled={!canManage} onClick={() => openConnect(item)}>
        + Connect
      </Button>
    )
  }

  return (
    <SettingsShell>
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Integration marketplace" subtitle="Connect the services this workspace actually uses. A connection is only marked live after the provider accepts the credential.">
          <Badge tone={connected.length ? 'good' : 'default'}>{connected.length} connected</Badge>
          <Button size="sm" onClick={() => reload()}>
            <RefreshCw size={13} /> Refresh
          </Button>
        </PageHeader>

      {notice ? (
        <div className={`mx-4 mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[12px] ${notice.tone === 'bad' ? 'border-danger/25 bg-danger-soft text-danger' : 'border-good/25 bg-good-soft text-good'}`}>
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <div className="flex-1">{notice.text}</div>
          <button className="text-[11px] font-semibold underline opacity-70" onClick={() => { setNotice(null); window.history.replaceState({}, '', '/settings/apps') }}>Dismiss</button>
        </div>
      ) : null}

      <div className="border-b border-line bg-surface px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Plug size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input
              className="gx-input gx-input-icon"
              placeholder="Search providers, categories or features…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-line bg-surface-2 p-0.5">
            {(['all', 'connected', 'available'] as const).map((value) => (
              <button
                key={value}
                className={cx('rounded-md px-2.5 py-1 text-[11.5px] font-medium capitalize', filter === value ? 'bg-surface text-ink shadow-[var(--shadow-card)]' : 'text-muted')}
                onClick={() => setFilter(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {data.categories.map((item) => (
            <button
              key={item}
              className={cx('gx-badge', category === item && 'gx-badge-accent')}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto gx-scroll p-5">
        {featured.length ? (
          <div className="mb-5">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Featured</h2>
            <div className="grid gap-3 lg:grid-cols-3">
              {featured.map((item) => (
                <button
                  key={item.provider}
                  className="gx-card group relative overflow-hidden p-3.5 text-left transition hover:border-accent"
                  onClick={() => openDetail(item)}
                >
                  <div className="absolute inset-x-0 top-0 h-0.5" style={{ background: item.color }} />
                  <div className="flex items-start gap-2.5">
                    <Monogram item={item} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold">{item.label}</div>
                      <div className="text-[11px] text-faint">{item.category}</div>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11.5px] leading-snug text-muted">{item.description}</p>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
            {filter === 'connected' ? 'Connected apps' : filter === 'available' ? 'Available apps' : 'All integrations'}
          </h2>
          <span className="text-[11px] text-faint">{visible.length} providers</span>
        </div>

        {visible.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Plug size={18} />}
              title="No integrations match"
              description="Try another category or clear the search to see every supported provider."
              action={
                <Button size="sm" onClick={() => { setQuery(''); setCategory('All'); setFilter('all') }}>
                  Clear filters
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((item) => (
              <Card key={item.provider} className="flex flex-col p-4 border border-line rounded-xl bg-surface hover:shadow-sm transition">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <Monogram item={item} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-[13.5px] font-semibold text-ink">{item.label}</h3>
                        <button
                          type="button"
                          className="text-faint hover:text-ink transition p-0.5"
                          title="View provider details"
                          onClick={() => openDetail(item)}
                        >
                          <Info size={13} />
                        </button>
                      </div>
                      <div className="text-[11px] text-faint mt-0.5">{item.category}</div>
                    </div>
                  </div>
                  {item.status === 'connected' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-2 text-faint shrink-0">
                      Not connected
                    </span>
                  )}
                </div>

                <p className="mt-2.5 line-clamp-2 min-h-[32px] text-[12px] leading-relaxed text-muted">{item.description}</p>

                {item.status === 'connected' && item.account ? (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1 text-[11.5px] font-mono text-ink border border-line">
                    <span className="truncate">{item.account}</span>
                  </div>
                ) : null}

                <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-line/60">
                  <div className="flex flex-wrap gap-1">
                    {(item.features ?? []).slice(0, 2).map((feature) => (
                      <span key={feature} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-muted">
                        {feature}
                      </span>
                    ))}
                  </div>
                  {buttonFor(item)}
                </div>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[11.5px] text-muted">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-good" />
          <p>
            Credentials are verified live against provider APIs before saving, stored securely server-side, and never returned to the browser.
          </p>
        </div>
      </div>

      {/* Dedicated Connect Modals matching competitor screenshots */}
      <Modal
        open={Boolean(connectModal)}
        onClose={closeConnect}
        title={
          connectModal?.provider === 'twilio'
            ? 'Connect Send SMS (Twilio)'
            : connectModal?.provider === 'whatsapp'
              ? 'Connect WhatsApp'
              : connectModal?.provider === 'smtp'
                ? 'Connect Send Email (SMTP)'
                : connectModal?.provider === 'elevenlabs'
                  ? 'Connect ElevenLabs Voice'
                  : `Connect ${connectModal?.label ?? 'App'}`
        }
      >
        {connectModal ? (
          <div>
            {connectModal.provider === 'elevenlabs' ? (
              <form onSubmit={handleConnectSubmit} className="space-y-4">
                <p className="text-[12px] text-faint font-medium">Follow the steps to link your ElevenLabs account.</p>
                <div className="pt-2 border-t border-line">
                  <div className="text-[11.5px] font-medium text-faint mb-1">Step 1 of 5 · API key</div>
                  <h4 className="text-[14px] font-semibold text-ink">Connect ElevenLabs Voice</h4>
                  <p className="text-[12px] text-muted mt-0.5 mb-3">Paste your ElevenLabs API key. Find it under your ElevenLabs profile.</p>
                  <div>
                    <label className="block text-[12px] font-medium text-ink mb-1">API key</label>
                    <input
                      type="password"
                      className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                      placeholder="•"
                      value={elevenlabsForm.api_key}
                      onChange={(e) => setElevenlabsForm({ api_key: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end items-center gap-2 pt-3 border-t border-line">
                  <Button type="button" size="sm" variant="ghost" onClick={closeConnect} disabled={busy}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" variant="primary" loading={busy} disabled={!elevenlabsForm.api_key.trim()}>
                    Validate →
                  </Button>
                </div>
              </form>
            ) : connectModal.provider === 'twilio' ? (
              <form onSubmit={handleConnectSubmit} className="space-y-3.5">
                <p className="text-[12px] text-muted -mt-1">Enter your credentials. They will be validated before saving.</p>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">account_sid</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="Twilio Account SID"
                    value={twilioForm.account_sid}
                    onChange={(e) => setTwilioForm({ ...twilioForm, account_sid: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">auth_token</label>
                  <input
                    type="password"
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="Twilio Auth Token"
                    value={twilioForm.auth_token}
                    onChange={(e) => setTwilioForm({ ...twilioForm, auth_token: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">from_number</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="Twilio phone number to send from"
                    value={twilioForm.from_number}
                    onChange={(e) => setTwilioForm({ ...twilioForm, from_number: e.target.value })}
                    required
                  />
                </div>
                <div className="flex justify-end pt-3 border-t border-line">
                  <Button type="submit" size="sm" variant="primary" loading={busy}>
                    Save & Verify
                  </Button>
                </div>
              </form>
            ) : connectModal.provider === 'whatsapp' ? (
              <form onSubmit={handleConnectSubmit} className="space-y-3.5">
                <p className="text-[12px] text-muted -mt-1">Enter your credentials. They will be validated before saving.</p>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">token</label>
                  <input
                    type="password"
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="WhatsApp / Meta access token"
                    value={whatsappForm.token}
                    onChange={(e) => setWhatsappForm({ ...whatsappForm, token: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">app_id</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="WhatsApp Business Account ID (WABA ID)"
                    value={whatsappForm.app_id}
                    onChange={(e) => setWhatsappForm({ ...whatsappForm, app_id: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">business_name</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="Business display name"
                    value={whatsappForm.business_name}
                    onChange={(e) => setWhatsappForm({ ...whatsappForm, business_name: e.target.value })}
                    required
                  />
                </div>
                <div className="flex justify-end pt-3 border-t border-line">
                  <Button type="submit" size="sm" variant="primary" loading={busy}>
                    Save & Verify
                  </Button>
                </div>
              </form>
            ) : connectModal.provider === 'smtp' ? (
              <form onSubmit={handleConnectSubmit} className="space-y-3.5">
                <p className="text-[12px] text-muted -mt-1">Enter your credentials. They will be validated before saving.</p>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">smtp_server</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="SMTP server address"
                    value={smtpForm.smtp_server}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtp_server: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">smtp_port</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="SMTP port, e.g. 2525 (Amazon SES: 2587)"
                    value={smtpForm.smtp_port}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtp_port: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">username</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="SMTP username"
                    value={smtpForm.username}
                    onChange={(e) => setSmtpForm({ ...smtpForm, username: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">password</label>
                  <input
                    type="password"
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="SMTP password"
                    value={smtpForm.password}
                    onChange={(e) => setSmtpForm({ ...smtpForm, password: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">from_email</label>
                  <input
                    type="email"
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="Sender email address"
                    value={smtpForm.from_email}
                    onChange={(e) => setSmtpForm({ ...smtpForm, from_email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">from_name</label>
                  <input
                    className="w-full px-3 py-2 border border-line rounded-lg text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-surface"
                    placeholder="Sender name"
                    value={smtpForm.from_name}
                    onChange={(e) => setSmtpForm({ ...smtpForm, from_name: e.target.value })}
                  />
                </div>
                <div className="flex justify-end pt-3 border-t border-line">
                  <Button type="submit" size="sm" variant="primary" loading={busy}>
                    Save & Verify
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={closeDetail}
        title={detail ? `${detail.label} · ${detail.category}` : 'Integration'}
        wide
        footer={
          detail ? (
            <>
              <Button size="sm" onClick={closeDetail}>Close</Button>
              {detail.status === 'connected' ? (
                <>
                  <Button size="sm" onClick={() => void test(detail.provider)} loading={busy} disabled={!canManage}>
                    Test connection
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => void disconnect(detail.provider)} disabled={busy || !canManage}>
                    Disconnect
                  </Button>
                </>
              ) : detail.auth === 'apikey' ? (
                <Button size="sm" variant="primary" loading={busy} disabled={apiKey.trim().length < 8 || !canManage} onClick={() => void connect()}>
                  Verify and connect
                </Button>
              ) : detail.auth === 'oauth' ? (
                <Button size="sm" variant="primary" disabled={!canManage} onClick={() => window.location.assign(`/api/integrations/${detail.provider}/connect`)}>
                  Connect with OAuth
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Monogram item={detail} size={44} />
              <div className="min-w-0">
                <p className="text-[13px] leading-relaxed text-muted">{detail.description}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone={detail.status === 'connected' ? 'good' : detail.status === 'error' ? 'danger' : 'default'}>
                    {STATUS_LABEL[detail.status] ?? detail.status}
                  </Badge>
                  <Badge tone="info">{detail.auth === 'oauth' ? 'OAuth' : detail.auth === 'apikey' ? 'API key' : 'Multi-field setup'}</Badge>
                  {detail.account ? <Badge>{detail.account}</Badge> : null}
                  {detail.last_sync ? <span className="text-[10.5px] text-faint">verified {formatDateTime(detail.last_sync)}</span> : null}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Card className="p-3">
                <h4 className="mb-1.5 text-[12px] font-semibold">What it enables</h4>
                <ul className="space-y-1 text-[11.5px] text-muted">
                  {(detail.features ?? []).map((feature) => (
                    <li key={feature} className="flex items-center gap-1.5">
                      <Check size={11} className="text-good" /> {feature}
                    </li>
                  ))}
                  {(detail.features ?? []).length === 0 ? <li>No capabilities are wired for this provider yet.</li> : null}
                </ul>
              </Card>
              <Card className="p-3">
                <h4 className="mb-1.5 text-[12px] font-semibold">Setup</h4>
                <p className="text-[11.5px] leading-relaxed text-muted">{detail.docs}</p>
                {detail.keyHint ? (
                  <p className="mt-1.5 text-[11px] text-faint">
                    Credential format: <code className="rounded bg-surface-2 px-1">{detail.keyHint}</code>
                  </p>
                ) : null}
              </Card>
            </div>

            {detail.status !== 'connected' && detail.auth === 'apikey' ? (
              <div className="space-y-2.5 rounded-lg border border-line bg-surface-2 p-3">
                <FormRow label="Credential">
                  <input
                    className="gx-input font-mono"
                    type="password"
                    autoComplete="off"
                    placeholder={detail.keyHint ?? 'Paste the API key'}
                    value={apiKey}
                    onChange={(event) => setApiKey(event.target.value)}
                  />
                </FormRow>
                {detail.provider === 'twilio' ? (
                  <FormRow label="Sending number" hint="E.164, verified in Twilio">
                    <input className="gx-input font-mono" placeholder="+14155550100" value={from} onChange={(event) => setFrom(event.target.value)} />
                  </FormRow>
                ) : null}
                <p className="text-[11px] text-faint">Nothing is saved unless the provider accepts the credential.</p>
              </div>
            ) : null}

            <div>
              <h4 className="mb-1.5 text-[12px] font-semibold">Connection activity</h4>
              {logsError ? (
                  <p role="alert" className="text-[11.5px] text-danger">
                    {logsError}{' '}
                    <button
                      className="font-semibold underline"
                      onClick={async () => {
                        setLogs(null)
                        setLogsError(null)
                        try {
                          const result = await get<{ logs: Row[] }>(`/api/integrations/${detail.provider}/logs`)
                          setLogs(result.logs)
                        } catch (error: any) {
                          setLogsError(error?.message ?? 'Could not load connection activity.')
                        }
                      }}
                    >
                      Retry
                    </button>
                  </p>
                ) : logs === null ? (
                <p className="text-[11.5px] text-muted">Loading…</p>
              ) : logs.length === 0 ? (
                <p className="text-[11.5px] text-muted">No connection events recorded for this provider yet.</p>
              ) : (
                <ul className="divide-y divide-line rounded-lg border border-line">
                  {logs.map((log) => (
                    <li key={String(log.id)} className="flex items-start gap-2 px-2.5 py-1.5">
                      <AlertTriangle size={11} className={cx('mt-0.5 shrink-0', log.type === 'integration.test_failed' ? 'text-danger' : 'text-faint')} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px]">{String(log.summary)}</span>
                        <span className="block text-[10.5px] text-faint">
                          {String(log.actor ?? 'System')} · {formatDateTime(log.created_at)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
    </SettingsShell>
  )
}

function Monogram({ item, size = 32 }: { item: { label: string; color: string; mono: string }; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-lg font-bold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.33,
        background: `${item.color}14`,
        color: item.color,
        border: `1px solid ${item.color}33`,
      }}
      aria-hidden="true"
    >
      {item.mono}
    </span>
  )
}

/* ------------------------------------------------------- integration detail */
const PROVIDER_META: Record<string, { name: string; description: string; category: string; scopes: string[]; setup: string[] }> = {
  gmail: {
    name: 'Gmail',
    description: 'Send and receive email from your CRM. Emails sent through campaigns are tracked and attributed to contacts.',
    category: 'Communication',
    scopes: ['gmail.send', 'gmail.readonly'],
    setup: [
      'Enable the Gmail API in Google Cloud Console.',
      'Create an OAuth 2.0 client ID (Web application).',
      'Add the redirect URI: https://<your-host>/api/integrations/gmail/callback',
      'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET as Worker secrets.',
    ],
  },
  microsoft365: {
    name: 'Microsoft 365',
    description: 'Connect Outlook for email sending and calendar synchronization.',
    category: 'Communication',
    scopes: ['Mail.Send', 'Calendars.ReadWrite'],
    setup: [
      'Register an application in Azure AD.',
      'Add the redirect URI: https://<your-host>/api/integrations/microsoft365/callback',
      'Set MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET as Worker secrets.',
    ],
  },
  google_calendar: {
    name: 'Google Calendar',
    description: 'Sync meetings and events between Google Calendar and the CRM.',
    category: 'Communication',
    scopes: ['calendar.events'],
    setup: ['Enable the Google Calendar API.', 'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET as Worker secrets.'],
  },
  whatsapp: {
    name: 'WhatsApp Business',
    description: 'Send WhatsApp messages and manage conversations from the CRM.',
    category: 'Communication',
    scopes: ['whatsapp_business_messaging'],
    setup: ['Create a WhatsApp Business account in Meta Business Manager.', 'Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID as Worker secrets.'],
  },
  slack: {
    name: 'Slack',
    description: 'Receive CRM notifications in Slack channels.',
    category: 'Productivity',
    scopes: ['chat:write', 'channels:read'],
    setup: ['Create a Slack app.', 'Set SLACK_BOT_TOKEN and SLACK_SIGNING_SECRET as Worker secrets.'],
  },
  openai: {
    name: 'OpenAI',
    description: 'Routes the CRM assistant to an OpenAI model. Without a key the assistant answers from your CRM data using server-side queries only.',
    category: 'AI',
    scopes: [],
    setup: [
      'Create an API key in the OpenAI dashboard.',
      'Store it as the OPENAI_API_KEY Worker secret — never in the browser bundle.',
      'Connect the provider here to switch the assistant from rules-based mode to the model.',
    ],
  },
  anthropic: {
    name: 'Anthropic',
    description: 'Routes the CRM assistant to a Claude model. The key stays in the Worker secret store.',
    category: 'AI',
    scopes: [],
    setup: [
      'Create an API key in the Anthropic console.',
      'Store it as the ANTHROPIC_API_KEY Worker secret.',
      'Connect the provider here to activate model-backed answers.',
    ],
  },
  webhooks: {
    name: 'Webhooks',
    description: 'Send and receive webhook events for custom integrations.',
    category: 'Automation',
    scopes: [],
    setup: ['Configure webhook URLs in your external system.', 'Set WEBHOOK_SECRET as a Worker secret for signature verification.'],
  },
}

export { EmailAccountsPage } from './email-accounts'

export function IntegrationDetailPage({ provider }: { provider: string }) {
  const { toast, meta } = useApp()
  const { data, loading, error, reload } = useFetch<{ org: Row; integrations: Row[] }>('/api/org')
  const [busy, setBusy] = useState(false)
  const canManage = Boolean(meta?.permissions.canManageSettings)
  const integration = data?.integrations.find((row) => row.provider === provider)
  const pm = PROVIDER_META[provider] ?? { name: titleCase(provider), description: 'Integration provider.', category: 'Other', scopes: [], setup: [] }
  const isOAuth = ['gmail', 'microsoft365'].includes(provider)

  if (loading) return <SettingsShell><Spinner label="Loading integration" /></SettingsShell>
  if (error || !data) return <SettingsShell><ErrorState message={error?.message ?? 'Unavailable'} onRetry={reload} /></SettingsShell>
  if (!integration) {
    return (
      <SettingsShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
          <div className="text-[46px] font-semibold text-faint">404</div>
          <h1 className="mt-1 text-[17px] font-semibold">Integration not found</h1>
          <p className="mt-1 max-w-sm text-[12.5px] text-muted">The integration "{provider}" is not registered for this workspace. Check the provider name or contact your administrator.</p>
          <Button size="sm" variant="primary" className="mt-4" onClick={() => window.location.assign('/settings/apps')}>Back to Connected Apps</Button>
        </div>
      </SettingsShell>
    )
  }

  return (
    <SettingsShell>
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title={pm.name} subtitle={pm.description}>
          <Button size="sm" onClick={() => window.location.assign('/settings/apps')}>Back to all apps</Button>
        </PageHeader>
        <div className="min-h-0 flex-1 overflow-auto gx-scroll p-5">
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {/* Status card */}
            <Card className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[13px] font-semibold">Connection status</h3>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge value={integration.status} />
                    {integration.mode === 'sandbox' ? <Badge tone="warn">sandbox</Badge> : null}
                    {integration.account ? <span className="text-[11.5px] text-muted">{integration.account}</span> : null}
                  </div>
                </div>
                <Plug size={24} className="text-faint" />
              </div>
              {integration.last_sync ? (
                <p className="mt-2 text-[11.5px] text-muted">Last synchronized: {formatDateTime(integration.last_sync)}</p>
              ) : (
                <p className="mt-2 text-[11.5px] text-muted">Never synchronized.</p>
              )}
              {integration.note ? <p className="mt-2 text-[11.5px] text-muted">{integration.note}</p> : null}
            </Card>

            {/* Permissions */}
            {pm.scopes.length > 0 ? (
              <Card className="p-4">
                <h3 className="mb-2 text-[13px] font-semibold">Required permissions</h3>
                <div className="flex flex-wrap gap-1.5">
                  {pm.scopes.map((scope) => (
                    <span key={scope} className="gx-badge">{scope}</span>
                  ))}
                </div>
              </Card>
            ) : null}

            {/* Setup instructions */}
            {integration.status !== 'connected' ? (
              <Card className="p-4">
                <h3 className="mb-2 text-[13px] font-semibold">Setup instructions</h3>
                <ol className="list-decimal space-y-1.5 pl-5 text-[12px] text-muted">
                  {pm.setup.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </Card>
            ) : null}

            {/* Actions */}
            <Card className="p-4">
              <h3 className="mb-3 text-[13px] font-semibold">Actions</h3>
              <div className="flex flex-wrap gap-2">
                {integration.status === 'connected' ? (
                  <>
                    <Button
                      size="sm"
                      onClick={async () => {
                        setBusy(true)
                        try {
                          const result = await post<{ account?: string }>(`/api/integrations/${provider}/test`, {})
                          toast(`Connection verified${result.account ? ` · ${result.account}` : ''}.`, 'good')
                          reload()
                        } catch (err: any) {
                          toast(err?.message ?? 'The connection test failed.', 'bad')
                          reload()
                        } finally {
                          setBusy(false)
                        }
                      }}
                      disabled={!canManage || busy}
                    >
                      Test connection
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        setBusy(true)
                        try {
                          await post(`/api/integrations/${provider}`, { action: 'disconnect' })
                          toast(`${pm.name} disconnected.`, 'good')
                          reload()
                        } catch (err: any) {
                          toast(err?.message ?? 'Could not disconnect.', 'bad')
                        } finally {
                          setBusy(false)
                        }
                      }}
                      disabled={!canManage || busy}
                    >
                      Disconnect
                    </Button>
                  </>
                ) : isOAuth ? (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!canManage}
                    onClick={() => window.location.assign(`/api/integrations/${provider}/connect`)}
                  >
                    Connect with OAuth
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!canManage}
                    onClick={async () => {
                      try {
                        const result = await post<{ status: string; mode?: string }>(`/api/integrations/${provider}`, { action: 'connect' })
                        toast(result.mode === 'sandbox' ? 'Sandbox adapter connected.' : 'Connected.', 'good')
                        reload()
                      } catch (err: any) {
                        toast(err?.message ?? 'Connection failed.', 'bad')
                      }
                    }}
                  >
                    Connect
                  </Button>
                )}
                <Button size="sm" onClick={() => window.location.assign('/settings/apps')}>Back to all apps</Button>
              </div>
              {!canManage ? <p className="mt-2 text-[11px] text-warn">Your role can view but not change connections.</p> : null}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <Card className="p-4">
              <h3 className="mb-2 text-[13px] font-semibold">Provider info</h3>
              <dl className="space-y-2 text-[12px]">
                <div className="flex justify-between"><dt className="text-muted">Name</dt><dd className="font-medium">{pm.name}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Category</dt><dd>{pm.category}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Provider ID</dt><dd className="font-mono text-[10.5px]">{provider}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Auth type</dt><dd>{isOAuth ? 'OAuth 2.0' : 'API key / manual'}</dd></div>
              </dl>
            </Card>
            <Card className="p-4">
              <h3 className="mb-2 text-[13px] font-semibold">Health</h3>
              <div className="flex items-center gap-2">
                <span className={`size-2 rounded-full ${integration.status === 'connected' ? 'bg-good' : integration.status === 'error' ? 'bg-danger' : 'bg-faint'}`} />
                <span className="text-[12px]">
                  {integration.status === 'connected'
                    ? integration.mode === 'sandbox' ? 'Sandbox adapter' : 'Healthy'
                    : integration.status === 'error' ? 'Error' : 'Not connected'}
                </span>
              </div>
            </Card>
          </div>
        </div>
        </div>
      </div>
    </SettingsShell>
  )
}

/* ------------------------------------------------------------------- audit */
export function AuditLogPage() {
  const { meta } = useApp()
  const { data, loading, error, reload } = useFetch<{ data: Row[] }>('/api/audit')
  const [q, setQ] = useState('')
  const [entityFilter, setEntityFilter] = useState('all')

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') reload()
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [reload])

  if (!meta?.permissions.canReadAudit) {
    return (
      <div className="p-5">
        <PageHeader title="Audit log" subtitle="Append-only record of privileged actions" />
        <Card className="mt-4 p-6 text-center">
          <ShieldCheck size={22} className="mx-auto text-faint" />
          <h2 className="mt-2 text-[14px] font-semibold">Your role cannot read the audit log</h2>
          <p className="mt-1 text-[12.5px] text-muted">Ask an owner, administrator or manager for access. The check is enforced on the server, not just hidden here.</p>
        </Card>
      </div>
    )
  }

  const allRows = data?.data ?? []
  const rows = allRows.filter((row) => {
    const matchesSearch = q ? `${row.action} ${row.entity_type} ${row.actor ?? ''}`.toLowerCase().includes(q.toLowerCase()) : true
    const matchesEntity = entityFilter === 'all' || row.entity_type === entityFilter
    return matchesSearch && matchesEntity
  })
  const entityTypes = Array.from(new Set(allRows.map((row) => String(row.entity_type ?? 'system')).filter(Boolean))).sort()

  return (
    <SettingsShell>
      <div className="flex h-full min-h-0 flex-col">
        <PageHeader title="Audit log" subtitle={`${rows.length} entries · immutable, tenant-scoped`}>
          <Button size="sm" onClick={reload}>
            <RefreshCw size={13} /> Refresh
          </Button>
          <input className="gx-input w-56" placeholder="Filter actions…" value={q} onChange={(event) => setQ(event.target.value)} />
          <select className="gx-select w-auto" value={entityFilter} onChange={(event) => setEntityFilter(event.target.value)}>
            <option value="all">All entities</option>
            {entityTypes.map((entity) => <option key={entity} value={entity}>{titleCase(entity)}</option>)}
          </select>
        </PageHeader>
        <div className="grid grid-cols-2 gap-3 border-b border-line bg-surface p-4 lg:grid-cols-4">
          {[
            ['Total events', allRows.length, 'default'],
            ['Create actions', allRows.filter((row) => String(row.action).includes('created') || String(row.action).includes('create')).length, 'good'],
            ['Update actions', allRows.filter((row) => String(row.action).includes('updated') || String(row.action).includes('changed')).length, 'info'],
            ['Unique actors', new Set(allRows.map((row) => String(row.actor ?? 'system'))).size, 'accent'],
          ].map(([label, value, tone]) => (
            <Card key={String(label)} className="p-3.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</div>
              <div className={`mt-1 text-[18px] font-bold ${tone === 'good' ? 'text-good' : tone === 'accent' ? 'text-accent' : tone === 'info' ? 'text-info' : 'text-ink'} tabular-nums`}>{value}</div>
            </Card>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-auto gx-scroll">
          {loading ? <TableSkeleton /> : error ? <ErrorState message={error.message} onRetry={reload} /> : (
            <table className="gx-table">
              <thead><tr><th>When</th><th>Action</th><th>Entity</th><th>Actor</th><th>Before</th><th>After</th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap text-[11.5px] text-muted">{formatDateTime(row.created_at)}</td>
                    <td><Badge tone="info">{row.action}</Badge></td>
                    <td className="text-[11.5px]">{row.entity_type}</td>
                    <td className="text-[11.5px]">{row.actor ?? 'system'}</td>
                    <td className="max-w-[220px] truncate font-mono text-[10.5px] text-muted">{row.before_json ?? '—'}</td>
                    <td className="max-w-[260px] truncate font-mono text-[10.5px] text-muted">{row.after_json ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </SettingsShell>
  )
}

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5">
      <span className="min-w-0 flex-1 truncate font-mono text-[11px]">{value}</span>
      <button
        className="text-muted hover:text-accent"
        onClick={async () => {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        }}
        aria-label={label}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
      </button>
    </div>
  )
}

export function SettingsHint({ children }: { children: React.ReactNode }) {
  return <p className={cx('text-[11px] text-muted')}>{children}</p>
}

/* ---------------------------------------------------------------- Settings Shell */
export function SettingsShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-full min-h-0 overflow-y-auto gx-scroll bg-canvas">
      {children}
    </div>
  )
}


function MiniAppPreview({ preset, isSelected }: { preset: (typeof THEME_PRESETS)[number]; isSelected: boolean }) {
  const isDark = preset.darkDefault
  const bgCanvas = preset.bgCanvas
  const bgSurface = preset.bgSurface
  const bgSidebar = preset.bgSidebar
  const accent = preset.accentColor

  return (
    <div
      className="relative w-full h-28 rounded-lg overflow-hidden border border-black/10 dark:border-white/10 flex shadow-inner transition-all select-none"
      style={{ backgroundColor: bgCanvas }}
    >
      {/* Mini Sidebar */}
      <div
        className="w-12 h-full flex flex-col justify-between p-1.5 shrink-0 border-r border-black/5 dark:border-white/5"
        style={{ backgroundColor: bgSidebar }}
      >
        <div className="space-y-1.5">
          {/* Logo Dot */}
          <div className="size-2 rounded-full" style={{ backgroundColor: accent }} />
          {/* Nav Items */}
          <div className="w-6 h-1 rounded-xs" style={{ backgroundColor: accent, opacity: 0.9 }} />
          <div className="w-4 h-1 rounded-xs bg-white/20" />
          <div className="w-5 h-1 rounded-xs bg-white/20" />
          <div className="w-4 h-1 rounded-xs bg-white/20" />
        </div>
        {/* User Avatar dot */}
        <div className="size-2 rounded-full bg-white/30" />
      </div>

      {/* Mini Workspace Content */}
      <div className="flex-1 flex flex-col p-2 space-y-1.5 min-w-0">
        {/* Topbar */}
        <div
          className="h-3 w-full rounded flex items-center justify-between px-1.5 border border-black/5 dark:border-white/5"
          style={{ backgroundColor: bgSurface }}
        >
          <div className="w-8 h-1 rounded-xs bg-black/10 dark:bg-white/20" />
          <div className="flex items-center gap-1">
            <div className="size-1.5 rounded-full bg-black/15 dark:bg-white/20" />
            <div className="w-3 h-1 rounded-xs" style={{ backgroundColor: accent }} />
          </div>
        </div>

        {/* 2 Mini KPI cards */}
        <div className="grid grid-cols-2 gap-1.5">
          <div
            className="p-1 rounded border border-black/5 dark:border-white/5 flex flex-col justify-between"
            style={{ backgroundColor: bgSurface }}
          >
            <div className="flex items-center justify-between">
              <div className="w-4 h-0.5 rounded-xs bg-black/20 dark:bg-white/30" />
              <div className="size-1 rounded-full" style={{ backgroundColor: accent }} />
            </div>
            <div className="w-7 h-1.5 rounded-xs mt-1" style={{ backgroundColor: isDark ? '#ffffff' : preset.navyColor }} />
            <div className="w-full h-1 mt-1 rounded-xs" style={{ backgroundColor: `${accent}25` }}>
              <div className="w-2/3 h-full rounded-xs" style={{ backgroundColor: accent }} />
            </div>
          </div>

          <div
            className="p-1 rounded border border-black/5 dark:border-white/5 flex flex-col justify-between"
            style={{ backgroundColor: bgSurface }}
          >
            <div className="flex items-center justify-between">
              <div className="w-4 h-0.5 rounded-xs bg-black/20 dark:bg-white/30" />
              <div className="size-1 rounded-full bg-emerald-500" />
            </div>
            <div className="w-6 h-1.5 rounded-xs mt-1" style={{ backgroundColor: isDark ? '#ffffff' : preset.navyColor }} />
            <div className="w-full h-1 mt-1 rounded-xs bg-emerald-500/20">
              <div className="w-4/5 h-full rounded-xs bg-emerald-500" />
            </div>
          </div>
        </div>

        {/* Mini Table Rows */}
        <div
          className="flex-1 rounded border border-black/5 dark:border-white/5 p-1 flex flex-col justify-between"
          style={{ backgroundColor: bgSurface }}
        >
          <div className="flex items-center justify-between pb-0.5 border-b border-black/5 dark:border-white/5">
            <div className="w-8 h-1 rounded-xs bg-black/15 dark:bg-white/20" />
            <div className="w-3 h-1 rounded-xs" style={{ backgroundColor: accent }} />
          </div>
          <div className="flex items-center justify-between">
            <div className="w-6 h-1 rounded-xs bg-black/10 dark:bg-white/15" />
            <div className="w-4 h-1 rounded-xs bg-emerald-500/40" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function ThemeGalleryPage() {
  const { me, themeConfig, updateThemeConfig, displayScale, setDisplayScale, resetZoom, toast } = useApp()
  const [customAccent, setCustomAccent] = useState(themeConfig.customAccent || '')

  const currentTheme = THEME_PRESETS.find((p) => p.id === themeConfig.themeId) ?? THEME_PRESETS[0]

  const applyThemePreset = async (themeId: ThemeId) => {
    const preset = THEME_PRESETS.find((p) => p.id === themeId) ?? THEME_PRESETS[0]
    const nextMode: ColorMode = preset.isDark ? 'black' : 'light'
    updateThemeConfig({ themeId: preset.id, mode: nextMode, customAccent: undefined })
    setCustomAccent('')
    if (me) {
      await patch('/api/auth/profile', { theme: preset.isDark ? 'dark' : 'light' }).catch(() => undefined)
    }
    toast(`Applied "${preset.name}" globally.`, 'good')
  }

  const applyAllChanges = async () => {
    updateThemeConfig({ ...themeConfig, customAccent: customAccent || undefined })
    if (me) {
      const preset = THEME_PRESETS.find((p) => p.id === themeConfig.themeId) ?? THEME_PRESETS[0]
      await patch('/api/auth/profile', { theme: preset.isDark ? 'dark' : 'light' }).catch(() => undefined)
    }
    toast('Theme and typography preferences saved.', 'good')
  }

  const fontFamilies: [FontFamily, string][] = [
    ['inter', 'Inter'],
    ['roboto', 'Roboto'],
    ['manrope', 'Manrope'],
    ['jakarta', 'Plus Jakarta Sans'],
    ['dmsans', 'DM Sans'],
    ['opensans', 'Open Sans'],
    ['system', 'System Default'],
  ]

  const fontSizes: [FontSizeScale, string][] = [
    ['compact', 'Compact'],
    ['small', 'Small'],
    ['default', 'Default'],
    ['comfortable', 'Comfortable'],
    ['large', 'Large'],
  ]

  const fontWeights: [FontWeightScale, string][] = [
    ['regular', 'Regular'],
    ['medium', 'Medium'],
    ['semibold', 'Semibold'],
    ['bold', 'Bold'],
  ]

  const lineHeights: [LineHeightScale, string][] = [
    ['compact', 'Compact'],
    ['normal', 'Normal'],
    ['relaxed', 'Relaxed'],
  ]

  const letterSpacings: [LetterSpacingScale, string][] = [
    ['tight', 'Tight'],
    ['normal', 'Normal'],
    ['wide', 'Wide'],
  ]

  const accentSwatches = ['#FF5A1F', '#2563EB', '#5E6AD2', '#059669', '#0284C7', '#E11D48', '#D97706']

  return (
    <SettingsShell>
      <div className="p-5 sm:p-7 space-y-7 max-w-6xl">
        <PageHeader
          title="Themes & Appearance Studio"
          subtitle="Centralized enterprise themes, typography engine, and workspace customization applied in real time."
        >
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                updateThemeConfig(DEFAULT_THEME_CONFIG)
                setCustomAccent('')
                toast('Reset to Black Signature defaults.', 'info')
              }}
            >
              Reset to Default
            </Button>
            <Button size="sm" variant="primary" onClick={() => void applyAllChanges()}>
              Apply Changes
            </Button>
          </div>
        </PageHeader>

        {/* 1. 8 Selectable Enterprise Themes */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-ink">Enterprise Themes (8)</h3>
              <p className="text-[12px] text-muted">Click any theme to apply across sidebar, topbar, cards, forms, tables, modals, and charts.</p>
            </div>
            <Badge tone="accent">Active: {currentTheme.name}</Badge>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {THEME_PRESETS.map((preset) => {
              const isSelected = themeConfig.themeId === preset.id && themeConfig.mode !== 'system'
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => void applyThemePreset(preset.id)}
                  className={cx(
                    'text-left rounded-xl border p-3.5 transition-all bg-surface cursor-pointer flex flex-col justify-between',
                    isSelected ? 'border-accent ring-1 ring-accent' : 'border-line hover:border-line-strong',
                  )}
                >
                  <div>
                    <div
                      className="mb-3 h-20 rounded-lg border overflow-hidden flex"
                      style={{ backgroundColor: preset.bgCanvas, borderColor: preset.borderColor }}
                    >
                      <div
                        className="w-12 h-full border-r p-1.5 space-y-1"
                        style={{ backgroundColor: preset.bgSidebar, borderColor: preset.borderColor }}
                      >
                        <div className="h-1.5 w-6 rounded" style={{ backgroundColor: preset.textPrimary, opacity: 0.85 }} />
                        <div className="h-2 w-full rounded" style={{ backgroundColor: preset.bgActive }} />
                        <div className="h-1.5 w-7 rounded" style={{ backgroundColor: preset.textSecondary, opacity: 0.5 }} />
                      </div>
                      <div className="flex-1 p-1.5 space-y-1.5">
                        <div className="flex gap-1">
                          <div className="h-5 flex-1 rounded border" style={{ backgroundColor: preset.bgSurface, borderColor: preset.borderColor }} />
                          <div className="h-5 flex-1 rounded border" style={{ backgroundColor: preset.bgSurface, borderColor: preset.borderColor }} />
                        </div>
                        <div className="h-8 w-full rounded border p-1 flex items-end gap-1" style={{ backgroundColor: preset.bgSurface, borderColor: preset.borderColor }}>
                          <div className="h-3 w-1.5 rounded-t" style={{ backgroundColor: preset.accentColor }} />
                          <div className="h-5 w-1.5 rounded-t" style={{ backgroundColor: preset.accentColor }} />
                          <div className="h-4 w-1.5 rounded-t" style={{ backgroundColor: preset.accentColor, opacity: 0.7 }} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-ink">{preset.name}</div>
                        <div className="truncate text-[11px] text-muted">{preset.subtitle}</div>
                      </div>
                      {isSelected ? (
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-1 pt-2 border-t border-line">
                    {preset.palette.map((c) => (
                      <span key={c} className="size-3 rounded border border-line" style={{ backgroundColor: c }} title={c} />
                    ))}
                    <span className="ml-auto text-[11px] font-medium text-accent">
                      {isSelected ? 'Applied' : 'Apply'}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 2. Mandatory Typography Customizer */}
        <Card className="p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div>
              <h3 className="text-[14px] font-semibold text-ink">Typography Engine</h3>
              <p className="text-[12px] text-muted">Customize font family, size, weight, line height, and letter spacing globally.</p>
            </div>
            <Badge tone="default">{fontFamilies.find(([id]) => id === themeConfig.font)?.[1] ?? 'Inter'}</Badge>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
            <div className="space-y-4">
              {/* Font Family */}
              <div>
                <label className="block text-[12px] font-medium text-muted mb-1.5">Font Family</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {fontFamilies.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateThemeConfig({ font: id })}
                      style={{ fontFamily: FONT_FAMILY_MAP[id] }}
                      className={cx(
                        'rounded-lg border px-2.5 py-2 text-[12px] font-medium text-left transition cursor-pointer truncate',
                        themeConfig.font === id
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line bg-surface-2 text-ink hover:border-line-strong',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size & Font Weight */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-muted mb-1.5">Font Size</label>
                  <div className="grid grid-cols-5 gap-1 rounded-lg border border-line bg-surface-2 p-1">
                    {fontSizes.map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateThemeConfig({ fontSize: id })}
                        className={cx(
                          'rounded-md py-1.5 text-[11px] font-medium transition cursor-pointer truncate px-1',
                          themeConfig.fontSize === id ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-muted mb-1.5">Font Weight</label>
                  <div className="grid grid-cols-4 gap-1 rounded-lg border border-line bg-surface-2 p-1">
                    {fontWeights.map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateThemeConfig({ fontWeight: id })}
                        className={cx(
                          'rounded-md py-1.5 text-[11px] font-medium transition cursor-pointer truncate px-1',
                          themeConfig.fontWeight === id ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Line Height & Letter Spacing */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-muted mb-1.5">Line Height</label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-2 p-1">
                    {lineHeights.map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateThemeConfig({ lineHeight: id })}
                        className={cx(
                          'rounded-md py-1.5 text-[11.5px] font-medium transition cursor-pointer',
                          themeConfig.lineHeight === id ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-muted mb-1.5">Letter Spacing</label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-2 p-1">
                    {letterSpacings.map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateThemeConfig({ letterSpacing: id })}
                        className={cx(
                          'rounded-md py-1.5 text-[11.5px] font-medium transition cursor-pointer',
                          themeConfig.letterSpacing === id ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Typography Preview */}
            <div
              className="rounded-xl border border-line bg-surface-2 p-4 flex flex-col justify-between"
              style={{
                fontFamily: FONT_FAMILY_MAP[themeConfig.font],
                fontSize: FONT_SIZE_MAP[themeConfig.fontSize],
                fontWeight: FONT_WEIGHT_MAP[themeConfig.fontWeight],
                lineHeight: LINE_HEIGHT_MAP[themeConfig.lineHeight],
                letterSpacing: LETTER_SPACING_MAP[themeConfig.letterSpacing],
              }}
            >
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-accent mb-2">
                  Live Typography Preview
                </div>
                <div className="text-lg font-semibold text-ink">Revenue Performance</div>
                <p className="mt-1.5 text-muted">
                  Track your customer engagement and sales performance.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-line text-[11.5px] text-faint">
                Updated just now.
              </div>
            </div>
          </div>
        </Card>

        {/* 3. Workspace Appearance & Accent Controls */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2.5 font-semibold text-[13px] text-ink">
              <Palette size={15} className="text-accent" />
              <span>Sidebar Appearance</span>
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-2 p-1">
              {(
                [
                  ['match_theme', 'Theme'],
                  ['dark', 'Dark'],
                  ['light', 'Light'],
                ] as [SidebarStyle, string][]
              ).map(([s, label]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateThemeConfig({ sidebar: s })}
                  className={cx(
                    'rounded-md py-1.5 text-[11.5px] font-medium transition cursor-pointer',
                    themeConfig.sidebar === s ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2.5 font-semibold text-[13px] text-ink">
              <Sliders size={15} className="text-accent" />
              <span>Density</span>
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-2 p-1">
              {(['compact', 'comfortable', 'spacious'] as Density[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateThemeConfig({ density: d })}
                  className={cx(
                    'rounded-md py-1.5 text-[11.5px] font-medium capitalize transition cursor-pointer',
                    themeConfig.density === d ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2.5 font-semibold text-[13px] text-ink">
              <LayoutGrid size={15} className="text-accent" />
              <span>Border Radius</span>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-lg border border-line bg-surface-2 p-1">
              {(
                [
                  ['sm', '6px'],
                  ['md', '10px'],
                  ['lg', '14px'],
                  ['xl', '20px'],
                ] as [Radius, string][]
              ).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => updateThemeConfig({ radius: r })}
                  className={cx(
                    'rounded-md py-1.5 text-[11.5px] font-medium transition cursor-pointer',
                    themeConfig.radius === r ? 'bg-[var(--color-nav-active)] text-ink' : 'text-muted hover:text-ink',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-semibold text-[13px] text-ink">Accent Colour</span>
              <span className="text-[11px] font-mono text-faint">{customAccent || currentTheme.accentColor}</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {accentSwatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setCustomAccent(hex)
                    updateThemeConfig({ customAccent: hex })
                  }}
                  className={cx(
                    'size-6 rounded-full border transition cursor-pointer',
                    (customAccent || currentTheme.accentColor).toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-offset-1 ring-ink border-transparent'
                      : 'border-line',
                  )}
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </Card>
        </div>

        {/* Display Scale */}
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <div className="font-semibold text-[13px] text-ink">Display Scale ({displayScale || 100}%)</div>
              <div className="text-[11.5px] text-muted">Adjust global interface zoom across dashboards and workspaces.</div>
            </div>
            <Button size="sm" variant="ghost" onClick={resetZoom}>
              Reset 100%
            </Button>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
            {[80, 85, 90, 95, 100, 105, 110].map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setDisplayScale(sc)}
                className={cx(
                  'rounded-lg border py-1.5 text-[12px] font-medium transition cursor-pointer',
                  displayScale === sc
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-surface-2 text-muted hover:text-ink',
                )}
              >
                {sc}%
              </button>
            ))}
          </div>
        </Card>
      </div>
    </SettingsShell>
  )
}

/* ---------------------------------------------------------------- Language Settings Page */
export function LanguageSettingsPage() {
  const { locale, updateLocale, toast, meta } = useApp()

  const setLang = (code: LocaleCode, name: string) => {
    updateLocale(code)
    toast(`Language changed to ${name}. Application text updated.`, 'good')
  }

  const activeLang = LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0]
  const localeTag: Record<LocaleCode, string> = {
    en: 'en-US',
    hi: 'hi-IN',
    te: 'te-IN',
    ta: 'ta-IN',
    kn: 'kn-IN',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    ar: 'ar-SA',
    pt: 'pt-BR',
  }
  const previewLocale = localeTag[activeLang.code]
  const previewDate = new Intl.DateTimeFormat(previewLocale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date())
  const previewCurrency = new Intl.NumberFormat(previewLocale, { style: 'currency', currency: meta?.currentUser.currency ?? 'USD' }).format(125000)

  return (
    <SettingsShell>
      <div className="p-5 sm:p-7 space-y-6">
        <PageHeader
          title="Language & Regional Localization"
          subtitle="Choose your workspace language, text direction, and regional number formatting"
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LANGUAGES.map((lang) => {
            const isSelected = locale === lang.code
            return (
              <div
                key={lang.code}
                onClick={() => setLang(lang.code, lang.name)}
                className={cx(
                  'cursor-pointer rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm bg-surface',
                  isSelected
                    ? 'border-accent ring-2 ring-accent/20'
                    : 'border-line hover:border-accent/40',
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[24px]">{lang.flag}</span>
                    <div>
                      <div className="text-[13.5px] font-bold text-ink">{lang.name}</div>
                      <div className="text-[12px] text-muted font-medium">{lang.nativeName}</div>
                    </div>
                  </div>
                  {isSelected ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-accent text-white">
                      <Check size={12} />
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex items-center justify-between pt-2 border-t border-line text-[11px] text-muted">
                  <span>Direction: {lang.dir.toUpperCase()}</span>
                  <span className="font-semibold text-accent">{isSelected ? 'Active' : 'Select'}</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Locale preview strip */}
        <Card className="p-4">
          <CardHeader
            title={`Regional Format Preview (${activeLang.name})`}
            subtitle="How numbers, currencies, dates, and text direction format for this locale"
          />
          <div className="grid gap-3 sm:grid-cols-3 mt-3">
            <div className="rounded-lg border border-line bg-surface-2 p-3">
              <div className="text-[11px] font-bold uppercase text-muted">Date Formatting</div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">{previewDate}</div>
            </div>
            <div className="rounded-lg border border-line bg-surface-2 p-3">
              <div className="text-[11px] font-bold uppercase text-muted">Currency Example</div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">{previewCurrency}</div>
            </div>
            <div className="rounded-lg border border-line bg-surface-2 p-3">
              <div className="text-[11px] font-bold uppercase text-muted">Text Direction</div>
              <div className="text-[14px] font-semibold text-ink mt-0.5">
                {activeLang.dir === 'rtl' ? 'Right-to-Left (RTL)' : 'Left-to-Right (LTR)'}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </SettingsShell>
  )
}

/* ---------------------------------------------------------------- Roles & Permissions Page */
const DEFAULT_ROLES = [
  { id: 'owner', name: 'Owner', description: 'Full access to all workspace capabilities.', permissions: ['*'] },
  { id: 'admin', name: 'Administrator', description: 'Manage CRM, sales, marketing, finance, settings, and users.', permissions: ['crm.write', 'marketing.write', 'sales.write', 'support.write', 'finance.write', 'settings.write', 'users.write', 'data.delete', 'data.export', 'audit.read', 'workflows.write', 'ai.use'] },
  { id: 'manager', name: 'Manager', description: 'Manage CRM, sales, marketing, support, and workflows.', permissions: ['crm.write', 'marketing.write', 'sales.write', 'support.write', 'workflows.write', 'data.delete', 'data.export', 'audit.read', 'ai.use'] },
  { id: 'sales', name: 'Sales user', description: 'Work with CRM records, deals, and sales workflows.', permissions: ['crm.write', 'sales.write', 'workflows.write', 'data.delete', 'ai.use'] },
  { id: 'marketer', name: 'Marketer', description: 'Manage CRM records, campaigns, and marketing workflows.', permissions: ['crm.write', 'marketing.write', 'workflows.write', 'data.delete', 'ai.use'] },
  { id: 'support', name: 'Support agent', description: 'Manage CRM records and support tickets.', permissions: ['crm.write', 'support.write', 'data.delete', 'ai.use'] },
]

const PERMISSION_MODULES = [
  { name: 'CRM records', permission: 'crm.write' },
  { name: 'Sales', permission: 'sales.write' },
  { name: 'Marketing', permission: 'marketing.write' },
  { name: 'Workflows & automations', permission: 'workflows.write' },
  { name: 'Finance', permission: 'finance.write' },
  { name: 'Support', permission: 'support.write' },
  { name: 'Workspace settings', permission: 'settings.write' },
  { name: 'User management', permission: 'users.write' },
  { name: 'Reports & exports', permission: 'data.export' },
  { name: 'Audit log', permission: 'audit.read' },
]

const PERMISSION_ACTIONS = ['View', 'Create', 'Edit', 'Delete', 'Import', 'Export', 'Manage']

export function RolesPermissionsPage() {
  const [selectedRoleId, setSelectedRoleId] = useState('sales')

  const activeRole = DEFAULT_ROLES.find((r) => r.id === selectedRoleId) ?? DEFAULT_ROLES[0]
  const allows = (modulePermission: string, action: string) => {
    const permissions = new Set(activeRole.permissions)
    const dataModule = !['settings.write', 'users.write', 'data.export', 'audit.read'].includes(modulePermission)
    if (permissions.has('*')) return true
    if (action === 'View') return modulePermission !== 'audit.read' || permissions.has('audit.read')
    if (action === 'Delete') return dataModule && permissions.has('data.delete')
    if (action === 'Export') return modulePermission === 'data.export' && permissions.has('data.export')
    if (action === 'Manage' && !['settings.write', 'users.write'].includes(modulePermission)) return false
    if (['Create', 'Edit', 'Import'].includes(action) && !dataModule) return false
    return permissions.has(modulePermission)
  }

  return (
    <SettingsShell>
      <div className="p-5 sm:p-7 space-y-6">
        <PageHeader
          title="Roles & Permissions"
          subtitle="Review the effective role permissions currently enforced by the workspace API."
        />

        {/* Roles Selector Strip */}
        <div className="overflow-x-auto gx-scroll pb-1">
          <div className="flex gap-2 min-w-max">
            {DEFAULT_ROLES.map((role) => {
              const isSelected = selectedRoleId === role.id
              return (
                <button
                  key={role.id}
                  onClick={() => setSelectedRoleId(role.id)}
                  className={cx(
                    'rounded-xl border px-3.5 py-2 text-left transition',
                    isSelected
                      ? 'border-accent bg-accent-soft text-accent shadow-xs'
                      : 'border-line bg-surface text-ink hover:border-line-strong',
                  )}
                >
                  <div className="text-[12.5px] font-bold">{role.name}</div>
                  <div className="text-[10.5px] text-muted line-clamp-1 max-w-[140px]">{role.description}</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Selected Role Header Card */}
        <Card className="p-4 bg-surface-2 border-line">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-bold text-ink">{activeRole.name}</span>
                <Badge tone="info">Server-enforced</Badge>
              </div>
              <p className="mt-1 text-[12.5px] text-muted">{activeRole.description}</p>
            </div>
          </div>
        </Card>

        {/* Permission Matrix Table */}
        <div className="rounded-xl border border-line bg-surface overflow-hidden shadow-sm">
          <div className="border-b border-line px-4 py-3 bg-surface-2 flex items-center justify-between">
            <span className="text-[13px] font-bold text-ink">Module Authorization Matrix</span>
            <span className="text-[11px] text-muted">Read-only policy view · changes are controlled by the server policy</span>
          </div>

          <div className="overflow-x-auto gx-scroll">
            <table className="gx-table">
              <thead>
                <tr>
                  <th className="min-w-[180px]">Module / Entity</th>
                  {PERMISSION_ACTIONS.map((action) => (
                    <th key={action} className="text-center min-w-[70px]">{action}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_MODULES.map((module) => {
                  return (
                    <tr key={module.name}>
                      <td className="font-semibold text-ink text-[12.5px]">{module.name}</td>
                      {PERMISSION_ACTIONS.map((action) => {
                        const checked = allows(module.permission, action)
                        return (
                          <td key={action} className="text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled
                              aria-label={`${module.name}: ${action} ${checked ? 'allowed' : 'not allowed'}`}
                              className="size-4 rounded border-line text-accent"
                            />
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <Card className="p-4">
          <CardHeader
            title="Permission scope"
            subtitle="Access is currently enforced at the module/action level, not per individual field."
          />
          <p className="mt-3 text-[12px] text-muted">Custom roles and field-level rules are not supported by the current authorization model. The controls above intentionally reflect the real policy rather than suggesting unsaved changes.</p>
        </Card>
      </div>
    </SettingsShell>
  )
}

