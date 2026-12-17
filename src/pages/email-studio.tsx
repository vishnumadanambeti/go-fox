import { useEffect, useState, useMemo } from 'react'
import {
  BarChart2,
  Code2,
  Clock3,
  Copy,
  FileCode,
  FileText,
  Grid,
  Heart,
  HelpCircle,
  Layout,
  Layers,
  List,
  Mail,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react'
import { post, del, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { Button, ErrorState, Modal, cx } from '../components/ui'
import { EMAIL_PRESETS, type EmailPreset } from '../data/emailTemplates'
import { formatDateTime } from '../lib/format'
import { createEmptyDocument, isEmailDocument } from '../components/email-builder/document-model'
import { emailDocumentFromHtml } from '../components/email-builder/html-import'

/* ---------------------------------------------------------------- Tokens & Helpers */

const MARKETPLACE_CATEGORIES = [
  'All',
  'Newsletter',
  'Welcome',
  'Marketing',
  'Promotional',
  'Product Launch',
  'E-commerce',
  'SaaS',
  'Event',
  'Webinar',
  'Customer Engagement',
  'Sales',
  'Transactional',
  'HR',
] as const

type StudioTab = 'all' | 'recent' | 'mine' | 'favorites' | 'drafts' | 'marketplace'
type ViewLayout = 'grid' | 'table'

function PreviewFrame({ html, className, mobile = false }: { html: string; className?: string; mobile?: boolean }) {
  return (
    <iframe
      title="Email preview"
      sandbox=""
      srcDoc={html}
      className={cx('h-full w-full border-0 bg-white transition-all duration-200', className)}
      style={mobile ? { width: 375, maxWidth: '100%', margin: '0 auto', display: 'block', height: '100%' } : { width: '100%', height: '100%' }}
    />
  )
}

function TemplateThumb({ html }: { html: string }) {
  const document = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    html,body{margin:0;padding:0;background:#fff}
    body{padding:28px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#172B4D;font-size:15px;line-height:1.6}
    img{max-width:100%;height:auto}a{color:#F97316}
    table{max-width:100%}
  </style></head><body>${html || '<p style="color:#718096">No content yet</p>'}</body></html>`
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#F8FAFC]">
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        <div style={{ width: 640, height: 800, flexShrink: 0, transform: 'scale(0.38)', transformOrigin: 'top center' }}>
          <PreviewFrame html={document} />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white/90 to-transparent" />
    </div>
  )
}

function storedStringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : []
}

/* --------------------------------------------------------------- Skeleton Loaders */

function StudioSkeleton() {
  return (
    <div className="p-6 space-y-6 animate-pulse">
      <div className="h-28 rounded-xl bg-slate-200/70" />
      <div className="flex gap-3">
        <div className="h-10 w-64 rounded-lg bg-slate-200/70" />
        <div className="h-10 w-32 rounded-lg bg-slate-200/70" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-80 rounded-xl bg-slate-200/60" />
        ))}
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- Main Component */

export function EmailStudioPage() {
  const { toast, me } = useApp()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useFetch<{ data: Row[] }>('/api/resources/email_templates?limit=150')

  const [activeTab, setActiveTab] = useState<StudioTab>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [viewLayout, setViewLayout] = useState<ViewLayout>('grid')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'name'>('newest')

  // Modals
  const [preview, setPreview] = useState<{ name: string; html: string; subject?: string; plain?: string; slug?: string } | null>(null)
  const [previewMobile, setPreviewMobile] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [helpModalOpen, setHelpModalOpen] = useState(false)
  const [importHtmlContent, setImportHtmlContent] = useState('')
  const [importTemplateName, setImportTemplateName] = useState('')
  const [clearModalOpen, setClearModalOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  // Action states
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  // Preferences (favorites & recents stored per user)
  const [preferences, setPreferences] = useState<{ favorites: string[]; recent: string[] }>({
    favorites: [],
    recent: [],
  })

  const userId = me?.id ?? null
  const prefsKey = userId ? `gofox-email-studio-prefs:${userId}` : null

  useEffect(() => {
    if (!prefsKey) return
    try {
      const raw = window.localStorage.getItem(prefsKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        setPreferences({
          favorites: storedStringList(parsed.favorites),
          recent: storedStringList(parsed.recent),
        })
      }
    } catch {
      // fallback
    }
  }, [prefsKey])

  const savePreferences = (next: { favorites: string[]; recent: string[] }) => {
    setPreferences(next)
    if (!prefsKey) return
    try {
      window.localStorage.setItem(prefsKey, JSON.stringify(next))
    } catch {
      // fallback
    }
  }

  const toggleFavorite = (idOrSlug: string, isPreset = false) => {
    const key = isPreset ? `preset:${idOrSlug}` : `template:${idOrSlug}`
    const isFav = preferences.favorites.includes(key)
    const nextFavorites = isFav
      ? preferences.favorites.filter((f) => f !== key)
      : [key, ...preferences.favorites]
    savePreferences({ ...preferences, favorites: nextFavorites })
    toast(isFav ? 'Removed from favorites' : 'Added to favorites', 'good')
  }

  const addRecent = (idOrSlug: string, isPreset = false) => {
    const key = isPreset ? `preset:${idOrSlug}` : `template:${idOrSlug}`
    const nextRecent = [key, ...preferences.recent.filter((r) => r !== key)].slice(0, 40)
    savePreferences({ ...preferences, recent: nextRecent })
  }

  // Raw DB templates
  const rawRows = data?.data ?? []

  // Create blank template in builder
  const handleCreateBlank = async () => {
    setCreating(true)
    try {
      const result = await post<{ record?: Row }>('/api/resources/email_templates', {
        name: 'Untitled email',
        subject: 'Untitled email',
        html: '',
        builder: 'design',
        category: 'General',
        preview_text: '',
        plain_text: '',
        status: 'draft',
        body: '',
        document_json: JSON.stringify(createEmptyDocument()),
      })
      const record = (result as any)?.record
      if (record?.id) {
        addRecent(String(record.id))
        navigate(`/marketing/emails/${record.id}/edit`)
      } else {
        reload()
      }
    } catch (err: any) {
      toast(err?.message ?? 'Could not create template.', 'bad')
    } finally {
      setCreating(false)
    }
  }

  // Import custom HTML
  const handleImportHtml = async () => {
    if (!importHtmlContent.trim()) {
      toast('Please enter HTML content to import.', 'bad')
      return
    }

    setCreating(true)
    try {
      const name = importTemplateName.trim() || 'Imported HTML Template'
      const document = emailDocumentFromHtml(importHtmlContent)
      const result = await post<{ record?: Row }>('/api/resources/email_templates', {
        name,
        subject: name,
        html: importHtmlContent,
        body: importHtmlContent,
        builder: 'design',
        category: 'Marketing',
        preview_text: '',
        plain_text: importHtmlContent.replace(/<[^>]+>/g, ' ').slice(0, 160),
        status: 'draft',
        document_json: JSON.stringify(document),
      })
      const record = (result as any)?.record
      toast('Template imported successfully!', 'good')
      setImportModalOpen(false)
      setImportHtmlContent('')
      setImportTemplateName('')
      if (record?.id) {
        addRecent(String(record.id))
        navigate(`/marketing/emails/${record.id}/edit`)
      } else {
        reload()
      }
    } catch (err: any) {
      toast(err?.message ?? 'Could not import HTML template.', 'bad')
    } finally {
      setCreating(false)
    }
  }

  const clearWorkspaceTemplates = async () => {
    const ids = (data?.data ?? []).map((row) => String(row.id ?? '')).filter(Boolean)
    if (!ids.length) {
      setClearModalOpen(false)
      return
    }
    setClearing(true)
    try {
      await post('/api/resources/email_templates/bulk', { action: 'delete', ids })
      savePreferences({ favorites: [], recent: [] })
      toast(`${ids.length} workspace template${ids.length === 1 ? '' : 's'} removed.`, 'good')
      setClearModalOpen(false)
      reload()
    } catch (error: any) {
      toast(error?.message ?? 'Could not clear workspace templates.', 'bad')
    } finally {
      setClearing(false)
    }
  }

  // Use a preset from marketplace
  const handleUsePreset = async (preset: EmailPreset) => {
    setBusy(preset.slug)
    try {
      const result = await post<{ record?: Row; data?: Row }>('/api/resources/email_templates', {
        name: preset.name,
        category: preset.category,
        subject: preset.subject || preset.name || 'Untitled email',
        preview_text: preset.previewText || '',
        html: preset.html,
        body: preset.html,
        plain_text: preset.plain,
        builder: 'design',
        status: 'draft',
        document_json: JSON.stringify(emailDocumentFromHtml(preset.html)),
      })
      const record = (result as any)?.record ?? (result as any)?.data
      toast(`Created template from "${preset.name}"`, 'good')
      addRecent(preset.slug, true)
      if (record?.id) {
        addRecent(String(record.id))
        navigate(`/marketing/emails/${record.id}/edit`)
      } else {
        reload()
      }
    } catch (err: any) {
      toast(err?.message ?? 'Could not load preset template.', 'bad')
    } finally {
      setBusy(null)
    }
  }

  // Duplicate an existing template
  const handleDuplicate = async (row: Row) => {
    const id = String(row.id ?? '')
    if (!id) return
    setBusy(id)
    try {
      const html = String(row.html ?? row.body ?? '')
      let document = emailDocumentFromHtml(html)
      if (typeof row.document_json === 'string' && row.document_json.trim()) {
        try {
          const parsed = JSON.parse(row.document_json)
          if (isEmailDocument(parsed)) document = parsed
        } catch {
          // ignore
        }
      }
      const result = await post<{ record?: Row }>('/api/resources/email_templates', {
        name: `${String(row.name ?? 'Untitled')} (Copy)`,
        category: String(row.category ?? 'General'),
        subject: String(row.subject ?? ''),
        preview_text: String(row.preview_text ?? ''),
        html,
        body: html,
        plain_text: String(row.plain_text ?? ''),
        builder: 'design',
        status: 'draft',
        document_json: JSON.stringify(document),
      })
      const copy = (result as any)?.record
      toast('Template duplicated successfully.', 'good')
      if (copy?.id) {
        addRecent(String(copy.id))
        navigate(`/marketing/emails/${copy.id}/edit`)
      } else {
        reload()
      }
    } catch (err: any) {
      toast(err?.message ?? 'Could not duplicate template.', 'bad')
    } finally {
      setBusy(null)
    }
  }

  // Delete template
  const handleDelete = async (row: Row) => {
    const id = String(row.id ?? '')
    if (!id) return
    setBusy(id)
    try {
      await del(`/api/resources/email_templates/${id}`)
      toast('Template moved to trash.', 'good')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Could not delete template.', 'bad')
    } finally {
      setBusy(null)
    }
  }

  // Filter templates based on activeTab, category, and query
  const filteredTemplates = useMemo(() => {
    return rawRows.filter((r) => {
      const id = String(r.id ?? '')
      const name = String(r.name ?? '').toLowerCase()
      const cat = String(r.category ?? '').toLowerCase()
      const sub = String(r.subject ?? '').toLowerCase()
      const term = query.trim().toLowerCase()

      // Tab filtering
      if (activeTab === 'recent' && !preferences.recent.includes(`template:${id}`)) return false
      if (activeTab === 'favorites' && !preferences.favorites.includes(`template:${id}`)) return false
      if (activeTab === 'drafts' && String(r.status ?? '').toLowerCase() !== 'draft') return false

      // Category filtering
      if (selectedCategory !== 'All' && cat !== selectedCategory.toLowerCase()) return false

      // Query filtering
      if (term && !name.includes(term) && !cat.includes(term) && !sub.includes(term)) return false

      return true
    })
  }, [rawRows, activeTab, preferences, selectedCategory, query])

  // Filter marketplace presets
  const filteredPresets = useMemo(() => {
    return EMAIL_PRESETS.filter((p) => {
      const term = query.trim().toLowerCase()
      const cat = p.category.toLowerCase()
      const slugKey = `preset:${p.slug}`

      if (activeTab === 'favorites' && !preferences.favorites.includes(slugKey)) return false
      if (activeTab === 'recent' && !preferences.recent.includes(slugKey)) return false

      if (selectedCategory !== 'All') {
        const sel = selectedCategory.toLowerCase().replace(/[^a-z]/g, '')
        const c = cat.replace(/[^a-z]/g, '')
        if (!c.includes(sel) && !sel.includes(c)) return false
      }

      if (term) {
        const text = `${p.name} ${p.category} ${p.subject} ${p.description}`.toLowerCase()
        if (!text.includes(term)) return false
      }

      return true
    }).sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'popular') return (b.tier === 'premium' ? 1 : 0) - (a.tier === 'premium' ? 1 : 0)
      return 0
    })
  }, [selectedCategory, query, activeTab, preferences, sortBy])

  // Tab counts
  const recentCount = preferences.recent.length
  const favoritesCount = preferences.favorites.length
  const draftsCount = rawRows.filter((r) => String(r.status ?? '').toLowerCase() === 'draft').length

  if (loading) return <StudioSkeleton />
  if (error) return <ErrorState message={error.message} onRetry={reload} />

  return (
    <div className="gx-nutshell-workspace flex h-full min-h-0 flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* ---------------------------------------------------------------- SCREEN 1: STICKY TOP BAR */}
      <header className="foxy-banner sticky top-0 z-30 flex h-16 items-center justify-between gap-5 border-b border-orange-100/80 px-6 shadow-[0_1px_3px_rgba(20,45,78,0.04)]">
        {/* Left: Branding & Studio Title */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-xs">
            <Mail size={17} />
          </div>
          <div>
            <h1 className="font-display text-[19px] font-bold tracking-tight text-[#0F172A]">Email Studio</h1>
            <p className="text-[12px] text-[#64748B]">Marketing <span className="px-1 text-[#94A3B8]">/</span> Templates</p>
          </div>
        </div>

        {/* Center: Global Search with Cmd+K */}
        <div className="relative hidden w-72 md:block lg:w-[420px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#718096]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates, subjects, or categories"
            className="h-10 w-full rounded-xl border border-[#EAEAE7] bg-[#F5F5F3] pl-9 pr-3 text-[13px] text-[#213343] placeholder:text-[#718096] transition focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/15"
          />
        </div>

        {/* Right: Actions & Primary Create */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setImportModalOpen(true)}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#EAEAE7] bg-white px-3.5 text-[13px] font-medium text-[#213343] transition hover:border-[#F97316]/50 hover:bg-[#F5F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25"
            title="Import custom HTML email"
          >
            <Upload size={15} className="text-[#777777]" />
            <span className="hidden sm:inline">Import HTML</span>
          </button>

          <Link
            to="/marketing/email-analytics"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-[#EAEAE7] bg-white px-3.5 text-[12.5px] font-semibold text-[#213343] transition hover:border-[#F97316] hover:text-[#F97316]"
            title="View Email Analytics Dashboard"
          >
            <BarChart2 size={15} />
            <span>Analytics</span>
          </Link>

          <button
            onClick={() => setHelpModalOpen(true)}
            className="flex size-10 items-center justify-center rounded-xl border border-[#EAEAE7] bg-white text-[#777777] transition hover:bg-[#F5F5F3] hover:text-[#213343] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25"
            title="Help & Shortcuts"
          >
            <HelpCircle size={16} />
          </button>

          <button
            onClick={() => void handleCreateBlank()}
            disabled={creating}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#F97316] px-4 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <Plus size={16} />
            <span>Create email</span>
          </button>
        </div>
      </header>

      {/* ---------------------------------------------------------------- HERO STRIP: 3 ACTION TILES */}
      <div className="border-b border-[#EAEAE7] bg-white px-6 py-4">
        <div className="mb-3 flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-[18px] font-semibold tracking-tight text-[#171717]">Create an email</h2>
            <p className="text-[13px] text-[#777777]">
              Build reusable email designs from scratch or import your own HTML.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {rawRows.length > 0 ? (
              <button
                onClick={() => setClearModalOpen(true)}
                className="flex h-9 items-center gap-2 rounded-xl border border-rose-200 bg-white px-3 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-50"
                title="Remove every workspace template"
              >
                <Trash2 size={14} />
                Clear all
              </button>
            ) : null}
            <button
              onClick={() => reload()}
              className="flex size-9 items-center justify-center rounded-xl border border-[#EAEAE7] text-[#777777] transition hover:bg-[#F5F5F3] hover:text-[#213343] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25"
              title="Refresh templates"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Tile 1: Start from scratch */}
          <button
            type="button"
            onClick={() => void handleCreateBlank()}
            disabled={creating}
            className="group flex items-start gap-3 rounded-xl border border-[#EAEAE7] bg-white p-3.5 text-left transition hover:border-[#F97316]/60 hover:bg-[#F8FAFF] hover:shadow-[0_3px_10px_rgba(20,45,78,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25 disabled:opacity-50"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-[#F97316]">
              <Layout size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] font-semibold text-[#171717] group-hover:text-[#F97316]">Start from scratch</h3>
                <span className="rounded bg-[#EEF4FF] px-1.5 py-0.5 text-[10px] font-medium text-[#F97316]">Visual editor</span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-[#777777]">
                Build with reusable content blocks and responsive previews.
              </p>
            </div>
          </button>

          {/* Tile 2: Reusable workspace */}
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="group flex items-start gap-3 rounded-xl border border-[#EAEAE7] bg-white p-3.5 text-left transition hover:border-[#F97316]/60 hover:bg-[#F8FAFF] hover:shadow-[0_3px_10px_rgba(20,45,78,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[#EAF7F6] text-[#F97316]">
              <Layers size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] font-semibold text-[#171717] group-hover:text-[#F97316]">Your email designs</h3>
                <span className="rounded bg-[#EAF7F6] px-1.5 py-0.5 text-[10px] font-medium text-[#267F7D]">Workspace</span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-[#777777]">
                Open drafts, edit designs, and publish them for Campaign Studio.
              </p>
            </div>
          </button>

          {/* Tile 3: Import HTML */}
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="group flex items-start gap-3 rounded-xl border border-[#EAEAE7] bg-white p-3.5 text-left transition hover:border-[#F97316]/60 hover:bg-[#F8FAFF] hover:shadow-[0_3px_10px_rgba(20,45,78,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[#F0F3F8] text-[#777777]">
              <Code2 size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] font-semibold text-[#171717] group-hover:text-[#F97316]">Import HTML</h3>
                <span className="rounded bg-[#F0F3F8] px-1.5 py-0.5 text-[10px] font-medium text-[#777777]">Custom code</span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-[#777777]">
                Preserve your markup in a custom HTML block and edit the source as needed.
              </p>
            </div>
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[224px] shrink-0 flex-col border-r border-[#EAEAE7] bg-white lg:flex">
          <div className="border-b border-[#EAEAE7] px-5 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#718096]">Email workspace</p>
            <p className="mt-1 text-[12px] leading-5 text-[#777777]">Manage your email content</p>
          </div>
          <nav aria-label="Email Studio navigation" className="flex-1 space-y-1 px-3 py-4">
            {[
              { id: 'all', label: 'Workspace templates', count: rawRows.length, Icon: Layout },
              { id: 'recent', label: 'Recently edited', count: recentCount, Icon: Clock3 },
              { id: 'favorites', label: 'Favorites', count: favoritesCount, Icon: Heart },
              { id: 'drafts', label: 'Drafts', count: draftsCount, Icon: FileText },
            ].map(({ id, label, count, Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(id as StudioTab)}
                  className={cx(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/25',
                    active
                      ? 'bg-[#EEF4FF] font-semibold text-[#F97316]'
                      : 'text-[#777777] hover:bg-[#F5F5F3] hover:text-[#213343]'
                  )}
                >
                  <Icon size={16} className={active ? 'text-[#F97316]' : 'text-[#718096]'} />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <span
                    className={cx(
                      'rounded-full px-2 py-0.5 text-[10px] tabular-nums',
                      active ? 'bg-white text-[#F97316]' : 'bg-[#F0F3F8] text-[#718096]'
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </nav>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {/* ---------------------------------------------------------------- TABS & TOOLBAR */}
      <div className="border-b border-[#EAEAE7] bg-white px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Main Studio Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-2 lg:hidden">
            {[
              { id: 'all', label: 'All Templates', count: rawRows.length },
              { id: 'recent', label: 'Recent', count: recentCount },
              { id: 'favorites', label: 'Favorites', count: favoritesCount },
              { id: 'drafts', label: 'Drafts', count: draftsCount },
            ].map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as StudioTab)}
                  className={cx(
                    'flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-[12.5px] font-medium transition',
                    active
                      ? 'bg-blue-50/80 text-[#F97316] font-semibold'
                      : 'text-[#718096] hover:bg-[#F7F9FC] hover:text-[#172B4D]'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cx(
                      'rounded-full px-1.5 py-0.2 text-[10.5px]',
                      active ? 'bg-[#F97316] text-white' : 'bg-[#E5EAF1] text-[#718096]'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Right Controls: Sort & Layout Toggle */}
          <div className="flex items-center gap-3 py-2">
            {activeTab === 'marketplace' && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#718096]">
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="rounded-[6px] border border-[#E5EAF1] bg-[#FFFFFF] px-2 py-1 text-[11.5px] text-[#172B4D] focus:border-[#F97316] focus:outline-none"
                >
                  <option value="newest">Newest</option>
                  <option value="popular">Premium first</option>
                  <option value="name">A–Z</option>
                </select>
              </div>
            )}

            <div className="flex items-center rounded-[6px] border border-[#E5EAF1] bg-[#F7F9FC] p-0.5">
              <button
                onClick={() => setViewLayout('grid')}
                className={cx(
                  'rounded-[4px] p-1.5 text-[#718096] transition',
                  viewLayout === 'grid' && 'bg-[#FFFFFF] text-[#F97316] shadow-xs'
                )}
                title="Grid view"
              >
                <Grid size={13} />
              </button>
              <button
                onClick={() => setViewLayout('table')}
                className={cx(
                  'rounded-[4px] p-1.5 text-[#718096] transition',
                  viewLayout === 'table' && 'bg-[#FFFFFF] text-[#F97316] shadow-xs'
                )}
                title="Table view"
              >
                <List size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Categories Rail Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 border-t border-[#E5EAF1]/70 no-scrollbar">
          <span className="text-[11px] font-semibold text-[#718096] uppercase tracking-wider mr-1">Category:</span>
          {MARKETPLACE_CATEGORIES.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase()
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cx(
                  'rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition whitespace-nowrap',
                  active
                    ? 'bg-[#171717] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] border border-[#E5EAF1] text-[#718096] hover:border-[#F97316] hover:text-[#F97316]'
                )}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* ---------------------------------------------------------------- MAIN CONTENT CANVAS */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-7">
        {/* VIEW A: MARKETPLACE */}
        {activeTab === 'marketplace' ? (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-[#171717]">
                  {selectedCategory === 'All' ? 'All Marketplace Templates' : `${selectedCategory} Templates`}
                </h3>
                <p className="text-[11.5px] text-[#718096]">
                  Showing {filteredPresets.length} curated templates. Click any card to preview or customize.
                </p>
              </div>
            </div>

            {filteredPresets.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#E5EAF1] bg-[#FFFFFF] p-12 text-center">
                <Mail size={32} className="text-[#718096]/60 mb-2" />
                <h4 className="text-[14px] font-semibold text-[#171717]">No templates found</h4>
                <p className="text-[12px] text-[#718096] mt-1">Try selecting a different category or clearing search terms.</p>
                <button
                  onClick={() => { setSelectedCategory('All'); setQuery('') }}
                  className="mt-3 text-[12px] font-medium text-[#F97316] hover:underline"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredPresets.map((preset) => {
                  const isFav = preferences.favorites.includes(`preset:${preset.slug}`)
                  return (
                    <div
                      key={preset.slug}
                      className="group relative flex flex-col overflow-hidden rounded-[10px] border border-[#E5EAF1] bg-[#FFFFFF] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(20,45,78,0.08)]"
                    >
                      {/* 4:5 Email Thumbnail Stage */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#E5EAF1] bg-[#F8FAFC]">
                        <TemplateThumb html={preset.html} />

                        {/* Favorite Button */}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); toggleFavorite(preset.slug, true) }}
                          className="absolute right-2.5 top-2.5 z-10 flex size-7 items-center justify-center rounded-full bg-white/90 text-[#718096] shadow-sm hover:text-rose-500 hover:bg-white transition"
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Heart size={14} className={isFav ? 'fill-rose-500 text-rose-500' : ''} />
                        </button>

                        {/* Category Chip */}
                        <span className="absolute left-2.5 top-2.5 z-10 rounded-[4px] border border-[#E5EAF1] bg-white/95 px-2 py-0.5 text-[10px] font-medium text-[#171717] shadow-2xs">
                          {preset.category}
                        </span>

                        {/* Hover Overlay with Action Buttons */}
                        <div className="absolute inset-0 z-20 flex items-center justify-center gap-2 bg-[#171717]/40 opacity-0 group-hover:opacity-100 transition-all duration-150 backdrop-blur-[1px]">
                          <button
                            type="button"
                            onClick={() => setPreview({ name: preset.name, html: preset.html, subject: preset.subject, plain: preset.plain, slug: preset.slug })}
                            className="rounded-[6px] bg-[#FFFFFF] px-3 py-1.5 text-[11.5px] font-medium text-[#172B4D] shadow-sm hover:bg-[#F7F9FC] transition"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUsePreset(preset)}
                            disabled={busy === preset.slug}
                            className="rounded-[6px] bg-[#F97316] px-3.5 py-1.5 text-[11.5px] font-medium text-[#FFFFFF] shadow-sm hover:bg-[#EA580C] transition disabled:opacity-50"
                          >
                            {busy === preset.slug ? 'Loading...' : 'Use Template'}
                          </button>
                        </div>
                      </div>

                      {/* Card Details */}
                      <div className="flex flex-1 flex-col justify-between p-3.5">
                        <div>
                          <h4 className="text-[13px] font-semibold text-[#171717] truncate" title={preset.name}>
                            {preset.name}
                          </h4>
                          <p className="text-[11px] text-[#718096] line-clamp-1 mt-0.5">
                            {preset.subject || preset.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-[#E5EAF1]/70 pt-2 text-[11px]">
                          <span className="text-[#718096]">Responsive 640px</span>
                          <button
                            type="button"
                            onClick={() => void handleUsePreset(preset)}
                            className="font-medium text-[#F97316] hover:underline"
                          >
                            Customize →
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          /* VIEW B: USER WORKSPACE TEMPLATES (GRID OR TABLE) */
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-[#171717]">
                  {activeTab === 'recent' ? 'Recently Opened Templates' : activeTab === 'favorites' ? 'Favorite Templates' : activeTab === 'drafts' ? 'Draft Templates' : 'All Workspace Templates'}
                </h3>
                <p className="text-[11.5px] text-[#718096]">
                  {filteredTemplates.length} templates in your workspace.
                </p>
              </div>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#E5EAF1] bg-[#FFFFFF] p-12 text-center">
                <Mail size={36} className="text-[#718096]/50 mb-3" />
                <h4 className="text-[14.5px] font-semibold text-[#171717]">No templates yet</h4>
                <p className="mt-1 max-w-sm text-[13px] text-[#777777]">
                  Start with a blank visual canvas, then publish it for use in campaigns.
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => void handleCreateBlank()}
                    className="rounded-[6px] bg-[#F97316] px-3.5 py-1.5 text-[12px] font-medium text-white shadow-sm hover:bg-[#EA580C]"
                  >
                    Start from scratch
                  </button>
                </div>
              </div>
            ) : viewLayout === 'grid' ? (
              /* GRID VIEW */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredTemplates.map((row) => {
                  const id = String(row.id ?? '')
                  const html = String(row.html ?? row.body ?? '')
                  const isFav = preferences.favorites.includes(`template:${id}`)
                  const isDraft = String(row.status || '').toLowerCase() === 'draft'

                  return (
                    <div
                      key={id}
                      className="group relative flex flex-col overflow-hidden rounded-[10px] border border-[#E5EAF1] bg-[#FFFFFF] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(20,45,78,0.08)]"
                    >
                      {/* 4:5 Thumbnail Stage */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#E5EAF1] bg-[#F8FAFC]">
                        <TemplateThumb html={html} />

                        {/* Favorite Button */}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); toggleFavorite(id, false) }}
                          className="absolute right-2.5 top-2.5 z-10 flex size-7 items-center justify-center rounded-full bg-white/90 text-[#718096] shadow-sm hover:text-rose-500 hover:bg-white transition"
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Heart size={14} className={isFav ? 'fill-rose-500 text-rose-500' : ''} />
                        </button>

                        {/* Status Badge */}
                        <span
                          className={cx(
                            'absolute left-2.5 top-2.5 z-10 rounded-[4px] px-2 py-0.5 text-[10px] font-medium shadow-2xs',
                            isDraft
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          )}
                        >
                          {isDraft ? 'Draft' : 'Published'}
                        </span>

                        {/* Hover Overlay */}
                        <div className="absolute inset-0 z-20 flex items-center justify-center gap-2 bg-[#171717]/40 opacity-0 group-hover:opacity-100 transition-all duration-150 backdrop-blur-[1px]">
                          <button
                            type="button"
                            onClick={() => setPreview({ name: String(row.name ?? 'Template'), html, subject: String(row.subject ?? '') })}
                            className="rounded-[6px] bg-[#FFFFFF] px-3 py-1.5 text-[11.5px] font-medium text-[#172B4D] shadow-sm hover:bg-[#F7F9FC] transition"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addRecent(id)
                              navigate(`/marketing/emails/${id}/edit`)
                            }}
                            className="rounded-[6px] bg-[#F97316] px-3.5 py-1.5 text-[11.5px] font-medium text-[#FFFFFF] shadow-sm hover:bg-[#EA580C] transition"
                          >
                            Edit
                          </button>
                        </div>
                      </div>

                      {/* Card Meta */}
                      <div className="flex flex-1 flex-col justify-between p-3.5">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <h4
                              onClick={() => {
                                addRecent(id)
                                navigate(`/marketing/emails/${id}/edit`)
                              }}
                              className="text-[13px] font-semibold text-[#171717] hover:text-[#F97316] cursor-pointer truncate"
                              title={String(row.name ?? '')}
                            >
                              {String(row.name ?? 'Untitled email')}
                            </h4>
                            <span className="rounded bg-[#F7F9FC] border border-[#E5EAF1] px-1.5 py-0.5 text-[10px] text-[#718096] shrink-0">
                              {String(row.category ?? 'General')}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#718096] line-clamp-1 mt-0.5">
                            {String(row.subject || 'No subject line set')}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-[#E5EAF1]/70 pt-2 text-[11px] text-[#718096]">
                          <span>{formatDateTime(row.updated_at || row.created_at || new Date().toISOString()).split(' ')[0]}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(row)}
                              disabled={busy === id}
                              className="font-medium text-[#718096] hover:text-[#171717] transition"
                              title="Duplicate"
                            >
                              <Copy size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(row)}
                              disabled={busy === id}
                              className="font-medium text-[#718096] hover:text-rose-600 transition"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* TABLE VIEW */
              <div className="overflow-hidden rounded-[10px] border border-[#E5EAF1] bg-[#FFFFFF] shadow-xs">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="border-b border-[#E5EAF1] bg-[#F7F9FC] text-[11px] font-semibold text-[#718096] uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Template Name</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Updated</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {filteredTemplates.map((row) => {
                      const id = String(row.id ?? '')
                      const isDraft = String(row.status || '').toLowerCase() === 'draft'
                      return (
                        <tr key={id} className="hover:bg-blue-50/20 transition">
                          <td className="px-4 py-3 font-semibold text-[#171717]">
                            <div
                              onClick={() => {
                                addRecent(id)
                                navigate(`/marketing/emails/${id}/edit`)
                              }}
                              className="cursor-pointer hover:text-[#F97316]"
                            >
                              {String(row.name ?? 'Untitled')}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#718096]">
                            <span className="rounded bg-[#F7F9FC] border border-[#E5EAF1] px-2 py-0.5 text-[11px]">
                              {String(row.category ?? 'General')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#718096] truncate max-w-xs">
                            {String(row.subject || '—')}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cx(
                                'rounded px-2 py-0.5 text-[11px] font-medium',
                                isDraft
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              )}
                            >
                              {isDraft ? 'Draft' : 'Published'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#718096] text-[11.5px]">
                            {formatDateTime(row.updated_at || row.created_at || new Date().toISOString()).split(' ')[0]}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  addRecent(id)
                                  navigate(`/marketing/emails/${id}/edit`)
                                }}
                                className="rounded-[6px] bg-[#F97316] px-3 py-1 text-[11.5px] font-medium text-white hover:bg-[#EA580C] transition"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => void handleDuplicate(row)}
                                className="p-1 text-[#718096] hover:text-[#171717] transition"
                                title="Duplicate"
                              >
                                <Copy size={13} />
                              </button>
                              <button
                                onClick={() => void handleDelete(row)}
                                className="p-1 text-[#718096] hover:text-rose-600 transition"
                                title="Delete"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
        </div>
      </div>

      {/* ---------------------------------------------------------------- PREVIEW MODAL */}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.name ?? 'Template Preview'}
        wide
        footer={
          <div className="flex w-full items-center justify-between">
            {/* Desktop vs Mobile Toggle */}
            <div className="flex items-center rounded-[6px] border border-[#E5EAF1] bg-[#F7F9FC] p-0.5">
              <button
                onClick={() => setPreviewMobile(false)}
                className={cx(
                  'flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[11.5px] font-medium text-[#718096] transition',
                  !previewMobile && 'bg-white text-[#F97316] shadow-xs'
                )}
              >
                <Monitor size={13} />
                <span>Desktop (640px)</span>
              </button>
              <button
                onClick={() => setPreviewMobile(true)}
                className={cx(
                  'flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[11.5px] font-medium text-[#718096] transition',
                  previewMobile && 'bg-white text-[#F97316] shadow-xs'
                )}
              >
                <Smartphone size={13} />
                <span>Mobile (375px)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPreview(null)}>
                Close
              </Button>
              {preview?.slug && (
                <button
                  onClick={() => {
                    const preset = EMAIL_PRESETS.find((p) => p.slug === preview.slug)
                    if (preset) {
                      setPreview(null)
                      void handleUsePreset(preset)
                    }
                  }}
                  className="rounded-[6px] bg-[#F97316] px-4 py-1.5 text-[12px] font-medium text-white shadow-sm hover:bg-[#EA580C] transition"
                >
                  Use this template
                </button>
              )}
            </div>
          </div>
        }
      >
        {preview ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-[8px] border border-[#E5EAF1] bg-[#F7F9FC] px-3.5 py-2 text-[12px]">
              <div>
                <span className="text-[#718096]">Subject:</span>{' '}
                <span className="font-medium text-[#171717]">{preview.subject || '—'}</span>
              </div>
              <span className="text-[11px] text-[#718096]">
                {previewMobile ? 'Viewport: 375px' : 'Viewport: 640px'}
              </span>
            </div>
            <div
              className="mx-auto overflow-hidden rounded-[10px] border border-[#E5EAF1] bg-white shadow-inner transition-all duration-200"
              style={{
                width: previewMobile ? '375px' : '100%',
                maxWidth: '100%',
                height: 520,
              }}
            >
              {preview.html ? (
                <PreviewFrame html={preview.html} mobile={previewMobile} />
              ) : (
                <pre className="h-full overflow-auto whitespace-pre-wrap p-4 font-sans text-[12.5px] text-[#172B4D]">
                  {preview.plain || 'No content available'}
                </pre>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* ---------------------------------------------------------------- IMPORT HTML MODAL */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Custom HTML Template"
        footer={
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setImportModalOpen(false)}>
              Cancel
            </Button>
            <button
              onClick={() => void handleImportHtml()}
              disabled={creating || !importHtmlContent.trim()}
              className="rounded-[6px] bg-[#F97316] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#EA580C] transition disabled:opacity-50"
            >
              {creating ? 'Importing...' : 'Import into Visual Builder'}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-[#171717] mb-1">Template Name</label>
            <input
              value={importTemplateName}
              onChange={(e) => setImportTemplateName(e.target.value)}
              placeholder="e.g. Q4 Executive Product Announcement"
              className="w-full rounded-[6px] border border-[#E5EAF1] bg-white px-3 py-1.5 text-[12.5px] text-[#172B4D] focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[12px] font-semibold text-[#171717]">HTML Code</label>
              <label className="cursor-pointer text-[11.5px] font-medium text-[#F97316] hover:underline flex items-center gap-1">
                <FileCode size={13} />
                <span>Upload .html file</span>
                <input
                  type="file"
                  accept=".html,.htm"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onload = (ev) => {
                        const content = ev.target?.result as string
                        if (content) {
                          setImportHtmlContent(content)
                          if (!importTemplateName) {
                            setImportTemplateName(file.name.replace(/\.[^.]+$/, ''))
                          }
                        }
                      }
                      reader.readAsText(file)
                    }
                  }}
                />
              </label>
            </div>
            <textarea
              value={importHtmlContent}
              onChange={(e) => setImportHtmlContent(e.target.value)}
              placeholder="Paste raw responsive email HTML here (e.g. <table>...</table>)..."
              rows={12}
              className="w-full rounded-[6px] border border-[#E5EAF1] bg-[#0F172A] p-3 font-mono text-[11.5px] leading-relaxed text-[#F8FAFC] focus:border-[#F97316] focus:outline-none"
            />
          </div>
          <p className="text-[12px] text-[#777777]">
            Imported markup is preserved as a Custom HTML block. Edit the source in HTML mode; newly created visual blocks remain individually editable.
          </p>
        </div>
      </Modal>

      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="Clear workspace email templates?"
        footer={
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setClearModalOpen(false)}>Cancel</Button>
            <Button size="sm" variant="danger" loading={clearing} onClick={() => void clearWorkspaceTemplates()}>
              <Trash2 size={13} /> Clear {rawRows.length} templates
            </Button>
          </div>
        }
      >
        <p className="text-[12.5px] leading-relaxed text-muted">
          This permanently removes every email template created in this workspace, including drafts and published designs. Templates already saved in campaigns may still retain their copied content.
        </p>
      </Modal>

      {/* ---------------------------------------------------------------- HELP & SHORTCUTS MODAL */}
      <Modal
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Email Studio Help & Shortcuts"
        footer={<Button size="sm" onClick={() => setHelpModalOpen(false)}>Got it</Button>}
      >
        <div className="space-y-4 text-[12.5px] text-[#172B4D]">
          <div>
            <h4 className="font-semibold text-[#171717] mb-1">Keyboard Shortcuts</h4>
            <div className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="flex items-center justify-between border-b border-[#E5EAF1] py-1">
                <span>Save Template</span>
                <kbd className="rounded border border-[#E5EAF1] bg-[#F7F9FC] px-1.5 py-0.5">⌘S</kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5EAF1] py-1">
                <span>Undo</span>
                <kbd className="rounded border border-[#E5EAF1] bg-[#F7F9FC] px-1.5 py-0.5">⌘Z</kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5EAF1] py-1">
                <span>Redo</span>
                <kbd className="rounded border border-[#E5EAF1] bg-[#F7F9FC] px-1.5 py-0.5">⌘⇧Z</kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5EAF1] py-1">
                <span>Duplicate Block</span>
                <kbd className="rounded border border-[#E5EAF1] bg-[#F7F9FC] px-1.5 py-0.5">⌘D</kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5EAF1] py-1">
                <span>Delete Block</span>
                <kbd className="rounded border border-[#E5EAF1] bg-[#F7F9FC] px-1.5 py-0.5">Delete</kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5EAF1] py-1">
                <span>Global Search</span>
                <kbd className="rounded border border-[#E5EAF1] bg-[#F7F9FC] px-1.5 py-0.5">⌘K</kbd>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-[#171717] mb-1">Supported Personalization Tags</h4>
            <p className="text-[11.5px] text-[#718096] mb-2">
              Merge tags automatically populate with recipient contact data upon campaign dispatch:
            </p>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
              <span className="rounded bg-blue-50 border border-blue-100 text-[#F97316] px-2 py-0.5">{"{{firstName}}"}</span>
              <span className="rounded bg-blue-50 border border-blue-100 text-[#F97316] px-2 py-0.5">{"{{lastName}}"}</span>
              <span className="rounded bg-blue-50 border border-blue-100 text-[#F97316] px-2 py-0.5">{"{{email}}"}</span>
              <span className="rounded bg-blue-50 border border-blue-100 text-[#F97316] px-2 py-0.5">{"{{company}}"}</span>
              <span className="rounded bg-blue-50 border border-blue-100 text-[#F97316] px-2 py-0.5">{"{{deal_name}}"}</span>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export const EMAIL_STUDIO_PRESETS = EMAIL_PRESETS
