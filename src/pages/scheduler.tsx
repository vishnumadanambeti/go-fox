import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Copy, Plus, Search, Settings } from 'lucide-react'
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
  status: 'confirmed' | 'cancelled'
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
    setSaving(true)
    try {
      await post('/api/settings', {
        scheduler_meetings: next,
        ...(nextBookings ? { scheduler_bookings: nextBookings } : {}),
      })
      setMeetings(next)
      if (nextBookings) setBookings(nextBookings)
    } catch (err: any) {
      toast(err?.message ?? 'Could not save scheduler settings.', 'bad')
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
      location: 'Google Meet',
      hostName: me?.name || 'Workspace Host',
      hostId: me?.id || '',
      publicListed: false,
      acceptingBookings: true,
      availabilitySummary: 'Indefinitely · Mon - Fri',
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
    await persistMeetings(next)
    setCreateModalOpen(false)
    setEditingId(created.id)
    toast('Meeting created. Customize details below.', 'good')
  }

  const editingMeeting = meetings.find((m) => m.id === editingId) || null
  if (editingMeeting) {
    return (
      <MeetingEditorView
        meeting={editingMeeting}
        bookings={bookings.filter((b) => b.meetingId === editingMeeting.id)}
        saving={saving}
        onBack={() => setEditingId(null)}
        onSave={async (updated) => {
          const next = meetings.map((m) => (m.id === updated.id ? updated : m))
          await persistMeetings(next)
          toast('Meeting settings saved.', 'good')
        }}
        onBookDemo={async (b) => {
          const exists = bookings.some((x) => x.meetingId === b.meetingId && x.date === b.date && x.time === b.time && x.status === 'confirmed')
          if (exists) {
            toast('That time slot is already booked. Please select another slot.', 'bad')
            return false
          }
          const nextBookings = [b, ...bookings]
          await persistMeetings(meetings, nextBookings)
          toast('Booking confirmed and saved.', 'good')
          return true
        }}
      />
    )
  }

  const filtered = meetings.filter((m) => m.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 pb-10">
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
              {tab === 'managed' ? 'Give your team members a jump start with managed meetings' : 'GoFox Scheduler'}
            </h2>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              Schedule meetings without the back-and-forth. Connect your calendar to show your availability and customize meeting settings to fit your preferences.
            </p>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="rounded-md bg-sky-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
            >
              + Create new meeting
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs w-64 space-y-2 text-[11.5px]">
            <div className="font-semibold text-slate-900">30-minute discovery call</div>
            <div className="grid grid-cols-7 gap-1 text-center text-slate-500 pt-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={i} className="font-semibold text-[10px]">
                  {d}
                </span>
              ))}
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className={cx(
                    'py-1 rounded text-[10.5px]',
                    i === 9 ? 'bg-sky-600 text-white font-semibold' : 'bg-slate-50 text-slate-700'
                  )}
                >
                  {i + 1}
                </span>
              ))}
            </div>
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
                      {m.acceptingBookings ? 'Accepting bookings' : 'Paused'}
                    </span>
                  </div>
                  <h3 className="text-[14.5px] font-semibold text-slate-900">{m.name}</h3>
                  <p className="text-[12px] text-slate-500">
                    {m.duration} min · {m.location} · {count} bookings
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
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(`${window.location.origin}/sales/scheduler?meeting=${m.id}`)
                      toast('Booking link copied.', 'good')
                    }}
                    className="inline-flex items-center gap-1 text-[12px] text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <Copy size={12} /> Copy link
                  </button>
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
              { key: 'co-host', title: 'Co-host', desc: 'Only the times that work for all hosts will be shown to invitees.' },
              { key: 'round-robin', title: 'Round-robin', desc: 'Book meetings whenever any host is available.' },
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
  const [selectedDay, setSelectedDay] = useState<number>(15)
  const [selectedSlot, setSelectedSlot] = useState<string>('10:00 AM')
  const [bookName, setBookName] = useState('')
  const [bookEmail, setBookEmail] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    setDraft(meeting)
  }, [meeting])

  const slots = ['09:00 AM', '09:30 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:30 PM']

  const submitPreviewBooking = async (e: FormEvent) => {
    e.preventDefault()
    if (!bookName.trim() || !bookEmail.trim()) {
      toast('Name and email are required to test booking.', 'bad')
      return
    }
    const ok = await onBookDemo({
      id: `bk_${Date.now()}`,
      meetingId: draft.id,
      meetingName: draft.name,
      date: `2026-12-${String(selectedDay).padStart(2, '0')}`,
      time: selectedSlot,
      bookedByName: bookName.trim(),
      bookedByEmail: bookEmail.trim(),
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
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
              checked={draft.publicListed}
              onChange={(e) => setDraft({ ...draft, publicListed: e.target.checked })}
            />
            <span>Show on your public meeting list</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.acceptingBookings}
              onChange={(e) => setDraft({ ...draft, acceptingBookings: e.target.checked })}
            />
            <span>Let people book this meeting</span>
          </label>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-8 rounded-md border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Preview &amp; Book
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

      {/* 5 Editor Tabs */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200">
        <div className="flex gap-1">
          {(
            [
              { id: 'details', label: 'Meeting details' },
              { id: 'form', label: 'Form' },
              { id: 'advanced', label: 'Advanced options' },
              { id: 'bookings', label: `Bookings (${bookings.length})` },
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
          {bookings.length} bookings · {draft.acceptingBookings ? 'Accepting bookings' : 'Paused'}
        </span>
      </div>

      {/* Tab 1: Meeting details + Live Preview */}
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
                  <label className="block text-[11.5px] text-slate-500 mb-1">Location</label>
                  <select
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    className="w-full h-8.5 rounded border border-slate-300 px-2 bg-white"
                  >
                    <option value="Google Meet">Google Meet</option>
                    <option value="Zoom">Zoom</option>
                    <option value="Microsoft Teams">Microsoft Teams</option>
                    <option value="Phone call">Phone call</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2">
              <div className="text-[13px] font-semibold text-slate-900">Availability</div>
              <input
                type="text"
                value={draft.availabilitySummary}
                onChange={(e) => setDraft({ ...draft, availabilitySummary: e.target.value })}
                className="w-full h-8.5 rounded border border-slate-300 px-2.5 text-[12.5px]"
              />
            </div>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">MEETING PREVIEW</div>
            <div className="space-y-1">
              <div className="text-[12px] text-slate-500">Meet with: <strong>{draft.hostName}</strong></div>
              <h3 className="text-[17px] font-semibold text-slate-900">{draft.name}</h3>
              <div className="text-[12px] text-slate-500 flex items-center gap-3">
                <span>{draft.duration} minutes</span>
                <span>·</span>
                <span>{draft.location}</span>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center pt-2">
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                <div key={d} className="text-[10.5px] font-semibold text-slate-400 py-1">
                  {d}
                </div>
              ))}
              {Array.from({ length: 28 }).map((_, idx) => {
                const day = idx + 1
                const isSelected = day === selectedDay
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={cx(
                      'h-8 rounded-md text-[12px] font-medium cursor-pointer transition',
                      isSelected ? 'bg-sky-600 text-white' : 'bg-sky-50/70 text-slate-700 hover:bg-sky-100'
                    )}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="text-[12px] font-medium text-slate-700 mb-2">Available times for Dec {selectedDay}</div>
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
              <div className="text-[11px] font-semibold uppercase text-slate-500">CREATE IN GOFOX</div>
              <label className="flex items-center gap-2 text-[13px] text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.createPerson}
                  onChange={(e) => setDraft({ ...draft, createPerson: e.target.checked })}
                />
                <span>Create a person on booking</span>
              </label>
              <label className="flex items-center gap-2 text-[13px] text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.createLead}
                  onChange={(e) => setDraft({ ...draft, createLead: e.target.checked })}
                />
                <span>Create a lead on booking</span>
              </label>
            </div>
          </div>
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">FORM PREVIEW</div>
            <div className="space-y-3 max-w-md">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Name *</label>
                <input disabled value="John Doe" className="w-full h-9 rounded-md border border-slate-200 bg-slate-50 px-3 text-[13px]" />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Email address *</label>
                <input disabled value="name@company.com" className="w-full h-9 rounded-md border border-slate-200 bg-slate-50 px-3 text-[13px]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Advanced options (Page 8A) */}
      {editorTab === 'advanced' && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 max-w-2xl space-y-5 text-[13px]">
          <div className="space-y-2.5">
            <div className="font-semibold text-slate-900">Reminders</div>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-700">When the meeting is booked</span>
              <input type="checkbox" checked={draft.reminderOnBook} onChange={(e) => setDraft({ ...draft, reminderOnBook: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-700">1 day before</span>
              <input type="checkbox" checked={draft.reminderDayBefore} onChange={(e) => setDraft({ ...draft, reminderDayBefore: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-700">30 minutes before</span>
              <input type="checkbox" checked={draft.reminder30Min} onChange={(e) => setDraft({ ...draft, reminder30Min: e.target.checked })} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Minimum notice (hours)</label>
              <input
                type="number"
                min={0}
                value={draft.minNoticeHours}
                onChange={(e) => setDraft({ ...draft, minNoticeHours: Number(e.target.value) })}
                className="w-full h-8.5 rounded border border-slate-300 px-3"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Booking window (days)</label>
              <input
                type="number"
                min={1}
                value={draft.bookingWindowDays}
                onChange={(e) => setDraft({ ...draft, bookingWindowDays: Number(e.target.value) })}
                className="w-full h-8.5 rounded border border-slate-300 px-3"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Start times increment (min)</label>
              <select
                value={draft.slotIncrementMin}
                onChange={(e) => setDraft({ ...draft, slotIncrementMin: Number(e.target.value) })}
                className="w-full h-8.5 rounded border border-slate-300 px-2 bg-white"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={draft.allowAdditionalAttendees}
                  onChange={(e) => setDraft({ ...draft, allowAdditionalAttendees: e.target.checked })}
                />
                <span>Allow additional attendees</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Bookings (Page 8B) */}
      {editorTab === 'bookings' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          {bookings.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-[14px] font-semibold text-slate-800">No bookings</div>
              <p className="text-[12.5px] text-slate-500">When a meeting is scheduled, you'll see it here.</p>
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
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{b.status}</span>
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
              { label: 'Total views', value: String(draft.views || 0) },
              { label: 'Conversion rate', value: draft.views > 0 ? `${Math.round((bookings.length / draft.views) * 100)}%` : '0%' },
              { label: 'Total bookings', value: String(bookings.length) },
              { label: 'Average time until booking', value: bookings.length > 0 ? 'Same day' : 'N/A' },
            ].map((card) => (
              <div key={card.label} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-[12px] text-slate-500">{card.label}</div>
                <div className="text-[22px] font-semibold text-slate-900 mt-1">{card.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Book: ${draft.name}`}>
        <form onSubmit={submitPreviewBooking} className="space-y-3 text-[13px]">
          <div className="text-[12px] text-slate-600">
            Selected slot: <strong>Dec {selectedDay}, 2026 at {selectedSlot}</strong> ({draft.duration} min · {draft.location})
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Your name *</label>
            <input
              type="text"
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-700 mb-1">Email address *</label>
            <input
              type="email"
              value={bookEmail}
              onChange={(e) => setBookEmail(e.target.value)}
              placeholder="jane@company.com"
              className="w-full h-9 rounded-md border border-slate-300 px-3"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={() => setPreviewOpen(false)} className="h-8.5 rounded-md border border-slate-300 px-3.5 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="h-8.5 rounded-md bg-emerald-600 px-4 text-white font-medium hover:bg-emerald-700 cursor-pointer">
              Confirm booking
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
  const [tab, setTab] = useState<'unlogged' | 'logged'>('unlogged')
  const callsRes = useFetch<{ data: any[] }>('/api/resources/calls?limit=50')
  const calls = callsRes.data?.data ?? []

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">Calls</h1>
          <p className="text-[12.5px] text-slate-500">Sync and summarize calls with GoFox</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] text-slate-600">
            Call sync not enabled
          </span>
          <Link
            to="/settings/phone"
            className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Phone settings
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-[#D4E6FC] bg-[#EAF3FF] p-7 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-md">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Calls</div>
          <h2 className="text-[20px] font-semibold text-slate-900">Connect phone systems to sync your calls</h2>
          <p className="text-[13px] text-slate-600">
            Make and log calls with AI-powered summaries, or sync calls from Aircall, CallRail, Dialpad, RingCentral, or Kixie.
          </p>
          <Link
            to="/settings/phone"
            className="inline-block rounded-md bg-sky-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-sky-700"
          >
            Go to settings
          </Link>
        </div>
      </div>

      <div className="border-b border-slate-200 flex gap-4 text-[13px]">
        <button
          type="button"
          onClick={() => setTab('unlogged')}
          className={cx('pb-2 border-b-2 font-medium cursor-pointer', tab === 'unlogged' ? 'border-sky-600 text-slate-900' : 'border-transparent text-slate-500')}
        >
          Unlogged calls (0)
        </button>
        <button
          type="button"
          onClick={() => setTab('logged')}
          className={cx('pb-2 border-b-2 font-medium cursor-pointer', tab === 'logged' ? 'border-sky-600 text-slate-900' : 'border-transparent text-slate-500')}
        >
          Logged calls ({calls.length})
        </button>
      </div>

      {calls.length === 0 || tab === 'unlogged' ? (
        <div className="py-12 text-center text-[13px] text-slate-500">
          <div className="font-semibold text-slate-800">No calls need to be logged</div>
          <p className="mt-1">Once a call syncs from your connected phone provider, it will appear here.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
          {calls.map((c) => (
            <div key={c.id} className="px-4 py-3 flex items-center justify-between text-[13px]">
              <div>
                <div className="font-medium text-slate-900">{c.phone || c.direction || 'Call'}</div>
                <div className="text-[12px] text-slate-500">{c.outcome || c.notes || 'Logged call'}</div>
              </div>
              <span className="text-[12px] text-slate-500">{c.duration_sec ? `${c.duration_sec}s` : '—'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
