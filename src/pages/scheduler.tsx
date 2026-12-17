import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, Plus, Search, Settings } from 'lucide-react'
import { post } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link } from '../lib/router'
import { Modal, cx } from '../components/ui'

export interface MeetingType {
  id: string
  name: string
  mode: 'solo' | 'co-host' | 'round-robin'
  duration: number
  location: string
  hostName: string
  hostId: string
  publicListed: boolean
  acceptingBookings: boolean
  availabilitySummary: string
  createPerson: boolean
  createLead: boolean
  reminderOnBook: boolean
  reminderDayBefore: boolean
  reminder30Min: boolean
  minNoticeHours: number
  bookingWindowDays: number
  slotIncrementMin: number
  bufferBeforeMin: number
  bufferAfterMin: number
  allowAdditionalAttendees: boolean
  views: number
}

export interface MeetingBooking {
  id: string
  meetingId: string
  meetingName: string
  date: string
  time: string
  bookedByName: string
  bookedByEmail: string
  bookedAt: string
  status: 'test' | 'confirmed' | 'cancelled'
}

function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function localDateTimeInput(date = new Date()): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

export function SchedulerPage({ initialTab = 'overview' }: { initialTab?: 'overview' | 'managed' }) {
  const { me, toast } = useApp()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')

  const [tab, setTab] = useState<'overview' | 'managed'>(initialTab)
  const [meetings, setMeetings] = useState<MeetingType[]>([])
  const [bookings, setBookings] = useState<MeetingBooking[]>([])
  const [search, setSearch] = useState('')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newMode, setNewMode] = useState<'solo' | 'co-host' | 'round-robin'>('solo')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const loadNotice = settingsRes.error ? (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-[12.5px] text-rose-800">
      <span>Could not load scheduler settings: {settingsRes.error.message}</span>
      <button type="button" onClick={settingsRes.reload} className="rounded border border-rose-300 px-2.5 py-1 font-medium hover:bg-rose-100">Retry</button>
    </div>
  ) : settingsRes.loading && !settingsRes.data ? (
    <div role="status" className="rounded-md border border-slate-200 bg-white p-3 text-[12.5px] text-slate-600">Loading scheduler settings…</div>
  ) : null

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    const s = settingsRes.data?.settings
    if (s?.scheduler_meetings && Array.isArray(s.scheduler_meetings)) {
      setMeetings(s.scheduler_meetings)
    }
    if (s?.scheduler_bookings && Array.isArray(s.scheduler_bookings)) {
      setBookings(s.scheduler_bookings)
    }
  }, [settingsRes.data])

  const persistMeetings = async (next: MeetingType[], nextBookings?: MeetingBooking[]) => {
    if (settingsRes.loading) {
      toast('Wait for scheduler settings to finish loading before saving.', 'bad')
      return false
    }
    if (settingsRes.error) {
      toast('Scheduler settings did not load. Retry the load before saving.', 'bad')
      return false
    }
    setSaving(true)
    try {
      await post('/api/settings', {
        scheduler_meetings: next,
        ...(nextBookings ? { scheduler_bookings: nextBookings } : {}),
      })
      setMeetings(next)
      if (nextBookings) setBookings(nextBookings)
      return true
    } catch (err: any) {
      toast(err?.message ?? 'Could not save scheduler settings.', 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleCreateMeeting = async () => {
    const created: MeetingType = {
      id: `mtg_${Date.now()}`,
      name: '30-minute discovery call',
      mode: newMode,
      duration: 30,
      location: '',
      hostName: me?.name || '',
      hostId: me?.id || '',
      publicListed: false,
      acceptingBookings: true,
      availabilitySummary: 'Availability not configured',
      createPerson: true,
      createLead: false,
      reminderOnBook: true,
      reminderDayBefore: false,
      reminder30Min: false,
      minNoticeHours: 3,
      bookingWindowDays: 90,
      slotIncrementMin: 30,
      bufferBeforeMin: 0,
      bufferAfterMin: 0,
      allowAdditionalAttendees: true,
      views: 0,
    }
    const next = [created, ...meetings]
    if (!await persistMeetings(next)) return
    setCreateModalOpen(false)
    setEditingId(created.id)
    toast('Meeting created. Customize details below.', 'good')
  }

  const editingMeeting = meetings.find((m) => m.id === editingId) || null
  if (editingMeeting) {
    return (
      <>
        {loadNotice}
        <MeetingEditorView
        meeting={editingMeeting}
        bookings={bookings.filter((b) => b.meetingId === editingMeeting.id)}
        saving={saving}
        onBack={() => setEditingId(null)}
        onSave={async (updated) => {
          if (!updated.name.trim()) {
            toast('Enter a meeting template name before saving.', 'bad')
            return
          }
          const next = meetings.map((m) => (m.id === updated.id ? updated : m))
          if (await persistMeetings(next)) toast('Meeting settings saved.', 'good')
        }}
        onBookDemo={async (b) => {
          const exists = bookings.some((x) => x.meetingId === b.meetingId && x.date === b.date && x.time === b.time && x.status !== 'cancelled')
          if (exists) {
            toast('A test record already exists for that slot. Choose another preview slot.', 'bad')
            return false
          }
          const nextBookings = [b, ...bookings]
          if (!await persistMeetings(meetings, nextBookings)) return false
          toast('Test booking record saved. No calendar invite or reminder was sent.', 'good')
          return true
        }}
        />
      </>
    )
  }

  const filtered = meetings.filter((m) => m.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 pb-10">
      {loadNotice}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">
            {tab === 'managed' ? 'Managed meetings' : 'Scheduler'}
          </h1>
          <p className="text-[12.5px] text-slate-500">
            {tab === 'managed'
              ? 'Set your organization up for success with consistent standardized meetings.'
              : 'Simplify meeting planning'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[12px]">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={cx(
                'px-3 py-1 rounded cursor-pointer font-medium',
                tab === 'overview' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              )}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setTab('managed')}
              className={cx(
                'px-3 py-1 rounded cursor-pointer font-medium',
                tab === 'managed' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              )}
            >
              Managed meetings
            </button>
          </div>
          <Link
            to="/settings/calendar"
            className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <Settings size={13} />
            <span>Your Scheduler settings</span>
          </Link>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 text-[12px] font-medium text-white hover:bg-sky-700 cursor-pointer"
          >
            <Plus size={14} />
            <span>{tab === 'managed' ? 'Create managed meeting' : 'Create new meeting'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-64">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="w-full h-8 rounded-md border border-slate-300 bg-white pl-8 pr-3 text-[12.5px]"
          />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] text-slate-700">
          Meeting host: <strong>{me?.name || 'You'}</strong>
        </span>
      </div>

      {/* Empty State Banner (Page 5B) or Meeting Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-[#D4E6FC] bg-[#EAF3FF] p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-md">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Scheduler</div>
            <h2 className="text-[20px] font-semibold text-slate-900">
              {meetings.length > 0 ? 'No meetings match this search' : tab === 'managed' ? 'No managed meeting templates yet' : 'No meeting templates yet'}
            </h2>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              {meetings.length > 0
                ? 'Clear the search to see your meeting templates.'
                : 'Create and manage meeting templates, then record internal preview bookings. Public booking, calendar availability, invites, and reminders are not connected yet.'}
            </p>
            <button
              type="button"
              onClick={() => meetings.length > 0 ? setSearch('') : setCreateModalOpen(true)}
              className="rounded-md bg-sky-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
            >
              {meetings.length > 0 ? 'Clear search' : '+ Create meeting template'}
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs max-w-xs text-[12px]">
            <div className="font-semibold text-slate-900">{meetings.length > 0 ? 'No search results' : 'Scheduler configuration'}</div>
            <p className="mt-2 leading-relaxed text-slate-500">{meetings.length > 0 ? 'Try a different meeting name.' : 'Configure templates and internal test records here.'}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const count = bookings.filter((b) => b.meetingId === m.id).length
            return (
              <div key={m.id} className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col justify-between gap-4 hover:border-sky-300 transition">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-700 uppercase">
                      {m.mode}
                    </span>
                    <span
                      className={cx(
                        'text-[11px] font-medium',
                        m.acceptingBookings ? 'text-emerald-600' : 'text-slate-400'
                      )}
                    >
                      {m.acceptingBookings ? 'Test preview enabled' : 'Test preview paused'}
                    </span>
                  </div>
                  <h3 className="text-[14.5px] font-semibold text-slate-900">{m.name}</h3>
                  <p className="text-[12px] text-slate-500">
                    {m.duration} min · {m.location || 'Location not set'} · {count} test records
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingId(m.id)}
                    className="text-[12.5px] font-medium text-sky-600 hover:underline cursor-pointer"
                  >
                    Edit meeting
                  </button>
                  <span className="text-[11px] text-slate-500">Public booking link unavailable</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Page 6A: Create New Meeting Modal (Solo / Co-host / Round-robin) */}
      <Modal open={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Create new meeting">
        <div className="space-y-3 text-[13px]">
          {(
            [
              { key: 'solo', title: 'Solo', desc: "You'll be the only host." },
              { key: 'co-host', title: 'Co-host setup', desc: 'A planning label only. Multiple calendar availability is not checked.' },
              { key: 'round-robin', title: 'Round-robin setup', desc: 'A planning label only. Host assignment is not automated.' },
            ] as const
          ).map((opt) => (
            <label
              key={opt.key}
              className={cx(
                'flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition',
                newMode === opt.key ? 'border-sky-600 bg-sky-50/50' : 'border-slate-200 hover:bg-slate-50'
              )}
            >
              <input
                type="radio"
                name="meeting-mode"
                checked={newMode === opt.key}
                onChange={() => setNewMode(opt.key)}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-slate-900">{opt.title}</div>
                <div className="text-[12px] text-slate-500">{opt.desc}</div>
              </div>
            </label>
          ))}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="h-8.5 rounded-md border border-slate-300 px-4 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCreateMeeting()}
              className="h-8.5 rounded-md bg-emerald-600 px-4 text-[12.5px] font-medium text-white hover:bg-emerald-700 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function MeetingEditorView({
  meeting,
  bookings,
  saving,
  onBack,
  onSave,
  onBookDemo,
}: {
  meeting: MeetingType
  bookings: MeetingBooking[]
  saving: boolean
  onBack: () => void
  onSave: (m: MeetingType) => Promise<void>
  onBookDemo: (b: MeetingBooking) => Promise<boolean>
}) {
  const { toast } = useApp()
  const [draft, setDraft] = useState<MeetingType>(meeting)
  const [editorTab, setEditorTab] = useState<'details' | 'form' | 'advanced' | 'bookings' | 'report'>('details')
  const previewDates = useMemo(() => Array.from({ length: 14 }, (_, index) => {
    const date = new Date()
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() + index + 1)
    return { key: localDateKey(date), label: date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) }
  }), [])
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return localDateKey(tomorrow)
  })
  const [selectedSlot, setSelectedSlot] = useState<string>('10:00 AM')
  const [bookName, setBookName] = useState('')
  const [bookEmail, setBookEmail] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const selectedDateLabel = previewDates.find((date) => date.key === selectedDate)?.label ?? selectedDate

  useEffect(() => {
    setDraft(meeting)
  }, [meeting])

  const slots = ['09:00 AM', '09:30 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:30 PM']

  const submitPreviewBooking = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft.acceptingBookings) {
      toast('Enable test bookings in the preview before saving a test record.', 'bad')
      return
    }
    if (!bookName.trim() || !bookEmail.trim()) {
      toast('Name and email are required to test booking.', 'bad')
      return
    }
    if (!draft.name.trim()) {
      toast('Enter a meeting template name before creating a test record.', 'bad')
      return
    }
    const ok = await onBookDemo({
      id: `bk_${Date.now()}`,
      meetingId: draft.id,
      meetingName: draft.name,
      date: selectedDate,
      time: selectedSlot,
      bookedByName: bookName.trim(),
      bookedByEmail: bookEmail.trim(),
      bookedAt: new Date().toISOString(),
      status: 'test',
    })
    if (ok) {
      setBookName('')
      setBookEmail('')
      setPreviewOpen(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 pb-10">
      {/* Header (Page 6B) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex size-8 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50 cursor-pointer"
            aria-label="Back to Scheduler"
          >
            <ArrowLeft size={15} />
          </button>
          <div>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="text-[18px] font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-sky-600 focus:outline-none"
            />
            <div className="text-[11.5px] text-slate-500">
              <button type="button" onClick={onBack} className="text-sky-600 hover:underline cursor-pointer">
                Scheduler
              </button>{' '}
              &gt; {draft.name}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.acceptingBookings}
              onChange={(e) => setDraft({ ...draft, acceptingBookings: e.target.checked })}
            />
            <span>Allow test bookings in preview</span>
          </label>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-8 rounded-md border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Test booking preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(draft)}
            className="h-8 rounded-md bg-sky-600 px-3.5 font-medium text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
      <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
        Public booking links, calendar conflict checks, invitations, and reminders are not connected. Test bookings are stored only in this workspace.
      </div>

      {/* 5 Editor Tabs */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200">
        <div className="flex gap-1">
          {(
            [
              { id: 'details', label: 'Meeting details' },
              { id: 'form', label: 'Form' },
              { id: 'advanced', label: 'Advanced options' },
              { id: 'bookings', label: `Test records (${bookings.length})` },
              { id: 'report', label: 'Report' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEditorTab(t.id)}
              className={cx(
                'px-3.5 py-2 text-[12.5px] font-medium border-b-2 transition cursor-pointer',
                editorTab === t.id ? 'border-sky-600 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className={cx('text-[12px] font-medium', draft.acceptingBookings ? 'text-emerald-600' : 'text-slate-400')}>
          {bookings.length} test booking records · {draft.acceptingBookings ? 'Preview enabled' : 'Preview paused'}
        </span>
      </div>

      {/* Tab 1: Meeting details + internal preview */}
      {editorTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <div className="text-[13px] font-semibold text-slate-900">Host</div>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-[12.5px]">
                <div className="font-medium text-slate-900">{draft.hostName}</div>
                <div className="text-[11.5px] text-slate-500">Mode: {draft.mode}</div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <div className="text-[13px] font-semibold text-slate-900">Meeting</div>
              <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                <div>
                  <label className="block text-[11.5px] text-slate-500 mb-1">Duration (min)</label>
                  <select
                    value={draft.duration}
                    onChange={(e) => setDraft({ ...draft, duration: Number(e.target.value) })}
                    className="w-full h-8.5 rounded border border-slate-300 px-2 bg-white"
                  >
                    {[15, 30, 45, 60].map((d) => (
                      <option key={d} value={d}>
                        {d} minutes
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] text-slate-500 mb-1">Location label</label>
                  <select
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    className="w-full h-8.5 rounded border border-slate-300 px-2 bg-white"
                  >
                    <option value="">Choose a location</option>
                    <option value="In person">In person</option>
                    <option value="Google Meet">Google Meet</option>
                    <option value="Zoom">Zoom</option>
                    <option value="Microsoft Teams">Microsoft Teams</option>
                    <option value="Phone call">Phone call</option>
                  </select>
                  <p className="mt-1 text-[10.5px] text-slate-500">Label only; no meeting URL is generated.</p>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2">
              <div className="text-[13px] font-semibold text-slate-900">Availability note</div>
              <input
                type="text"
                value={draft.availabilitySummary}
                onChange={(e) => setDraft({ ...draft, availabilitySummary: e.target.value })}
                className="w-full h-8.5 rounded border border-slate-300 px-2.5 text-[12.5px]"
              />
              <p className="text-[11px] text-amber-700">Display only. It does not check a connected calendar or enforce availability.</p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">INTERNAL TEST PREVIEW</div>
            <div className="space-y-1">
              <div className="text-[12px] text-slate-500">Meet with: <strong>{draft.hostName}</strong></div>
              <h3 className="text-[17px] font-semibold text-slate-900">{draft.name}</h3>
              <div className="text-[12px] text-slate-500 flex items-center gap-3">
                <span>{draft.duration} minutes</span>
                <span>·</span>
                <span>{draft.location}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2">
              {previewDates.map((date) => (
                <button
                  key={date.key}
                  type="button"
                  onClick={() => setSelectedDate(date.key)}
                  className={cx(
                    'rounded-md px-2 py-2 text-[11.5px] font-medium cursor-pointer transition',
                    selectedDate === date.key ? 'bg-sky-600 text-white' : 'bg-sky-50/70 text-slate-700 hover:bg-sky-100'
                  )}
                >
                  {date.label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="text-[12px] font-medium text-slate-700 mb-1">Sample times for {selectedDateLabel}</div>
              <p className="mb-2 text-[11px] text-amber-700">Test slots only; calendar availability is not checked.</p>
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSlot(s)}
                    className={cx(
                      'rounded-md border px-3 py-1.5 text-[12px] font-medium cursor-pointer',
                      selectedSlot === s ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-200 hover:border-sky-400'
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Form (Page 7B) */}
      {editorTab === 'form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <div className="text-[11px] font-semibold uppercase text-slate-500">TEST BOOKING FORM</div>
              <p className="text-[12px] leading-relaxed text-slate-600">Internal test bookings collect a name and email. Public booking, automatic contact/lead creation, and invitations are not connected.</p>
            </div>
          </div>
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">FORM PREVIEW</div>
            <div className="space-y-3 max-w-md">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Name *</label>
                <input disabled value="" placeholder="Invitee name" className="w-full h-9 rounded-md border border-slate-200 bg-slate-50 px-3 text-[13px]" />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Email address *</label>
                <input disabled value="" placeholder="Invitee email" className="w-full h-9 rounded-md border border-slate-200 bg-slate-50 px-3 text-[13px]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Advanced options (Page 8A) */}
      {editorTab === 'advanced' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 max-w-2xl space-y-2 text-[13px] text-amber-950">
          <div className="font-semibold">Advanced scheduling is not connected</div>
          <p className="leading-relaxed">Minimum notice, booking windows, host rotation, calendar conflict checks, reminders, and additional attendee handling are not enforced. Connect a calendar and booking provider before relying on these controls.</p>
        </div>
      )}

      {/* Tab 4: Bookings (Page 8B) */}
      {editorTab === 'bookings' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          {bookings.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-[14px] font-semibold text-slate-800">No test booking records</div>
              <p className="text-[12.5px] text-slate-500">Use the internal preview to verify the form flow. It does not create calendar events.</p>
            </div>
          ) : (
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Meeting</th>
                  <th className="px-4 py-2.5 font-medium">Date &amp; Time</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Booked by</th>
                  <th className="px-4 py-2.5 font-medium">Date booked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{b.meetingName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{b.date} · {b.time}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">{b.status === 'cancelled' ? 'Cancelled' : 'Preview record'}</span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{b.bookedByName} ({b.bookedByEmail})</td>
                    <td className="px-4 py-2.5 text-slate-500">{new Date(b.bookedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 5: Report (Page 9A) */}
      {editorTab === 'report' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Public views', value: 'Not tracked' },
              { label: 'Conversion rate', value: 'Unavailable' },
              { label: 'Test booking records', value: String(bookings.length) },
              { label: 'Calendar events', value: 'Not connected' },
            ].map((card) => (
              <div key={card.label} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-[12px] text-slate-500">{card.label}</div>
                <div className="text-[22px] font-semibold text-slate-900 mt-1">{card.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Test booking: ${draft.name}`}>
        <form onSubmit={submitPreviewBooking} className="space-y-3 text-[13px]">
          <div className="text-[12px] text-slate-600">
            Test slot: <strong>{selectedDateLabel} at {selectedSlot}</strong> ({draft.duration} min · {draft.location || 'Location not set'})
          </div>
          <p className="text-[11px] text-amber-700">This saves an internal test record only. No calendar event, invitation, or reminder is created.</p>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Your name *</label>
            <input
              type="text"
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              placeholder="Your name"
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Email address *</label>
            <input
              type="email"
              value={bookEmail}
              onChange={(e) => setBookEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={() => setPreviewOpen(false)} className="h-8.5 rounded-md border border-slate-300 px-3.5 cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={!draft.acceptingBookings} className="h-8.5 rounded-md bg-emerald-600 px-4 text-white font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">
              {draft.acceptingBookings ? 'Save test record' : 'Test preview paused'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 10A — Sales Calls + Quotas + ProspectIQ                              */
/* -------------------------------------------------------------------------- */

export function SalesCallsPage() {
  const { toast } = useApp()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const callParams = new URLSearchParams({ page: String(page), limit: '25', sort: 'started_at', dir: 'desc', q: search })
  const callsRes = useFetch<{ data: any[]; total: number; page: number; limit: number }>(`/api/resources/calls?${callParams}`)
  const calls = callsRes.data?.data ?? []
  const totalCalls = Number(callsRes.data?.total ?? 0)
  const pageCount = Math.max(1, Math.ceil(totalCalls / Number(callsRes.data?.limit ?? 25)))
  const [logOpen, setLogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [number, setNumber] = useState('')
  const [direction, setDirection] = useState<'outbound' | 'inbound'>('outbound')
  const [startedAt, setStartedAt] = useState(() => localDateTimeInput())
  const [duration, setDuration] = useState('')
  const [outcome, setOutcome] = useState('')
  const [notes, setNotes] = useState('')

  const saveCall = async (event: FormEvent) => {
    event.preventDefault()
    if (!number.trim() || !startedAt) {
      toast('Enter a phone number and call time.', 'bad')
      return
    }
    setSaving(true)
    try {
      await post('/api/resources/calls', {
        number: number.trim(),
        direction,
        started_at: new Date(startedAt).toISOString(),
        duration: Math.max(0, Number(duration) || 0),
        outcome: outcome.trim(),
        notes: notes.trim(),
      })
      const filtersChanged = Boolean(search) || page !== 1
      setSearch('')
      setPage(1)
      if (!filtersChanged) callsRes.reload()
      setLogOpen(false)
      setNumber('')
      setDuration('')
      setOutcome('')
      setNotes('')
      setStartedAt(localDateTimeInput())
      toast('Call log saved.', 'good')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save this call log.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">Calls</h1>
          <p className="text-[12.5px] text-slate-500">Review and log sales calls in GoFox</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] text-slate-600">
            Provider sync unavailable
          </span>
          <button type="button" onClick={() => setLogOpen(true)} className="rounded-md bg-sky-600 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-sky-700">Log a call</button>
          <Link
            to="/settings/phone"
            className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Phone settings
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-[12.5px] text-amber-950">
        Calls can be logged manually. The GoFox dial pad can place Twilio calls and look up recordings when Twilio is configured; automatic phone-provider sync, transcription, and AI call summaries are not active in this build.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <input aria-label="Search call logs" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search number, outcome, or notes" className="h-9 w-full max-w-sm rounded-md border border-slate-300 px-3 text-[12.5px]" />
        <span className="text-[12px] text-slate-500">{callsRes.loading ? 'Loading call logs…' : `${totalCalls} call logs`}</span>
      </div>

      {callsRes.loading ? (
        <div className="py-12 text-center text-[13px] text-slate-500">Loading call logs…</div>
      ) : callsRes.error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">
          <span>{callsRes.error.message}</span>
          <button type="button" onClick={callsRes.reload} className="rounded border border-rose-300 px-2.5 py-1 font-medium hover:bg-rose-100">Retry</button>
        </div>
      ) : calls.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-[13px] text-slate-500">
          <div className="font-semibold text-slate-800">{search ? 'No calls match this search' : 'No call logs yet'}</div>
          <p className="mt-1">{search ? 'Try a different phone number, outcome, or note.' : 'Log a call to add it to the CRM activity history.'}</p>
          {search ? <button type="button" onClick={() => setSearch('')} className="mt-4 rounded-md border border-slate-300 px-4 py-2 text-[12.5px] font-medium text-slate-700">Clear search</button> : <button type="button" onClick={() => setLogOpen(true)} className="mt-4 rounded-md bg-sky-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-sky-700">Log a call</button>}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-[12.5px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
              <th className="px-4 py-2.5 font-medium">Number</th><th className="px-4 py-2.5 font-medium">Direction</th><th className="px-4 py-2.5 font-medium">Started</th><th className="px-4 py-2.5 font-medium">Duration</th><th className="px-4 py-2.5 font-medium">Outcome</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">{calls.map((call) => (
              <tr key={call.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{call.number}</td>
                <td className="px-4 py-3 capitalize text-slate-600">{call.direction}</td>
                <td className="px-4 py-3 text-slate-600">{call.started_at ? new Date(call.started_at).toLocaleString() : '—'}</td>
                <td className="px-4 py-3 text-slate-600">{Number(call.duration) > 0 ? `${Number(call.duration)} sec` : '—'}</td>
                <td className="px-4 py-3 text-slate-600">{call.outcome || '—'}</td>
              </tr>
            ))}</tbody>
          </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-[12px] text-slate-500">
            <span>Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, totalCalls)} of {totalCalls}</span>
            <div className="flex items-center gap-2"><button type="button" disabled={page <= 1 || callsRes.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 disabled:opacity-40">Previous</button><span>Page {page} of {pageCount}</span><button type="button" disabled={page >= pageCount || callsRes.loading} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 disabled:opacity-40">Next</button></div>
          </div>
        </div>
      )}

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Log a call">
        <form onSubmit={saveCall} className="space-y-3 text-[13px]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className="mb-1 block text-[12px] font-medium text-slate-700">Phone number *</label><input required type="tel" value={number} onChange={(e) => setNumber(e.target.value)} className="h-9 w-full rounded-md border border-slate-300 px-3" /></div>
            <div><label className="mb-1 block text-[12px] font-medium text-slate-700">Direction</label><select value={direction} onChange={(e) => setDirection(e.target.value as 'outbound' | 'inbound')} className="h-9 w-full rounded-md border border-slate-300 bg-white px-3"><option value="outbound">Outbound</option><option value="inbound">Inbound</option></select></div>
            <div><label className="mb-1 block text-[12px] font-medium text-slate-700">Started at *</label><input required type="datetime-local" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} className="h-9 w-full rounded-md border border-slate-300 px-3" /></div>
            <div><label className="mb-1 block text-[12px] font-medium text-slate-700">Duration (seconds)</label><input min="0" type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className="h-9 w-full rounded-md border border-slate-300 px-3" /></div>
          </div>
          <div><label className="mb-1 block text-[12px] font-medium text-slate-700">Outcome</label><input value={outcome} onChange={(e) => setOutcome(e.target.value)} className="h-9 w-full rounded-md border border-slate-300 px-3" /></div>
          <div><label className="mb-1 block text-[12px] font-medium text-slate-700">Notes</label><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-md border border-slate-300 p-3" /></div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3"><button type="button" onClick={() => setLogOpen(false)} className="rounded-md border border-slate-300 px-3 py-1.5">Cancel</button><button type="submit" disabled={saving} className="rounded-md bg-sky-600 px-4 py-1.5 font-medium text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save call log'}</button></div>
        </form>
      </Modal>
    </div>
  )
}
