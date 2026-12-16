import { useEffect, useState, type FormEvent } from 'react'
import { get, post } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { cx } from '../components/ui'

function HelpBox({ title, body, linkLabel, linkTo }: { title: string; body: string; linkLabel?: string; linkTo?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-[12px]">
      <div className="font-semibold text-slate-900">{title}</div>
      <p className="text-slate-600 leading-relaxed">{body}</p>
      {linkLabel && linkTo && (
        <Link to={linkTo} className="inline-block text-sky-600 font-medium hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 1A & 14A — Meeting Settings                                           */
/* -------------------------------------------------------------------------- */
export function MeetingSettingsPage() {
  const navigate = useNavigate()
  const appsRes = useFetch<{ items?: any[]; integrations?: any[] }>('/api/integrations')
  const items = appsRes.data?.items ?? appsRes.data?.integrations ?? []

  const providers = [
    {
      key: 'zoom',
      name: 'Zoom',
      desc: 'Log Zoom meetings with transcripts and AI summaries in GoFox.',
      badge: 'ZM',
      bg: 'bg-sky-50 text-sky-600',
    },
    {
      key: 'google_meet',
      name: 'Google Meet',
      desc: 'Log Google Meet calls with transcripts and AI summaries in GoFox.',
      badge: 'GM',
      bg: 'bg-emerald-50 text-emerald-600',
    },
    {
      key: 'microsoft_teams',
      name: 'Microsoft Teams',
      desc: 'Log Microsoft Teams meetings with transcripts and AI summaries in GoFox.',
      badge: 'MT',
      bg: 'bg-indigo-50 text-indigo-600',
    },
  ]

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <div>
        <h1 className="text-[20px] font-semibold text-slate-900">Meeting settings</h1>
        <p className="text-[12.5px] text-slate-500">Connect your meeting tools to GoFox</p>
      </div>
      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div className="text-[13px] font-semibold text-slate-800">
          Connect a meeting provider to start logging, transcribing, and summarizing
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => {
            const conn = items.find((i: any) => String(i.provider ?? i.key ?? '').toLowerCase().includes(p.key.split('_')[0]))
            const connected = conn?.status === 'connected'
            return (
              <div key={p.key} className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={cx('flex size-9 shrink-0 items-center justify-center rounded-md text-[12px] font-bold', p.bg)}>
                    {p.badge}
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-slate-900">{p.name}</div>
                    <p className="text-[12px] text-slate-500 mt-0.5 leading-relaxed">{p.desc}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => navigate(`/settings/apps/${p.key}`)}
                    className={cx(
                      'rounded-md px-3.5 py-1.5 text-[12px] font-medium cursor-pointer',
                      connected
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-sky-600 text-white hover:bg-sky-700'
                    )}
                  >
                    {connected ? 'Connected' : 'Get started'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 10B — Phone Settings                                                  */
/* -------------------------------------------------------------------------- */
export function PhoneSettingsPage() {
  const navigate = useNavigate()
  const appsRes = useFetch<{ items?: any[] }>('/api/integrations')
  const items = appsRes.data?.items ?? []

  const providers = [
    { key: 'twilio', name: 'GoFox click-to-call', desc: 'Make and log unlimited calls from your browser with AI-powered summaries.' },
    { key: 'aircall', name: 'Aircall', desc: "Call and send SMS messages from GoFox using Aircall's desktop app." },
    { key: 'callrail', name: 'CallRail', desc: 'Use the CallRail desktop app to make calls and sync conversations.' },
    { key: 'dialpad', name: 'Dialpad', desc: 'Call and send SMS messages to contacts using Dialpad.' },
    { key: 'ringcentral', name: 'RingCentral', desc: 'Use RingCentral to make and log calls directly from GoFox.' },
    { key: 'kixie', name: 'Kixie', desc: 'Send SMS messages and make calls with Kixie, logged directly in GoFox.' },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <div className="lg:col-span-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[20px] font-semibold text-slate-900">Phone settings</h1>
            <p className="text-[12.5px] text-slate-500">Connect your phone system to GoFox</p>
          </div>
          <Link to="/sales/calls" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50">
            Open Calls
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {providers.map((p) => {
            const conn = items.find((i: any) => String(i.provider ?? '').toLowerCase() === p.key)
            const connected = conn?.status === 'connected'
            return (
              <div key={p.key} className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[13.5px] font-semibold text-slate-900">{p.name}</div>
                  <p className="text-[12px] text-slate-500 mt-1 leading-relaxed">{p.desc}</p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(`/settings/apps/${p.key}`)}
                    className={cx(
                      'rounded-md px-3 py-1.5 text-[12px] font-medium cursor-pointer',
                      connected ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-sky-600 text-white hover:bg-sky-700'
                    )}
                  >
                    {connected ? 'Connected' : 'Get started'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <HelpBox
          title="GoFox Click-to-Call"
          body="Make and log unlimited calls from your browser with AI-powered summaries and transcriptions once a telephony provider is connected."
          linkLabel="Open Integrations"
          linkTo="/settings/apps"
        />
        <HelpBox
          title="Native call syncing integrations"
          body="Connect your phone system to GoFox to sync and summarize calls automatically."
          linkLabel="View Calls"
          linkTo="/sales/calls"
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 11 & 12 — Calendar Settings (Sync / Scheduler / Tasks)                */
/* -------------------------------------------------------------------------- */
export function CalendarSettingsPage() {
  const { me, toast } = useApp()
  const [tab, setTab] = useState<'sync' | 'scheduler' | 'tasks'>('sync')
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [calCfg, setCalCfg] = useState({
    addToGoogle: true,
    sendInvites: true,
    createFromGoogle: true,
    createPeopleFromGoogle: true,
    googleTasksEnabled: false,
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    startTime: '09:00',
    endTime: '17:00',
    defaultVideo: 'google_meet',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const saved = settingsRes.data?.settings?.calendar_settings
    if (saved && typeof saved === 'object') setCalCfg((prev) => ({ ...prev, ...saved }))
  }, [settingsRes.data])

  const saveCfg = async (next = calCfg) => {
    setSaving(true)
    try {
      await post('/api/settings', { calendar_settings: next })
      setCalCfg(next)
      toast('Calendar settings saved.', 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save calendar settings.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  const schedulerUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/sales/scheduler`

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">Calendar</h1>
          <p className="text-[12.5px] text-slate-500">Sync your calendar, scheduler meetings, and tasks</p>
        </div>
        <Link to="/sales/scheduler" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50">
          Go to Scheduler
        </Link>
      </div>

      <div className="border-b border-slate-200 flex gap-5 text-[13px]">
        {(['sync', 'scheduler', 'tasks'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cx('pb-2 border-b-2 font-medium capitalize cursor-pointer', tab === t ? 'border-sky-600 text-slate-900' : 'border-transparent text-slate-500')}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'sync' && (
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-5 text-[13px]">
          <div>
            <div className="font-semibold text-slate-900 mb-2">Your synced calendar account</div>
            <div className="flex items-center justify-between rounded-md border border-slate-200 p-3">
              <div>
                <div className="font-medium text-slate-900">{me?.email}</div>
                <div className="text-[11.5px] text-slate-500">Calendar sync preferences</div>
              </div>
              <Link to="/settings/apps/google" className="text-[12px] text-sky-600 font-medium hover:underline">
                Manage connection
              </Link>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="font-semibold text-slate-900">GoFox to Google Calendar</div>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Add my GoFox activities to my Google calendar</span>
              <input
                type="checkbox"
                checked={calCfg.addToGoogle}
                onChange={(e) => void saveCfg({ ...calCfg, addToGoogle: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Send calendar invites by default</span>
              <input
                type="checkbox"
                checked={calCfg.sendInvites}
                onChange={(e) => void saveCfg({ ...calCfg, sendInvites: e.target.checked })}
              />
            </label>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="font-semibold text-slate-900">Google Calendar to GoFox</div>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Create GoFox activities from Google calendar events</span>
              <input
                type="checkbox"
                checked={calCfg.createFromGoogle}
                onChange={(e) => void saveCfg({ ...calCfg, createFromGoogle: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Create people in GoFox from Google calendar events</span>
              <input
                type="checkbox"
                checked={calCfg.createPeopleFromGoogle}
                onChange={(e) => void saveCfg({ ...calCfg, createPeopleFromGoogle: e.target.checked })}
              />
            </label>
          </div>
        </div>
      )}

      {tab === 'scheduler' && (
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-5 text-[13px]">
          <div>
            <div className="font-semibold text-slate-900">Your meeting page</div>
            <div className="flex items-center gap-2 mt-2">
              <input readOnly value={schedulerUrl} className="flex-1 h-9 rounded-md border border-slate-200 bg-slate-50 px-3 text-[12.5px] font-mono" />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(schedulerUrl)
                  toast('Meeting page URL copied.', 'good')
                }}
                className="h-9 rounded-md bg-sky-600 px-3.5 text-[12px] font-medium text-white hover:bg-sky-700 cursor-pointer"
              >
                Copy
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-slate-900">Default availability</div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCfg()}
                className="rounded-md bg-emerald-600 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-emerald-700 cursor-pointer"
              >
                Save changes
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] text-slate-500 mb-1">Start time</label>
                <input
                  type="time"
                  value={calCfg.startTime}
                  onChange={(e) => setCalCfg({ ...calCfg, startTime: e.target.value })}
                  className="w-full h-9 rounded border border-slate-300 px-3"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-slate-500 mb-1">End time</label>
                <input
                  type="time"
                  value={calCfg.endTime}
                  onChange={(e) => setCalCfg({ ...calCfg, endTime: e.target.value })}
                  className="w-full h-9 rounded border border-slate-300 px-3"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-[13px]">
          <h2 className="text-[15px] font-semibold text-slate-900">Powerful task system, all built into GoFox</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600 text-[12.5px]">
            <li>Assign tasks to any user and associate them with a person, company, or lead.</li>
            <li>View and complete tasks across your Sales Dashboard and Calendar.</li>
          </ul>
          <div className="flex items-center justify-between rounded-md border border-slate-200 p-3">
            <div>
              <div className="font-medium text-slate-900">{me?.email}</div>
              <div className="text-[11.5px] text-slate-500">{calCfg.googleTasksEnabled ? 'Google Tasks sync enabled' : 'Disabled'}</div>
            </div>
            <button
              type="button"
              onClick={() => void saveCfg({ ...calCfg, googleTasksEnabled: !calCfg.googleTasksEnabled })}
              className="rounded-md bg-sky-600 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-sky-700 cursor-pointer"
            >
              {calCfg.googleTasksEnabled ? 'Disable' : 'Enable'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 14B — General Setup                                                   */
/* -------------------------------------------------------------------------- */
export function GeneralSetupPage() {
  const { me, toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [form, setForm] = useState({
    companyName: me?.org_name || 'GoFox Workspace',
    slogan: '',
    mailingAddress: '',
    workWeekStart: 'Monday',
    fiscalYearStart: 'January 1',
    businessHours: '8:30 AM - 5:30 PM',
    timezone: me?.org_timezone || 'UTC',
    currency: me?.currency || 'USD',
    defaultPhoneCode: '+1',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const s = settingsRes.data?.settings?.general_setup
    if (s && typeof s === 'object') setForm((prev) => ({ ...prev, ...s }))
  }, [settingsRes.data])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await post('/api/settings', { general_setup: form })
      toast('General workspace settings saved.', 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save general settings.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <form onSubmit={save} className="lg:col-span-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[20px] font-semibold text-slate-900">Setup</h1>
            <p className="text-[12.5px] text-slate-500">Only admins can view and update workspace general settings</p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-8.5 rounded-md bg-emerald-600 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-700 cursor-pointer"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3.5 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Company name</label>
              <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-3" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Company slogan</label>
              <input value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-3" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Mailing address</label>
              <input value={form.mailingAddress} onChange={(e) => setForm({ ...form, mailingAddress: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-3" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Start of work week</label>
              <select value={form.workWeekStart} onChange={(e) => setForm({ ...form, workWeekStart: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-2.5 bg-white">
                <option>Monday</option>
                <option>Sunday</option>
                <option>Saturday</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Start of fiscal year</label>
              <select value={form.fiscalYearStart} onChange={(e) => setForm({ ...form, fiscalYearStart: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-2.5 bg-white">
                <option>January 1</option>
                <option>April 1</option>
                <option>July 1</option>
                <option>October 1</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Business hours</label>
              <input value={form.businessHours} onChange={(e) => setForm({ ...form, businessHours: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-3" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Default currency</label>
              <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-2.5 bg-white">
                {['USD', 'INR', 'EUR', 'GBP', 'AUD', 'CAD'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </form>

      <div className="lg:col-span-4 space-y-4">
        <HelpBox
          title="Fiscal year"
          body="GoFox uses your company's fiscal year to calculate yearly quotas, determine your current quarter, and provide accurate annual reporting time frames."
        />
        <HelpBox
          title="Business hours"
          body="GoFox calculates deadlines and delays based on your business hours so that tasks and automated emails occur during your workday."
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 15 — AI Features Management                                           */
/* -------------------------------------------------------------------------- */
export function AiFeaturesSettingsPage() {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [features, setFeatures] = useState<Record<string, boolean>>({
    lead_researcher: true,
    email_sequence_writer: true,
    timeline_summaries: true,
    meeting_notetaker: true,
    email_reply_starter: true,
    smart_reports: true,
    note_transcriber: true,
    ai_followup_tasks: true,
  })

  useEffect(() => {
    const saved = settingsRes.data?.settings?.ai_features
    if (saved && typeof saved === 'object') setFeatures((prev) => ({ ...prev, ...saved }))
  }, [settingsRes.data])

  const toggleFeature = async (key: string) => {
    const next = { ...features, [key]: !features[key] }
    setFeatures(next)
    try {
      await post('/api/settings', { ai_features: next })
      toast('AI feature permission updated.', 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to update AI feature.', 'bad')
    }
  }

  const outcomes = [
    { key: 'lead_researcher', name: 'Lead researcher', desc: 'Uncover more about your leads and get a briefing.' },
    { key: 'email_sequence_writer', name: 'Email sequence writer & objection coach', desc: 'Optimize your process in GoFox with chat assistants.' },
    { key: 'timeline_summaries', name: 'Timeline summaries', desc: "Get a quick summary from your team's interactions." },
    { key: 'meeting_notetaker', name: 'Video meeting notetaker', desc: 'Automatically log and summarize meetings.' },
  ]
  const assists = [
    { key: 'email_reply_starter', name: 'Email reply starter', desc: 'Get suggestions on quick replies directly from GoFox.' },
    { key: 'smart_reports', name: 'Smart reports', desc: 'Ask plain-English questions in GoFox reporting.' },
    { key: 'note_transcriber', name: 'Note transcriber', desc: 'Turn voice notes into instant transcripts.' },
    { key: 'ai_followup_tasks', name: 'AI follow-up tasks', desc: 'Suggest follow-up tasks from summarized calls and meetings.' },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-6">
        <h1 className="text-[20px] font-semibold text-slate-900">AI features</h1>
        <p className="text-[13px] text-slate-600 mt-1">
          Set permissions and monitor usage of GoFox's AI features for your team.
        </p>
      </div>

      {[
        { title: 'AI outcomes', rows: outcomes },
        { title: 'AI assists', rows: assists },
      ].map((section) => (
        <div key={section.title} className="space-y-2.5">
          <h2 className="text-[15px] font-semibold text-slate-900">{section.title}</h2>
          <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
            {section.rows.map((r) => (
              <div key={r.key} className="flex items-center justify-between px-4 py-3 text-[13px]">
                <div>
                  <div className="font-medium text-slate-900">{r.name}</div>
                  <div className="text-[12px] text-slate-500">{r.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(features[r.key])}
                  onChange={() => void toggleFeature(r.key)}
                  aria-label={`Toggle ${r.name}`}
                  className="size-4 cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 16A — Security, 18A — Email Security, 19 — Exports, 20A — PeopleIQ   */
/* -------------------------------------------------------------------------- */
export function SecurityNutshellPage() {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [sec, setSec] = useState({ emailVisibility: 'attached', sessionTimeout: 'never', twoFactorScope: 'none' })

  useEffect(() => {
    const s = settingsRes.data?.settings?.security_policy
    if (s && typeof s === 'object') setSec((prev) => ({ ...prev, ...s }))
  }, [settingsRes.data])

  const save = async () => {
    try {
      await post('/api/settings', { security_policy: sec })
      toast('Security policy saved.', 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save security policy.', 'bad')
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <div className="lg:col-span-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[20px] font-semibold text-slate-900">Security</h1>
            <p className="text-[12.5px] text-slate-500">Only admins can view and modify security policy</p>
          </div>
          <button type="button" onClick={() => void save()} className="h-8.5 rounded-md bg-emerald-600 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-700 cursor-pointer">
            Save
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-[13px]">
          <div className="font-semibold text-slate-900">Security settings</div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Email visibility for restricted users</label>
            <select value={sec.emailVisibility} onChange={(e) => setSec({ ...sec, emailVisibility: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-2.5 bg-white">
              <option value="attached">Emails attached to anything they can see</option>
              <option value="own">Only emails they sent or received</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Session timeout</label>
            <select value={sec.sessionTimeout} onChange={(e) => setSec({ ...sec, sessionTimeout: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-2.5 bg-white">
              <option value="never">Never</option>
              <option value="8h">8 hours</option>
              <option value="24h">24 hours</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-[13px]">
          <div className="font-semibold text-slate-900">Two-factor authentication</div>
          <select value={sec.twoFactorScope} onChange={(e) => setSec({ ...sec, twoFactorScope: e.target.value })} className="w-full h-9 rounded border border-slate-300 px-2.5 bg-white">
            <option value="none">No one (Users can opt in themselves)</option>
            <option value="all">Require for all users</option>
          </select>
        </div>
      </div>

      <div className="lg:col-span-4">
        <HelpBox
          title="Roles and permissions for different users"
          body="Admin users can grant or restrict access to specific features in GoFox by configuring permissions based on roles."
          linkLabel="Manage roles & permissions"
          linkTo="/settings/roles"
        />
      </div>
    </div>
  )
}

export function EmailSecurityPage() {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [domains, setDomains] = useState<string[]>([])
  const [blocklist, setBlocklist] = useState<string[]>([])
  const [newDomain, setNewDomain] = useState('')
  const [newEmail, setNewEmail] = useState('')

  useEffect(() => {
    const s = settingsRes.data?.settings?.email_security
    if (s) {
      if (Array.isArray(s.domains)) setDomains(s.domains)
      if (Array.isArray(s.blocklist)) setBlocklist(s.blocklist)
    }
  }, [settingsRes.data])

  const save = async (nextDomains: string[], nextBlocklist: string[]) => {
    try {
      await post('/api/settings', { email_security: { domains: nextDomains, blocklist: nextBlocklist } })
      setDomains(nextDomains)
      setBlocklist(nextBlocklist)
      toast('Email security updated.', 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to update email security.', 'bad')
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <div className="lg:col-span-8 space-y-6">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">Email security</h1>
          <p className="text-[12.5px] text-slate-500">Add internal domains and email addresses to keep private correspondence out of CRM sync</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-[13px]">
          <div className="font-semibold text-slate-900">Internal domains ({domains.length})</div>
          <div className="flex gap-2">
            <input
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="internal-company.com"
              className="flex-1 h-8.5 rounded border border-slate-300 px-3"
            />
            <button
              type="button"
              onClick={() => {
                if (!newDomain.trim()) return
                void save([...domains, newDomain.trim()], blocklist)
                setNewDomain('')
              }}
              className="h-8.5 rounded bg-sky-600 px-3 text-[12px] font-medium text-white cursor-pointer"
            >
              Add internal domain
            </button>
          </div>
          {domains.length === 0 ? (
            <p className="text-[12px] text-slate-500 py-3">There are currently no internal domains.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {domains.map((d) => (
                <div key={d} className="flex items-center justify-between py-2">
                  <span className="font-mono text-[12.5px]">{d}</span>
                  <button
                    type="button"
                    onClick={() => void save(domains.filter((x) => x !== d), blocklist)}
                    className="text-rose-600 text-[12px] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-[13px]">
          <div className="font-semibold text-slate-900">Email blocklist ({blocklist.length})</div>
          <div className="flex gap-2">
            <input
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="private@company.com"
              className="flex-1 h-8.5 rounded border border-slate-300 px-3"
            />
            <button
              type="button"
              onClick={() => {
                if (!newEmail.trim()) return
                void save(domains, [...blocklist, newEmail.trim()])
                setNewEmail('')
              }}
              className="h-8.5 rounded bg-sky-600 px-3 text-[12px] font-medium text-white cursor-pointer"
            >
              Add email address
            </button>
          </div>
          {blocklist.length === 0 ? (
            <p className="text-[12px] text-slate-500 py-3">There are currently no globally blocklisted email addresses.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {blocklist.map((em) => (
                <div key={em} className="flex items-center justify-between py-2">
                  <span className="font-mono text-[12.5px]">{em}</span>
                  <button
                    type="button"
                    onClick={() => void save(domains, blocklist.filter((x) => x !== em))}
                    className="text-rose-600 text-[12px] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <HelpBox
          title="Internal domains"
          body="Emails that only include internal domain addresses will never sync into GoFox, preventing internal correspondence from syncing."
        />
        <HelpBox
          title="Global blocklist"
          body="This blocklist applies to all of your users, so every single message from those email addresses stays out of GoFox."
        />
      </div>
    </div>
  )
}

export function ImportDataPage() {
  const navigate = useNavigate()
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <div>
        <h1 className="text-[20px] font-semibold text-slate-900">Import your data</h1>
        <p className="text-[12.5px] text-slate-500">Upload your existing book of business to GoFox</p>
      </div>

      <div className="rounded-lg border border-dashed border-sky-300 bg-sky-50/50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[14px] font-semibold text-slate-900">Upload a CSV or Excel spreadsheet</div>
          <p className="text-[12.5px] text-slate-600">
            Map columns, preview duplicates, and import contacts, companies, leads, or deals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/contacts')}
          className="rounded-md bg-sky-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer shrink-0"
        >
          Open Import Wizard
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
        {[
          { title: 'Google Contacts', desc: 'Connect Google Workspace to sync contacts.', to: '/settings/apps/google' },
          { title: 'Office 365', desc: 'Import contacts from Microsoft 365.', to: '/settings/apps/outlook' },
          { title: 'Products & Prices', desc: 'Manage your product catalog.', to: '/sales/products' },
          { title: 'Unsubscribe List', desc: 'Manage marketing suppressions.', to: '/lists' },
        ].map((card) => (
          <Link key={card.title} to={card.to} className="rounded-lg border border-slate-200 bg-white p-4 hover:border-sky-300 transition space-y-1">
            <div className="font-semibold text-slate-900">{card.title}</div>
            <p className="text-[12px] text-slate-500">{card.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

export function ExportsNutshellPage({ scheduled = false }: { scheduled?: boolean }) {
  const { toast } = useApp()
  const [exporting, setExporting] = useState(false)
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [schedules, setSchedules] = useState<any[]>([])
  const [newEntity, setNewEntity] = useState('contacts')
  const [newFreq, setNewFreq] = useState('weekly')

  useEffect(() => {
    const s = settingsRes.data?.settings?.scheduled_exports
    if (Array.isArray(s)) setSchedules(s)
  }, [settingsRes.data])

  const triggerExport = async (entity: string) => {
    setExporting(true)
    try {
      const res = await get<{ data?: any[] }>(`/api/resources/${entity}?limit=500`)
      const rows = res.data ?? []
      if (rows.length === 0) {
        toast(`No ${entity} records available to export.`, 'info')
        return
      }
      const headers = Object.keys(rows[0])
      const csv = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
      ].join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gofox-${entity}-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast(`Exported ${rows.length} ${entity} records.`, 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Export failed.', 'bad')
    } finally {
      setExporting(false)
    }
  }

  const addSchedule = async () => {
    const next = [...schedules, { id: `exp_${Date.now()}`, entity: newEntity, frequency: newFreq, createdAt: new Date().toISOString() }]
    try {
      await post('/api/settings', { scheduled_exports: next })
      setSchedules(next)
      toast('Scheduled export saved.', 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save scheduled export.', 'bad')
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <div className="lg:col-span-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[20px] font-semibold text-slate-900">{scheduled ? 'Scheduled exports' : 'Exports'}</h1>
            <p className="text-[12.5px] text-slate-500">
              {scheduled ? 'View and configure recurring CSV exports.' : 'Create a CSV backup of your workspace records.'}
            </p>
          </div>
          {!scheduled && (
            <button
              type="button"
              disabled={exporting}
              onClick={() => void triggerExport('contacts')}
              className="h-8.5 rounded-md bg-sky-600 px-3.5 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
            >
              {exporting ? 'Exporting…' : 'Create full export'}
            </button>
          )}
        </div>

        {!scheduled ? (
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-[13px]">
            <div className="font-semibold text-slate-900">Export module CSV</div>
            <div className="flex flex-wrap gap-2">
              {['contacts', 'companies', 'leads', 'deals', 'tasks', 'tickets'].map((ent) => (
                <button
                  key={ent}
                  type="button"
                  disabled={exporting}
                  onClick={() => void triggerExport(ent)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 capitalize cursor-pointer"
                >
                  Download {ent}.csv
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-[13px]">
            <div className="flex flex-wrap gap-2">
              <select value={newEntity} onChange={(e) => setNewEntity(e.target.value)} className="h-8.5 rounded border border-slate-300 px-2.5 bg-white">
                <option value="contacts">Contacts</option>
                <option value="companies">Companies</option>
                <option value="leads">Leads</option>
                <option value="deals">Deals</option>
              </select>
              <select value={newFreq} onChange={(e) => setNewFreq(e.target.value)} className="h-8.5 rounded border border-slate-300 px-2.5 bg-white">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
              <button type="button" onClick={() => void addSchedule()} className="h-8.5 rounded bg-sky-600 px-3.5 text-[12px] font-medium text-white cursor-pointer">
                Create scheduled export
              </button>
            </div>
            {schedules.length === 0 ? (
              <p className="py-6 text-center text-slate-500">No scheduled exports yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {schedules.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5">
                    <span className="font-medium capitalize">{s.entity} · {s.frequency}</span>
                    <span className="text-[11.5px] text-emerald-600 font-medium">Active</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="lg:col-span-4 space-y-4">
        <HelpBox title="What are these exports?" body="Generate on-demand CSV files of your workspace records for compliance, backup, or BI analysis." />
        <HelpBox title="What format are exports?" body="Exports use standard UTF-8 CSV format compatible with Excel, Google Sheets, and BI tools." />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 20B–23A — Organization Taxonomy (Activity types / Sources / Tags / CF)*/
/* -------------------------------------------------------------------------- */
export function OrgTaxonomySettingsPage({
  kind,
}: {
  kind: 'activity-types' | 'sources' | 'company-types' | 'competitors' | 'custom-fields' | 'tags'
}) {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [items, setItems] = useState<string[]>([])
  const [newValue, setNewValue] = useState('')

  const metaMap = {
    'activity-types': {
      title: 'Activity types',
      desc: 'Customize the activities that your team uses to communicate with contacts.',
      defaults: ['Phone Call', 'Meeting', 'Virtual Meeting', 'Voicemail', 'Email'],
      help: 'Every activity has an activity type. Define benchmarks and track team activity across calls, meetings, and emails.',
    },
    sources: {
      title: 'Channels & sources',
      desc: 'Identify where your leads come from with sources.',
      defaults: ['Cold Call', 'Conference', 'Meeting', 'Referral', 'Web Signup'],
      help: 'Sources track how leads arrive at your website and learn about your business.',
    },
    'company-types': {
      title: 'Company types',
      desc: 'Categorize the companies you work with (Customer, Partner, Reseller, Vendor).',
      defaults: ['Standard Account (default)', 'Customer', 'Partner', 'Reseller', 'Vendor'],
      help: 'Every company has a company type to distinguish customers, partners, and prospects.',
    },
    competitors: {
      title: 'Competitors',
      desc: 'Track your competitors on each lead to compare win and loss rates.',
      defaults: [],
      help: 'Tracking competitors with your leads makes it easy to see reports on your win rate against each competitor.',
    },
    'custom-fields': {
      title: 'Custom fields',
      desc: 'Customize the information your team collects about companies, people, and leads.',
      defaults: [],
      help: 'Custom fields allow you to collect and store additional domain-specific information beyond the defaults.',
    },
    tags: {
      title: 'Tags',
      desc: 'Create tags to organize companies, people, and leads into groups.',
      defaults: ['VIP', 'Enterprise', 'Inbound', 'Renewal'],
      help: 'Use tags to classify and group your leads, companies, and people.',
    },
  }[kind]

  const storageKey = `org_${kind.replace(/-/g, '_')}`

  useEffect(() => {
    const saved = settingsRes.data?.settings?.[storageKey]
    if (Array.isArray(saved)) setItems(saved)
    else setItems(metaMap.defaults)
  }, [settingsRes.data, storageKey])

  const saveItems = async (next: string[]) => {
    try {
      await post('/api/settings', { [storageKey]: next })
      setItems(next)
      toast(`${metaMap.title} updated.`, 'good')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to save.', 'bad')
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <div className="lg:col-span-8 space-y-5">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">{metaMap.title}</h1>
          <p className="text-[12.5px] text-slate-500">{metaMap.desc}</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-[13px]">
          <div className="flex gap-2">
            <input
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder={`Add ${metaMap.title.toLowerCase()}...`}
              className="flex-1 h-9 rounded-md border border-slate-300 px-3"
            />
            <button
              type="button"
              onClick={() => {
                if (!newValue.trim()) return
                if (items.includes(newValue.trim())) {
                  toast('Already exists.', 'info')
                  return
                }
                void saveItems([...items, newValue.trim()])
                setNewValue('')
              }}
              className="h-9 rounded-md bg-sky-600 px-4 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
            >
              Add
            </button>
          </div>

          {items.length === 0 ? (
            <p className="py-6 text-center text-slate-500">There are currently no {metaMap.title.toLowerCase()} configured.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-800">{item}</span>
                  <button
                    type="button"
                    onClick={() => void saveItems(items.filter((x) => x !== item))}
                    className="text-[12px] text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-4">
        <HelpBox title={`About ${metaMap.title}`} body={metaMap.help} />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 20A, 23B, 24, 25 — PeopleIQ, API Keys, Mobile Devices, Domains, Track */
/* -------------------------------------------------------------------------- */
export function PeopleIqSettingsPage() {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    const s = settingsRes.data?.settings?.people_iq_enabled
    if (typeof s === 'boolean') setEnabled(s)
  }, [settingsRes.data])

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">GoFox Intelligence &amp; PeopleIQ</h1>
          <p className="text-[12.5px] text-slate-500">Fine-tune profile enrichment, company retrieval, and contact recommendations</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await post('/api/settings', { people_iq_enabled: !enabled })
            setEnabled(!enabled)
            toast('PeopleIQ settings saved.', 'good')
          }}
          className="h-8.5 rounded-md bg-emerald-600 px-4 text-[12.5px] font-medium text-white cursor-pointer"
        >
          {enabled ? 'Enabled' : 'Disabled'}
        </button>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-5 text-[13px] text-slate-600">
        Enrichment applies automatically when viewing company or contact records with a valid email or domain.
      </div>
    </div>
  )
}

export function ApiKeysWebhooksPage() {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [webhooks, setWebhooks] = useState<{ id: string; name: string; url: string }[]>([])
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')

  useEffect(() => {
    const s = settingsRes.data?.settings?.outgoing_webhooks
    if (Array.isArray(s)) setWebhooks(s)
  }, [settingsRes.data])

  const addWebhook = async () => {
    if (!name.trim() || !url.trim().startsWith('https://')) {
      toast('Enter a webhook name and valid https:// URL.', 'bad')
      return
    }
    const next = [...webhooks, { id: `wh_${Date.now()}`, name: name.trim(), url: url.trim() }]
    await post('/api/settings', { outgoing_webhooks: next })
    setWebhooks(next)
    setName('')
    setUrl('')
    toast('Outgoing webhook added.', 'good')
  }

  return (
    <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
      <div className="lg:col-span-8 space-y-5">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">API keys &amp; Outgoing webhooks</h1>
          <p className="text-[12.5px] text-slate-500">Generate secure keys and configure webhook endpoints</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-[13px]">
          <div className="font-semibold text-slate-900">Outgoing webhooks ({webhooks.length})</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Webhook name" className="h-8.5 rounded border border-slate-300 px-3" />
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/hook" className="sm:col-span-2 h-8.5 rounded border border-slate-300 px-3" />
          </div>
          <button type="button" onClick={() => void addWebhook()} className="h-8.5 rounded bg-sky-600 px-3.5 text-[12px] font-medium text-white cursor-pointer">
            Add a webhook
          </button>
          {webhooks.length === 0 ? (
            <p className="text-slate-500 py-3">There are no outbound webhooks configured.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {webhooks.map((w) => (
                <div key={w.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium">{w.name}</div>
                    <div className="font-mono text-[11.5px] text-slate-500">{w.url}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = webhooks.filter((x) => x.id !== w.id)
                      await post('/api/settings', { outgoing_webhooks: next })
                      setWebhooks(next)
                    }}
                    className="text-rose-600 text-[12px] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <HelpBox title="What is an API key?" body="Use API keys and webhooks to connect external systems to GoFox securely." />
      </div>
    </div>
  )
}

export function MobileDevicesPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <div>
        <h1 className="text-[20px] font-semibold text-slate-900">Mobile devices</h1>
        <p className="text-[12.5px] text-slate-500">See who has accessed GoFox from a mobile device</p>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-[13px] text-slate-500">
        There are currently no registered mobile devices.
      </div>
    </div>
  )
}

export function DomainsSettingsPage() {
  const { toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const [domains, setDomains] = useState<string[]>([])
  const [domainInput, setDomainInput] = useState('')

  useEffect(() => {
    const s = settingsRes.data?.settings?.website_domains
    if (Array.isArray(s)) setDomains(s)
  }, [settingsRes.data])

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <div className="rounded-lg border border-[#D4E6FC] bg-[#EAF3FF] p-6">
        <h1 className="text-[20px] font-semibold text-slate-900">Domains</h1>
        <p className="text-[13px] text-slate-600 mt-1">
          Add and set up a custom domain to improve brand recognition, email deliverability, and snippet features.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-[13px]">
        <div className="flex gap-2">
          <input
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="yourdomain.com"
            className="flex-1 h-9 rounded-md border border-slate-300 px-3"
          />
          <button
            type="button"
            onClick={async () => {
              const clean = domainInput.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
              if (!clean) return
              const next = [...new Set([...domains, clean])]
              await post('/api/settings', { website_domains: next })
              setDomains(next)
              setDomainInput('')
              toast('Domain added (Pending DNS verification).', 'good')
            }}
            className="h-9 rounded-md bg-sky-600 px-4 text-[12.5px] font-medium text-white cursor-pointer"
          >
            Add a domain
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {[
            { label: 'Email deliverability', desc: 'Increase reliability and skip the spam folder with DKIM & SPF.' },
            { label: 'Landing pages', desc: 'Host landing pages on your company domain.' },
            { label: 'Scheduler and forms', desc: 'Use your domain for Scheduler booking pages and embedded forms.' },
            { label: 'Snippet features', desc: 'Use your domain for visitor analytics and live chat.' },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between py-3">
              <div>
                <div className="font-medium text-slate-900">{row.label}</div>
                <div className="text-[12px] text-slate-500">{row.desc}</div>
              </div>
              <span className="text-[12px] font-medium text-amber-600">
                {domains.length > 0 ? `Pending (${domains[0]})` : 'Not enabled'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function TrackingSnippetPage() {
  const { toast } = useApp()
  const snippetRes = useFetch<{ key?: string; snippet?: string }>('/api/tracker/snippet')
  const [testState, setTestState] = useState<'idle' | 'testing' | 'detected' | 'error'>('idle')
  const [testMessage, setTestMessage] = useState('')

  const runTest = async () => {
    setTestState('testing')
    setTestMessage('')
    try {
      const res = await fetch('/tracker.js')
      if (res.ok && (res.headers.get('content-type') || '').includes('javascript')) {
        setTestState('detected')
        setTestMessage('Tracker script /tracker.js is live and serving valid JavaScript.')
        toast('Tracking snippet verified.', 'good')
      } else {
        setTestState('error')
        setTestMessage(`Unexpected response HTTP ${res.status}`)
      }
    } catch (err: any) {
      setTestState('error')
      setTestMessage(err?.message || 'Verification failed.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <div className="rounded-lg border border-[#D4E6FC] bg-[#EAF3FF] p-6">
        <h1 className="text-[20px] font-semibold text-slate-900">Tracking snippet</h1>
        <p className="text-[13px] text-slate-600 mt-1">
          Add a piece of code to your website to see who's visiting, how they found you, and what they did before becoming a lead.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200 text-[13px]">
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-slate-900">1. Add the tracking snippet to your site</div>
            <pre className="mt-2 rounded bg-slate-900 text-slate-100 p-3 text-[11.5px] font-mono overflow-x-auto">
              {snippetRes.data?.snippet || 'Loading snippet…'}
            </pre>
          </div>
          <button
            type="button"
            onClick={() => {
              if (snippetRes.data?.snippet) {
                void navigator.clipboard?.writeText(snippetRes.data.snippet)
                toast('Tracking snippet copied.', 'good')
              }
            }}
            className="h-8.5 rounded-md bg-sky-600 px-3.5 text-[12px] font-medium text-white shrink-0 cursor-pointer"
          >
            Copy snippet
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-slate-900">2. Run a test to confirm installation</div>
            {testMessage && <div className="text-[12px] text-emerald-700 mt-1">{testMessage}</div>}
          </div>
          <button
            type="button"
            onClick={() => void runTest()}
            className="h-8.5 rounded-md bg-sky-600 px-3.5 text-[12px] font-medium text-white shrink-0 cursor-pointer"
          >
            {testState === 'testing' ? 'Testing…' : 'Run test'}
          </button>
        </div>
      </div>
    </div>
  )
}
