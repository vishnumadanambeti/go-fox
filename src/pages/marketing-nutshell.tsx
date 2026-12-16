import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { List as ListIcon, Minus, Plus, Search, Share2 } from 'lucide-react'
import { post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { money } from '../lib/format'
import { Modal, cx } from '../components/ui'

/* -------------------------------------------------------------------------- */
/* Page 29B & 30A — Newsletters & Editions                                    */
/* -------------------------------------------------------------------------- */

interface Newsletter {
  id: string
  name: string
  createdAt: string
  editions: { id: string; campaignId?: string; title: string; templateName: string; createdAt: string }[]
}

const newsletterEditionTemplates = {
  Reminder: {
    subject: 'A quick reminder',
    content: '<p>Hi {{firstName}},</p><p>This is a reminder to review the update below.</p><p>[Add your reminder details here.]</p>',
  },
  'Helpful resources': {
    subject: 'Resources for you',
    content: '<p>Hi {{firstName}},</p><p>Here are a few resources we thought would be useful:</p><ul><li>[Add a resource and link]</li><li>[Add another resource and link]</li></ul>',
  },
  'Monthly recap': {
    subject: 'Your monthly recap',
    content: '<p>Hi {{firstName}},</p><p>Here is a recap of this month:</p><ul><li>[Add an update]</li><li>[Add another update]</li></ul>',
  },
  'Product announcement': {
    subject: 'An update from our team',
    content: '<p>Hi {{firstName}},</p><p>We have an update to share:</p><p>[Describe the announcement and what it means for your customers.]</p>',
  },
} as const

function campaignStatusLabel(status: unknown): string {
  const value = String(status ?? '').toLowerCase()
  if (value === 'sent' || value === 'completed') return 'Completed'
  if (value === 'scheduled') return 'Scheduled'
  if (value === 'sending') return 'Sending'
  if (value === 'paused') return 'Paused'
  if (value === 'cancelled') return 'Cancelled'
  if (value === 'archived') return 'Archived'
  if (value === 'draft') return 'Draft'
  return 'Linked campaign'
}

export function NewslettersPage() {
  const { toast } = useApp()
  const navigate = useNavigate()
  const settingsRes = useFetch<{ settings?: Record<string, any> }>('/api/settings')
  const campaignsRes = useFetch<{ data: Row[] }>('/api/resources/campaigns?limit=100&sort=created_at&dir=desc')
  const [newsletters, setNewsletters] = useState<Newsletter[]>([])
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editionOpen, setEditionOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState('Reminder')

  useEffect(() => {
    const s = settingsRes.data?.settings?.marketing_newsletters
    if (Array.isArray(s)) setNewsletters(s)
  }, [settingsRes.data])

  const saveAll = async (next: Newsletter[], reportError = true) => {
    try {
      await post('/api/settings', { marketing_newsletters: next })
      setNewsletters(next)
      return true
    } catch (error) {
      if (reportError) toast(error instanceof Error ? error.message : 'Could not save newsletter changes.', 'bad')
      return false
    }
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) {
      toast('Newsletter name is required.', 'bad')
      return
    }
    const created: Newsletter = {
      id: `nl_${Date.now()}`,
      name: newName.trim(),
      createdAt: new Date().toISOString(),
      editions: [],
    }
    if (!await saveAll([created, ...newsletters])) return
    setNewName('')
    setCreateOpen(false)
    setSelectedId(created.id)
    toast('Newsletter created.', 'good')
  }

  const activeNewsletter = newsletters.find((n) => n.id === selectedId) || null

  const createEdition = async () => {
    if (!activeNewsletter) return
    const template = newsletterEditionTemplates[selectedTemplate as keyof typeof newsletterEditionTemplates] ?? newsletterEditionTemplates.Reminder
    const editionNumber = activeNewsletter.editions.length + 1
    let campaign: { record?: Row }
    try {
      campaign = await post<{ record?: Row }>('/api/resources/campaigns', {
        name: `${activeNewsletter.name} — Edition #${editionNumber}`,
        channel: 'email',
        type: 'broadcast',
        category: 'Newsletter',
        sender: '',
        subject: template.subject,
        content: template.content,
        status: 'draft',
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not create the campaign draft.', 'bad')
      return
    }
    const campaignId = String(campaign.record?.id ?? '')
    if (!campaignId) {
      toast('The server did not return the campaign draft. The edition was not created.', 'bad')
      return
    }
    const ed = {
      id: `ed_${Date.now()}`,
      campaignId,
      title: `${activeNewsletter.name} — Edition #${editionNumber}`,
      templateName: selectedTemplate,
      createdAt: new Date().toISOString(),
    }
    const next = newsletters.map((n) =>
      n.id === activeNewsletter.id ? { ...n, editions: [ed, ...n.editions] } : n
    )
    const saved = await saveAll(next, false)
    setEditionOpen(false)
    navigate(`/marketing/campaigns/${campaignId}/wizard?step=1`)
    if (saved) toast('Newsletter edition linked to a campaign draft.', 'good')
    else toast('Campaign draft created, but its newsletter link did not save. The draft is available in Campaigns.', 'bad')
  }

  const filtered = newsletters

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold text-slate-900">
            {activeNewsletter ? activeNewsletter.name : 'Newsletters'}
          </h1>
          <p className="text-[12.5px] text-slate-500">Organize newsletter drafts and open each edition in the campaign workspace to set its audience and delivery.</p>
        </div>
        <div className="flex items-center gap-2">
          {activeNewsletter && (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="h-8.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 cursor-pointer"
            >
              All newsletters
            </button>
          )}
          <button
            type="button"
            onClick={() => (activeNewsletter ? setEditionOpen(true) : setCreateOpen(true))}
            className="h-8.5 rounded-md bg-sky-600 px-3.5 text-[12px] font-medium text-white hover:bg-sky-700 cursor-pointer"
          >
            {activeNewsletter ? '+ Create a new edition' : 'Create a newsletter'}
          </button>
        </div>
      </div>

      {activeNewsletter ? (
        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
          {activeNewsletter.editions.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <div className="text-[14px] font-semibold text-slate-800">No editions yet</div>
              <p className="text-[12.5px] text-slate-500">Choose an editable starting template to create a campaign draft.</p>
              <button
                type="button"
                onClick={() => setEditionOpen(true)}
                className="mt-2 rounded-md bg-sky-600 px-4 py-1.5 text-[12.5px] font-medium text-white cursor-pointer"
              >
                Create a new edition
              </button>
            </div>
          ) : (
            activeNewsletter.editions.map((ed) => {
              const campaign = campaignsRes.data?.data?.find((row) => row.id === ed.campaignId)
              return (
                <div key={ed.id} className="px-4 py-3 flex items-center justify-between gap-3 text-[13px]">
                  <div>
                    <div className="font-medium text-slate-900">{ed.title}</div>
                    <div className="text-[11.5px] text-slate-500">Template: {ed.templateName} · {new Date(ed.createdAt).toLocaleDateString()}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {ed.campaignId ? campaignStatusLabel(campaign?.status) : 'Unlinked legacy edition'}
                    </span>
                    {ed.campaignId ? (
                      <Link to={`/marketing/campaigns/${ed.campaignId}/wizard?step=1`} className="text-[12px] font-medium text-sky-700 hover:underline">Open campaign</Link>
                    ) : null}
                  </div>
                </div>
              )
            })
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-14 px-6 text-center space-y-3">
          <div className="text-[15px] font-semibold text-slate-900">This is your newsletters page</div>
          <p className="text-[12.5px] text-slate-500 max-w-md mx-auto">
            Create a newsletter series, then turn each edition into a campaign draft with an editable starting template.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-md bg-sky-600 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-sky-700 cursor-pointer"
          >
            Create a newsletter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedId(n.id)}
              className="rounded-lg border border-slate-200 bg-white p-4 text-left hover:border-sky-300 transition cursor-pointer"
            >
              <div className="text-[14px] font-semibold text-slate-900">{n.name}</div>
              <div className="text-[12px] text-slate-500 mt-1">{n.editions.length} editions</div>
            </button>
          ))}
        </div>
      )}

      {/* Page 29B: Name this newsletter modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Name this newsletter">
        <form onSubmit={handleCreate} className="space-y-4 text-[13px]">
          <p className="text-[12px] text-slate-500">Add a descriptive name so you can find it later.</p>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Monthly Product Digest"
            autoFocus
            className="w-full h-9 rounded-md border border-slate-300 px-3"
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={() => setCreateOpen(false)} className="h-8.5 rounded-md border border-slate-300 px-3.5 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="h-8.5 rounded-md bg-emerald-600 px-4 text-white font-medium hover:bg-emerald-700 cursor-pointer">
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Page 30A: Create a new edition template modal */}
      <Modal open={editionOpen} onClose={() => setEditionOpen(false)} title="Create a new edition">
        <div className="space-y-4 text-[13px]">
          <div className="grid grid-cols-2 gap-3">
            {['Reminder', 'Helpful resources', 'Monthly recap', 'Product announcement'].map((tpl) => (
              <button
                key={tpl}
                type="button"
                onClick={() => setSelectedTemplate(tpl)}
                className={cx(
                  'rounded-lg border p-4 text-left transition cursor-pointer',
                  selectedTemplate === tpl ? 'border-sky-600 bg-sky-50/60' : 'border-slate-200 hover:bg-slate-50'
                )}
              >
                <div className="font-semibold text-slate-900">{tpl}</div>
                <div className="text-[11.5px] text-slate-500 mt-1">Email template</div>
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={() => setEditionOpen(false)} className="h-8.5 rounded-md border border-slate-300 px-3.5 cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={() => void createEdition()} className="h-8.5 rounded-md bg-emerald-600 px-4 text-white font-medium hover:bg-emerald-700 cursor-pointer">
              Start from {selectedTemplate}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page 30B — My Leads Geographic Map                                         */
/* -------------------------------------------------------------------------- */

const CITY_COORDS: Record<string, { x: number; y: number; label: string }> = {
  'new york': { x: 280, y: 155, label: 'New York, US' },
  'san francisco': { x: 115, y: 165, label: 'San Francisco, US' },
  'chicago': { x: 235, y: 150, label: 'Chicago, US' },
  'austin': { x: 205, y: 195, label: 'Austin, US' },
  'london': { x: 470, y: 120, label: 'London, UK' },
  'bengaluru': { x: 660, y: 215, label: 'Bengaluru, IN' },
  'mumbai': { x: 645, y: 205, label: 'Mumbai, IN' },
  'singapore': { x: 720, y: 245, label: 'Singapore' },
  'sydney': { x: 800, y: 315, label: 'Sydney, AU' },
}

export function MyLeadsMapPage() {
  const { me, toast } = useApp()
  const navigate = useNavigate()
  const leadsRes = useFetch<{ data: Row[] }>('/api/resources/leads?limit=100')
  const [search, setSearch] = useState('')
  const [zoom, setZoom] = useState(1)
  const [selectedLead, setSelectedLead] = useState<Row | null>(null)

  const leads = leadsRes.data?.data ?? []
  const filtered = leads.filter((l) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      String(l.name ?? '').toLowerCase().includes(q) ||
      String(l.company_name ?? '').toLowerCase().includes(q) ||
      String(l.city ?? l.location ?? '').toLowerCase().includes(q)
    )
  })

  const currency = me?.currency || 'USD'
  const totalValue = filtered.reduce((sum, l) => sum + Number(l.value ?? 0), 0)
  const avgValue = filtered.length > 0 ? totalValue / filtered.length : 0
  const wonCount = filtered.filter((l) => String(l.status ?? '').toLowerCase() === 'won').length
  const lostCount = filtered.filter((l) => String(l.status ?? '').toLowerCase() === 'lost').length
  const winRate = wonCount + lostCount > 0 ? Math.round((wonCount / (wonCount + lostCount)) * 1000) / 10 : 0

  const mappedLeads = useMemo(() => {
    return filtered
      .map((l) => {
        const loc = String(l.city || l.location || l.country || '').trim().toLowerCase()
        const hit = Object.entries(CITY_COORDS).find(([k]) => loc.includes(k))
        return hit ? { lead: l, coord: hit[1] } : null
      })
      .filter(Boolean) as { lead: Row; coord: { x: number; y: number; label: string } }[]
  }, [filtered])

  const unlocatedCount = filtered.length - mappedLeads.length

  return (
    <div className="flex flex-col h-full min-h-[600px]">
      {/* Header & Metrics Bar */}
      <div className="border-b border-slate-200 bg-white px-5 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-semibold text-slate-900">My leads</h1>
            <p className="text-[12px] text-slate-500">Business deals with your companies and people</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/leads"
              className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <ListIcon size={13} />
              <span>View as list</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(window.location.href)
                toast('Lead map link copied.', 'good')
              }}
              className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Share2 size={13} />
              <span>Share</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads..."
              className="w-full h-8 rounded-md border border-slate-300 pl-8 pr-3 text-[12px]"
            />
          </div>
          <span className="text-[12px] text-slate-600">
            <strong>{filtered.length}</strong> leads found · {mappedLeads.length} geocoded · {unlocatedCount} without coordinates
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 text-[12px]">
          <div>
            <span className="text-[15px] font-semibold text-slate-900">{money(totalValue, currency)}</span>{' '}
            <span className="text-slate-500">Total value</span>
          </div>
          <div>
            <span className="text-[15px] font-semibold text-slate-900">{money(avgValue, currency)}</span>{' '}
            <span className="text-slate-500">Avg value</span>
          </div>
          <div>
            <span className="text-[15px] font-semibold text-slate-900">{filtered.length}</span>{' '}
            <span className="text-slate-500">Leads in scope</span>
          </div>
          <div>
            <span className="text-[15px] font-semibold text-slate-900">{winRate}%</span>{' '}
            <span className="text-slate-500">Win rate</span>
          </div>
        </div>
      </div>

      {/* Interactive Map Canvas */}
      <div className="relative flex-1 bg-[#B3E0F2] overflow-hidden min-h-[420px]">
        {/* Toolbar */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="rounded bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 shadow-xs border border-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            See the world
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, z + 0.3))}
            className="rounded bg-white p-1.5 text-slate-700 shadow-xs border border-slate-200 hover:bg-slate-50 cursor-pointer"
            aria-label="Zoom in"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, z - 0.3))}
            className="rounded bg-white p-1.5 text-slate-700 shadow-xs border border-slate-200 hover:bg-slate-50 cursor-pointer"
            aria-label="Zoom out"
          >
            <Minus size={14} />
          </button>
        </div>

        <svg
          viewBox="0 0 920 400"
          className="w-full h-full transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          {/* Simplified vector continents */}
          <path d="M80 90 L280 85 L310 175 L230 245 L165 235 L110 185 Z" fill="#EFE8BE" stroke="#C9C197" />
          <path d="M235 250 L315 265 L295 365 L245 350 Z" fill="#EFE8BE" stroke="#C9C197" />
          <path d="M430 85 L540 80 L555 150 L445 155 Z" fill="#EFE8BE" stroke="#C9C197" />
          <path d="M445 165 L545 170 L530 305 L465 290 Z" fill="#EFE8BE" stroke="#C9C197" />
          <path d="M550 85 L775 95 L790 220 L635 235 L560 175 Z" fill="#EFE8BE" stroke="#C9C197" />
          <path d="M745 275 L845 280 L835 345 L750 335 Z" fill="#EFE8BE" stroke="#C9C197" />

          {mappedLeads.map(({ lead, coord }) => (
            <g
              key={lead.id}
              onClick={() => setSelectedLead(lead)}
              className="cursor-pointer"
            >
              <circle cx={coord.x} cy={coord.y} r={8} fill="#EA580C" stroke="#FFFFFF" strokeWidth={2} />
              <text x={coord.x + 11} y={coord.y + 4} fontSize={10} fill="#1E293B" fontWeight="600">
                {String(lead.name || lead.company_name || 'Lead')}
              </text>
            </g>
          ))}
        </svg>

        {selectedLead && (
          <div className="absolute bottom-4 left-4 z-10 w-72 rounded-lg border border-slate-200 bg-white p-4 shadow-lg text-[12.5px] space-y-2">
            <div className="flex items-center justify-between">
              <strong className="text-slate-900 truncate">{selectedLead.name || selectedLead.company_name}</strong>
              <button type="button" onClick={() => setSelectedLead(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                ✕
              </button>
            </div>
            <div className="text-slate-500">{selectedLead.email || selectedLead.city || selectedLead.status}</div>
            <button
              type="button"
              onClick={() => navigate(`/leads/${selectedLead.id}`)}
              className="w-full rounded bg-sky-600 py-1.5 text-white font-medium hover:bg-sky-700 cursor-pointer"
            >
              Open lead detail →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
