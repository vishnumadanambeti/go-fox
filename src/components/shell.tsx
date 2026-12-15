import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  Clock,
  BookOpen,
  Building2,
  Calendar,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleUser,
  ClipboardList,
  CreditCard,
  FileInput,
  FileSignature,
  FileText,
  Folder,
  Gauge,
  GitBranch,
  Globe,
  Handshake,
  Headphones,
  Headset,
  HelpCircle,
  Home,
  Inbox,
  Layers,
  LayoutDashboard,
  List,
  ListChecks,
  ListFilter,
  LogOut,
  Mail,
  Maximize2,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Mic,
  MicOff,
  Moon,
  PanelLeftClose,
  PanelsTopLeft,
  Package,
  Phone,
  PieChart,
  Pin,
  PinOff,
  Plug,
  Plus,
  Receipt,
  ReceiptText,
  Search,
  Send,
  Settings,
  Share2,
  SlidersHorizontal,
  Star,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Ticket,
  Timer,
  Trash2,
  UserCog,
  Users,
  Volume2,
  Wallet,
  Workflow,
  X,
  Zap,
} from 'lucide-react'
import { Link, useNavigate, usePath } from '../lib/router'
import { useApp, useFetch, type Me } from '../lib/app-context'
import { get, patch, post, query, type Row } from '../lib/api'
import { initials, timeAgo, titleCase } from '../lib/format'
import { LANGUAGES } from '../lib/i18n'
import { Avatar, Badge, Card, Dropdown, IconButton, MenuItem, Modal, StatusBadge, cx } from './ui'
import { RecordFormDrawer } from './resource'
import { CopilotMessageView } from './copilot-view'

type NavItem = { label: string; to: string; icon: ReactNode; badge?: string }
type NavGroup = { title: string; icon: ReactNode; items: NavItem[] }

const NAV: NavGroup[] = [
  {
    title: 'Workspace',
    icon: <LayoutDashboard size={18} />,
    items: [
      { label: 'Home', to: '/app', icon: <LayoutDashboard size={18} /> },
      { label: 'Companies', to: '/companies', icon: <Building2 size={18} /> },
      { label: 'Leads', to: '/leads', icon: <Target size={18} /> },
      { label: 'Contacts', to: '/contacts', icon: <Users size={18} /> },
      { label: 'Lists', to: '/lists', icon: <ListFilter size={18} /> },
    ],
  },
  {
    title: 'Marketing',
    icon: <Megaphone size={18} />,
    items: [
      { label: 'Dashboard', to: '/marketing', icon: <Gauge size={18} /> },
      { label: 'Forms', to: '/marketing/forms', icon: <FileInput size={18} /> },
      { label: 'Landing Pages', to: '/marketing/landing-pages', icon: <PanelsTopLeft size={18} /> },
      { label: 'Email Templates', to: '/marketing/emails', icon: <Mail size={18} /> },
      { label: 'Campaigns', to: '/marketing/campaigns', icon: <Send size={18} /> },
      { label: 'Email Sequences', to: '/marketing/sequences', icon: <Workflow size={18} /> },
      { label: 'WhatsApp', to: '/marketing/whatsapp', icon: <MessageCircle size={18} /> },
      { label: 'Social Media Posts', to: '/marketing/social', icon: <Share2 size={18} /> },
      { label: 'Social Media Ads', to: '/marketing/ads', icon: <Megaphone size={18} /> },
      { label: 'Content Hub', to: '/marketing/content', icon: <FileText size={18} /> },
      { label: 'Automations', to: '/marketing/automations', icon: <Zap size={18} /> },
      { label: 'Workflows', to: '/marketing/workflows', icon: <GitBranch size={18} /> },
      { label: 'Web Analytics', to: '/marketing/analytics', icon: <ChartNoAxesCombined size={18} /> },
      { label: 'Activities', to: '/marketing/activities', icon: <Activity size={18} /> },
      { label: 'Files Repository', to: '/files', icon: <Folder size={18} /> },
      { label: 'Trash', to: '/trash', icon: <Trash2 size={18} /> },
    ],
  },
  {
    title: 'Sales',
    icon: <Handshake size={18} />,
    items: [
      { label: 'Dashboard', to: '/sales', icon: <Gauge size={18} /> },
      { label: 'Deals', to: '/sales/deals', icon: <Handshake size={18} /> },
      { label: 'Tasks', to: '/sales/tasks', icon: <ListChecks size={18} /> },
      { label: 'Calendar', to: '/sales/calendar', icon: <CalendarDays size={18} /> },
      { label: 'Inbox', to: '/sales/inbox', icon: <Inbox size={18} /> },
      { label: 'Automations', to: '/sales/automations', icon: <Zap size={18} /> },
      { label: 'Proposals', to: '/sales/proposals', icon: <FileText size={18} /> },
      { label: 'Quotes', to: '/sales/quotes', icon: <Receipt size={18} /> },
      { label: 'Invoices', to: '/sales/invoices', icon: <ReceiptText size={18} /> },
      { label: 'Products', to: '/sales/products', icon: <Package size={18} /> },
      { label: 'Files Repository', to: '/files', icon: <Folder size={18} /> },
    ],
  },
  {
    title: 'Support',
    icon: <Headset size={18} />,
    items: [
      { label: 'Dashboard', to: '/support', icon: <Gauge size={18} /> },
      { label: 'Tickets', to: '/support/tickets', icon: <Ticket size={18} /> },
      { label: 'Automations', to: '/support/automations', icon: <Zap size={18} /> },
      { label: 'Live Chat', to: '/support/live-chat', icon: <MessagesSquare size={18} /> },
      { label: 'Knowledge Base', to: '/support/kb', icon: <BookOpen size={18} /> },
      { label: 'Activities', to: '/support/activities', icon: <Activity size={18} /> },
      { label: 'SLA Policies', to: '/support/sla', icon: <Clock size={18} /> },
    ],
  },
  {
    title: 'Reports',
    icon: <ClipboardList size={18} />,
    items: [
      { label: 'Sales Reports', to: '/reports', icon: <ClipboardList size={18} /> },
      { label: 'Marketing Reports', to: '/marketing/email-analytics', icon: <ChartNoAxesCombined size={18} /> },
      { label: 'Support Reports', to: '/support/reports', icon: <BarChart3 size={18} /> },
    ],
  },
]

function getNavGroupForPath(path: string): string {
  if (path === '/reports' || path === '/marketing/email-analytics' || path === '/support/reports') return 'Reports'
  if (path.startsWith('/support')) return 'Support'
  if (path.startsWith('/sales')) return 'Sales'
  if (path.startsWith('/marketing') || path.startsWith('/landing-editor') || path === '/trash') return 'Marketing'
  return 'Workspace'
}

function isNavItemActive(path: string, to: string): boolean {
  if (to === '/' || to === '/marketing' || to === '/sales' || to === '/support') return path === to
  return path === to || path.startsWith(`${to}/`)
}

export function entityHref(type: string | null | undefined, id: string | null | undefined): string | null {
  if (!type) return null
  const map: Record<string, string> = {
    company: '/companies',
    contact: '/contacts',
    lead: '/leads',
    deal: '/sales/deals',
    ticket: '/support/tickets',
    campaign: '/marketing/campaigns',
    workflow: '/marketing/workflows',
    form: '/marketing/forms',
    landing_page: '/marketing/landing-pages',
    task: '/sales/tasks',
    sequence: '/marketing/sequences',
    document: '/sales/quotes',
    file: '/files',
  }
  const base = map[type]
  if (!base) return null
  const detail = ['company', 'contact', 'lead', 'deal', 'ticket', 'campaign', 'workflow', 'form', 'landing_page', 'sequence']
  if (id && detail.includes(type)) {
    if (type === 'document') return base
    return `${base}/${id}`
  }
  return base
}

export function AppShell({ children }: { children: ReactNode }) {
  const { me } = useApp()
  const path = usePath()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pinned, setPinned] = useState(() => localStorage.getItem('gofox:sidebar_pinned') !== 'false')
  const [hovered, setHovered] = useState(false)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const mainRef = useRef<HTMLElement>(null)

  const isExpanded = pinned || hovered

  useEffect(() => {
    setMobileOpen(false)
    if (mainRef.current) mainRef.current.scrollTop = 0
  }, [path])

  if (!me) return null

  const handleMouseEnter = () => {
    if (pinned) return
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = setTimeout(() => {
      setHovered(true)
    }, 60)
  }

  const handleMouseLeave = () => {
    if (pinned) return
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = setTimeout(() => {
      setHovered(false)
    }, 180)
  }

  const togglePin = () => {
    const nextPinned = !pinned
    setPinned(nextPinned)
    if (nextPinned) setHovered(false)
    localStorage.setItem('gofox:sidebar_pinned', nextPinned ? 'true' : 'false')
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      {/* Desktop Krea-Inspired Dual Sidebar: Primary Icon Rail + Secondary Navigation */}
      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={cx(
          'gx-sidebar hidden shrink-0 flex-col md:flex transition-all duration-200 border-r border-line relative z-40',
          pinned ? 'w-[264px]' : 'w-[56px]'
        )}
      >
        <div
          className={cx(
            'absolute inset-y-0 left-0 border-r border-line transition-all duration-200 ease-in-out flex flex-col',
            isExpanded ? (pinned ? 'w-[264px] shadow-none' : 'w-[264px] shadow-2xl') : 'w-[56px] shadow-none'
          )}
        >
          <SidebarContent
            expanded={isExpanded}
            pinned={pinned}
            onTogglePin={togglePin}
            onCollapse={() => {
              setPinned(false)
              setHovered(false)
              localStorage.setItem('gofox:sidebar_pinned', 'false')
            }}
          />
        </div>
      </aside>

      {mobileOpen ? (
        <>
          <div className="gx-scrim md:hidden" onClick={() => setMobileOpen(false)} />
          <aside className="gx-sidebar fixed inset-y-0 left-0 z-[61] flex w-[268px] max-w-[88vw] flex-col md:hidden shadow-2xl border-r border-line bg-surface">
            <SidebarContent
              expanded={true}
              pinned={true}
              onCollapse={() => setMobileOpen(false)}
              mobile
            />
          </aside>
        </>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main
          ref={mainRef}
          className={cx(
            'flex min-h-0 flex-1 flex-col gx-scroll gx-fade overflow-y-auto overflow-x-hidden pb-[68px] md:pb-6',
            path.startsWith('/contacts') ? 'p-0' : 'p-3 sm:p-5 lg:p-6'
          )}
        >
          {children}
        </main>
        <MobileTabs onMore={() => setMobileOpen(true)} />
      </div>
    </div>
  )
}

/** Thumb-reach navigation for phones and narrow panels. */
function MobileTabs({ onMore }: { onMore: () => void }) {
  const path = usePath()
  const tabs = [
    { label: 'Home', to: '/', icon: <Home size={18} /> },
    { label: 'Contacts', to: '/contacts', icon: <Users size={18} /> },
    { label: 'Deals', to: '/sales/deals', icon: <Handshake size={18} /> },
    { label: 'Inbox', to: '/sales/inbox', icon: <Inbox size={18} /> },
    { label: 'Tickets', to: '/support/tickets', icon: <Ticket size={18} /> },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      {tabs.map((tab) => {
        const active = tab.to === '/' ? path === '/' : path.startsWith(tab.to)
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={cx('flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px]', active ? 'text-accent' : 'text-muted')}
          >
            <span className={cx('flex size-7 items-center justify-center rounded-lg', active && 'bg-accent-soft')}>{tab.icon}</span>
            {tab.label}
          </Link>
        )
      })}
      <button className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] text-muted" onClick={onMore}>
        <span className="flex size-7 items-center justify-center rounded-lg">
          <Menu size={18} />
        </span>
        More
      </button>
    </nav>
  )
}

function SidebarContent({
  expanded,
  pinned = true,
  onTogglePin,
  onCollapse,
  mobile = false,
}: {
  expanded: boolean
  pinned?: boolean
  onTogglePin?: () => void
  onCollapse: () => void
  mobile?: boolean
}) {
  const { me, dark, toggleTheme, unread } = useApp()
  const path = usePath()
  const navigate = useNavigate()
  const activeGroup = getNavGroupForPath(path)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => ({
    Workspace: true,
    Marketing: activeGroup === 'Marketing',
    Sales: activeGroup === 'Sales',
    Support: activeGroup === 'Support',
    Reports: activeGroup === 'Reports',
  }))

  useEffect(() => {
    setOpenSections((prev) => ({ ...prev, [activeGroup]: true }))
  }, [activeGroup])

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  const railModules = [
    { title: 'Workspace', to: '/app', icon: <LayoutDashboard size={18} /> },
    { title: 'Marketing', to: '/marketing', icon: <Megaphone size={18} /> },
    { title: 'Sales', to: '/sales', icon: <Handshake size={18} /> },
    { title: 'Support', to: '/support', icon: <Headset size={18} /> },
    { title: 'Reports', to: '/reports', icon: <ClipboardList size={18} /> },
  ]

  const badgeCountForRoute = (to: string): number => {
    if (to === '/sales/inbox' && unread > 0) return unread
    return 0
  }

  return (
    <div className="flex h-full w-full select-none overflow-hidden">
      {/* Primary Icon Rail */}
      <div
        className="flex h-full w-[56px] shrink-0 flex-col items-center justify-between border-r border-line py-3 transition-colors duration-200"
        style={{ backgroundColor: 'var(--color-sidebar)' }}
      >
        <div className="flex w-full flex-col items-center gap-2">
          <Link
            to="/app"
            className="flex size-9 items-center justify-center rounded-xl bg-white/95 p-1 shadow-xs border border-black/10 transition-transform duration-150 hover:scale-105"
            aria-label="GoFox CRM"
            title="GoFox CRM"
          >
            <img src="/brand/gofox-fox-icon.png" alt="GoFox CRM" className="size-full object-contain" />
          </Link>

          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              className={cx(
                'flex size-8 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer',
                pinned ? 'text-ink bg-[var(--color-nav-active)]' : 'text-faint hover:bg-[var(--color-hover)] hover:text-ink'
              )}
              title={pinned ? 'Collapse sidebar' : 'Pin sidebar open'}
              aria-label={pinned ? 'Collapse sidebar' : 'Pin sidebar open'}
            >
              <PanelLeftClose size={16} />
            </button>
          )}

          <div className="my-1 h-px w-6 bg-line" />

          <nav className="flex flex-col items-center gap-1.5" aria-label="Module Navigation">
            {railModules.map((mod) => {
              const isActive = activeGroup === mod.title
              return (
                <button
                  key={mod.title}
                  type="button"
                  onClick={() => {
                    setOpenSections((prev) => ({ ...prev, [mod.title]: true }))
                    navigate(mod.to)
                  }}
                  title={mod.title}
                  aria-label={mod.title}
                  className={cx(
                    'group relative flex size-9 items-center justify-center rounded-xl transition-all duration-150 cursor-pointer',
                    isActive
                      ? 'bg-[var(--color-nav-active)] text-ink'
                      : 'text-faint hover:bg-[var(--color-hover)] hover:text-ink'
                  )}
                >
                  {mod.icon}
                  {!expanded && (
                    <span className="pointer-events-none absolute left-full ml-2 hidden whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink shadow-lg md:group-hover:inline-block z-50 transition-opacity duration-150">
                      {mod.title}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <Link
            to="/settings/themes"
            className={cx(
              'flex size-8 items-center justify-center rounded-lg transition-colors duration-150',
              path.startsWith('/settings')
                ? 'bg-[var(--color-nav-active)] text-ink'
                : 'text-faint hover:bg-[var(--color-hover)] hover:text-ink'
            )}
            title="Themes & Settings"
          >
            <Settings size={16} />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex size-8 items-center justify-center rounded-lg text-faint hover:bg-[var(--color-hover)] hover:text-ink transition-colors duration-150 cursor-pointer"
            title={dark ? 'Switch to Light Theme' : 'Switch to Black Theme'}
            aria-label="Toggle theme"
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <Link
            to="/settings/profile"
            className="flex size-8 items-center justify-center rounded-full border border-line bg-[var(--color-nav-active)] text-ink transition hover:border-muted"
            title={`${me?.name} (${me?.role})`}
          >
            <Avatar name={me?.name} hue={me?.avatar_hue} size={28} src={me?.avatar_url || me?.photo_url} />
          </Link>
        </div>
      </div>

      {/* Secondary Navigation Panel */}
      {expanded && (
        <div
          className="flex h-full min-w-0 flex-1 flex-col transition-all duration-200"
          style={{ backgroundColor: 'var(--color-sidebar-2)' }}
        >
          <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-line px-3.5">
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold tracking-tight text-ink">
                {me?.org_name || 'GoFox CRM'}
              </div>
              <div className="truncate text-[11px] text-faint">
                {me?.subscription_tier ? `${titleCase(me.subscription_tier)} Workspace` : 'Enterprise CRM'}
              </div>
            </div>
            {mobile && (
              <button
                type="button"
                onClick={onCollapse}
                className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-[var(--color-hover)] hover:text-ink"
                aria-label="Close navigation"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto gx-scroll px-2.5 py-3 space-y-2">
            {NAV.map((group, idx) => {
              const isWorkspace = group.title === 'Workspace'
              const isOpen = isWorkspace ? true : (openSections[group.title] ?? false)
              return (
                <div key={group.title} className={cx(idx > 0 && 'pt-2 border-t border-line')}>
                  {isWorkspace ? (
                    <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                      Workspace
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSection(group.title)}
                      className="flex w-full items-center justify-between px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-faint hover:text-ink transition-colors duration-150 cursor-pointer"
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        size={13}
                        className={cx('transition-transform duration-200', isOpen && 'rotate-180')}
                      />
                    </button>
                  )}

                  {isOpen && (
                    <div className="mt-1 space-y-0.5 gx-fade">
                      {group.items.map((navItem) => {
                        const active = isNavItemActive(path, navItem.to)
                        const badgeCount = badgeCountForRoute(navItem.to)
                        return (
                          <Link
                            key={`${group.title}-${navItem.to}-${navItem.label}`}
                            to={navItem.to}
                            data-active={active ? 'true' : undefined}
                            aria-current={active ? 'page' : undefined}
                            className={cx(
                              'group flex h-8.5 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-all duration-150',
                              active
                                ? 'bg-[var(--color-nav-active)] font-medium text-ink'
                                : 'text-muted hover:bg-[var(--color-hover)] hover:text-ink'
                            )}
                          >
                            <span
                              className={cx(
                                'shrink-0 transition-colors duration-150',
                                active ? 'text-accent' : 'text-faint group-hover:text-ink'
                              )}
                            >
                              {navItem.icon}
                            </span>
                            <span className="truncate flex-1">{navItem.label}</span>
                            {badgeCount > 0 ? (
                              <span className="rounded-full bg-accent px-1.5 py-0.2 text-[10px] font-semibold text-white">
                                {badgeCount}
                              </span>
                            ) : active ? (
                              <span className="size-1.5 rounded-full bg-accent shrink-0" />
                            ) : null}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="shrink-0 border-t border-line px-3 py-2.5">
            <Link
              to="/settings/themes"
              className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[12.5px] text-muted hover:bg-[var(--color-hover)] hover:text-ink transition-colors duration-150"
            >
              <Settings size={16} className="text-faint shrink-0" />
              <span className="truncate">Themes &amp; Settings</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { me, meta, dark, toggleTheme, notifications, unread, markRead, logout, toast, locale, updateLocale, displayScale, zoomIn, zoomOut, resetZoom } = useApp()
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [dialOpen, setDialOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [referOpen, setReferOpen] = useState(false)
  const [quickEntity, setQuickEntity] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState('Sep 1 – Nov 30, 2026')

  useEffect(() => {
    const handler = () => setDialOpen(true)
    window.addEventListener('gofox:dial', handler)
    return () => window.removeEventListener('gofox:dial', handler)
  }, [])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault()
        setAiOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const teamUsers = useMemo(() => {
    return (meta?.users ?? []).slice(0, 3)
  }, [meta?.users])

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[58px] shrink-0 items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <IconButton label="Open navigation" className="md:hidden" onClick={onMenu}>
            <Menu size={18} />
          </IconButton>

          <Link to="/app" className="flex shrink-0 items-center gap-2 md:hidden" aria-label="GoFox CRM home">
            <span className="flex size-8 items-center justify-center rounded-xl bg-white/95 p-1 shadow-xs border border-black/10">
              <img src="/brand/gofox-fox-icon.png" alt="GoFox CRM" className="size-full object-contain" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-ink sm:inline">GoFox</span>
          </Link>

          {/* Clean Global Search Pill */}
          <button
            className="group flex h-9 w-48 sm:w-64 md:w-80 lg:w-96 items-center justify-between gap-2 rounded-lg border border-[var(--color-input-border)] bg-[var(--color-input)] px-3 text-left text-[12.5px] text-muted transition hover:border-muted"
            onClick={() => setSearchOpen(true)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Search size={14} className="text-faint group-hover:text-ink transition-colors shrink-0" />
              <span className="truncate text-faint">Search insights, contacts, deals…</span>
            </div>
            <span className="flex items-center justify-center rounded bg-surface px-1.5 py-0.5 text-[10px] font-medium text-faint border border-line shrink-0">
              ⌘K
            </span>
          </button>
        </div>

        {/* Streamlined Right Toolbar Controls (Uncluttered, No Overlapping) */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Notifications Bell */}
          <Dropdown
            align="right"
            trigger={({ toggle }) => (
              <button
                onClick={() => {
                  toggle()
                  if (unread > 0) void markRead()
                }}
                className="relative flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:border-accent hover:text-accent cursor-pointer"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={15} />
                {unread > 0 ? (
                  <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-accent text-[9.5px] font-bold text-white shadow-sm">
                    {unread > 9 ? '9+' : unread}
                  </span>
                ) : null}
              </button>
            )}
          >
            {(close) => (
              <div className="w-80 p-2">
                <div className="flex items-center justify-between border-b border-line px-2 pb-2">
                  <span className="text-[12px] font-bold text-ink">Notifications</span>
                  {notifications.length > 0 ? (
                    <button
                      onClick={() => {
                        void markRead()
                        close()
                      }}
                      className="text-[11px] font-medium text-accent hover:underline"
                    >
                      Mark all as read
                    </button>
                  ) : null}
                </div>
                <div className="mt-2 max-h-64 overflow-y-auto gx-scroll space-y-1">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-[12px] text-muted">No new notifications.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          close()
                          const href = entityHref(n.entity_type, n.entity_id)
                          if (href) navigate(href)
                        }}
                        className="rounded-lg p-2 text-[12px] hover:bg-surface-2 transition-colors cursor-pointer"
                      >
                        <div className="font-semibold text-ink">{n.title || n.message}</div>
                        <div className="text-[10.5px] text-muted mt-0.5">{timeAgo(n.created_at)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </Dropdown>

          {/* Round Accent Quick Create Button */}
          <Dropdown
            align="right"
            trigger={({ toggle }) => (
              <button
                onClick={toggle}
                className="flex size-8.5 items-center justify-center rounded-lg bg-accent text-white transition-all hover:bg-[var(--color-accent-hover)] active:scale-95 cursor-pointer"
                title="Quick Create"
                aria-label="Quick Create"
              >
                <Plus size={16} strokeWidth={2.5} />
              </button>
            )}
          >
            {(close) => (
              <div className="w-[210px] py-1">
                <div className="px-3 py-1.5 text-[10.5px] font-bold text-faint uppercase tracking-wider">Quick Create</div>
                <MenuItem
                  onClick={() => {
                    close()
                    setQuickEntity('contacts')
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>New Contact</span>
                    <Plus size={13} className="text-accent" />
                  </div>
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    close()
                    setQuickEntity('deals')
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>New Deal</span>
                    <Plus size={13} className="text-accent" />
                  </div>
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    close()
                    setQuickEntity('tasks')
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>New Task</span>
                    <Plus size={13} className="text-accent" />
                  </div>
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    close()
                    navigate('/reports')
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>View Reports</span>
                    <ChevronRight size={13} className="text-muted" />
                  </div>
                </MenuItem>
              </div>
            )}
          </Dropdown>

          {/* User Profile Menu */}
          <Dropdown
            align="right"
            trigger={({ toggle }) => (
              <button
                onClick={toggle}
                className="flex items-center gap-1.5 rounded-full p-0.5 hover:ring-2 hover:ring-accent/40 transition"
                aria-label="User menu"
              >
                <Avatar name={me?.name} hue={me?.avatar_hue} size={32} src={me?.avatar_url || me?.photo_url} />
              </button>
            )}
          >
            {(close) => (
              <div className="w-60 py-1">
                <div className="border-b border-line px-3.5 py-2.5 bg-surface-2/40">
                  <div className="font-bold text-[13px] text-ink">{me?.name}</div>
                  <div className="text-[11px] text-muted truncate">{me?.email}</div>
                  <div className="mt-1 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent capitalize">
                    {me?.role}
                  </div>
                </div>
                <div className="py-1 border-b border-line/60">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted px-3 py-1">Workspaces & Portals</div>
                  {(me?.role === 'owner' || me?.role === 'platform_admin') && (
                    <MenuItem
                      onClick={() => {
                        close()
                        navigate('/platform')
                      }}
                    >
                      <ShieldCheck size={14} className="text-purple-600" /> Super Admin Platform
                    </MenuItem>
                  )}
                  <MenuItem
                    onClick={() => {
                      close()
                      navigate('/membership-plans')
                    }}
                  >
                    <CreditCard size={14} className="text-emerald-600" /> Membership & Plans
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      close()
                      window.open('/welcome', '_blank')
                    }}
                  >
                    <Globe size={14} className="text-orange-500" /> Public Website ↗
                  </MenuItem>
                </div>
                <div className="py-1 border-b border-line/60">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted px-3 py-1">Preferences & Tools</div>
                  <MenuItem
                    onClick={() => {
                      void toggleTheme()
                    }}
                  >
                    {dark ? <Sun size={14} className="text-amber-500" /> : <Moon size={14} className="text-indigo-500" />}
                    <span>{dark ? 'Light Mode' : 'Dark Mode'}</span>
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      setDialOpen(true)
                      close()
                    }}
                  >
                    <Phone size={14} className="text-emerald-500" /> Dial Pad
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      if (document.fullscreenElement) void document.exitFullscreen()
                      else void document.documentElement.requestFullscreen?.()
                      close()
                    }}
                  >
                    <Maximize2 size={14} className="text-blue-500" /> Fullscreen
                  </MenuItem>
                </div>
                <div className="py-1 border-b border-line/60">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted px-3 py-1">Settings</div>
                  <MenuItem
                    onClick={() => {
                      close()
                      navigate('/settings/profile')
                    }}
                  >
                    <CircleUser size={14} /> Profile Settings
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      close()
                      navigate('/settings/account')
                    }}
                  >
                    <UserCog size={14} /> Account & Team
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      close()
                      navigate('/settings/themes')
                    }}
                  >
                    <Sparkles size={14} /> Theme Gallery
                  </MenuItem>
                </div>
                <div className="py-1">
                  <MenuItem
                    onClick={async () => {
                      close()
                      await logout()
                      navigate('/login', { replace: true })
                    }}
                    tone="danger"
                  >
                    <LogOut size={14} /> Sign out
                  </MenuItem>
                </div>
              </div>
            )}
          </Dropdown>
        </div>
      </header>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <RecordFormDrawer
        entity={quickEntity ?? 'contacts'}
        open={Boolean(quickEntity)}
        record={null}
        onClose={() => setQuickEntity(null)}
        onSaved={() => setQuickEntity(null)}
      />
      <AIPanel open={aiOpen} onClose={() => setAiOpen(false)} onQuickDeal={() => setQuickEntity('deals')} />
      <DialPad open={dialOpen} onClose={() => setDialOpen(false)} />

      {/* Refer & Earn Modal */}
      <Modal open={referOpen} onClose={() => setReferOpen(false)} title="Refer & Earn">
        <div className="space-y-3 text-[13px]">
          <p className="text-muted">
            Share GoFox with your network. When a new customer subscribes using your referral link, you receive a 20% ongoing partner commission.
          </p>
          <div className="rounded-lg border border-line bg-surface-2 p-3">
            <div className="text-[11px] font-semibold text-[#98a2b3] uppercase tracking-wider mb-1">Your Referral Link</div>
            <div className="flex items-center justify-between gap-2 bg-surface p-2 rounded border border-line text-[12px] font-mono select-all">
              <span>https://gofox.io/ref/{me?.id ?? 'partner'}</span>
              <button
                className="text-accent text-[11px] font-medium hover:underline shrink-0"
                onClick={() => {
                  navigator.clipboard?.writeText(`https://gofox.io/ref/${me?.id ?? 'partner'}`)
                  toast('Referral link copied to clipboard.', 'good')
                }}
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Help and shortcuts">
        <div className="space-y-3 text-[13px]">
          <p className="text-muted">
            GoFox CRM stores everything in your workspace database. Lists, drawers, detail pages, and automations all operate through the authenticated tenant API.
          </p>
          <div>
            <div className="mb-1 text-[12px] font-semibold text-ink">Keyboard Shortcuts</div>
            <ul className="space-y-1 text-[12.5px] text-muted">
              <li className="flex justify-between">
                <span>Global search</span>
                <span className="gx-kbd">⌘K / Ctrl K</span>
              </li>
              <li className="flex justify-between">
                <span>Close a drawer or dialog</span>
                <span className="gx-kbd">Esc</span>
              </li>
            </ul>
          </div>
          <div>
            <div className="mb-1 text-[12px] font-semibold text-ink">Integrations & Connections</div>
            <p className="text-[12.5px] text-muted">
              Configure your mailboxes, Meta Ads, WhatsApp, payment gateways, and social channels under Settings &gt; Connected Apps.
            </p>
          </div>
        </div>
      </Modal>
    </>
  )
}

/* ------------------------------------------------------------ global search & command palette */
function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState('')
  const [debounced, setDebounced] = useState('')
  const [category, setCategory] = useState<'all' | 'crm' | 'sales' | 'marketing' | 'support'>('all')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('gofox.recentSearches') ?? '[]')
    } catch {
      return []
    }
  })
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (open) {
      setTerm('')
      setDebounced('')
      setCategory('all')
      setActiveIndex(0)
      window.setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(term), 180)
    return () => window.clearTimeout(timer)
  }, [term])

  const { data, loading } = useFetch<{ groups: { type: string; href: string; items: Row[] }[] }>(
    open && debounced.length >= 2 ? `/api/search${query({ q: debounced })}` : null,
  )

  const rawGroups = data?.groups ?? []

  const filteredGroups = useMemo(() => {
    if (category === 'all') return rawGroups
    if (category === 'crm') return rawGroups.filter((g) => ['companies', 'contacts', 'leads'].includes(g.type))
    if (category === 'sales') return rawGroups.filter((g) => ['deals', 'tasks', 'documents'].includes(g.type))
    if (category === 'marketing') return rawGroups.filter((g) => ['campaigns', 'workflows', 'emails'].includes(g.type))
    if (category === 'support') return rawGroups.filter((g) => ['tickets'].includes(g.type))
    return rawGroups
  }, [rawGroups, category])

  const flatResults = useMemo(() => filteredGroups.flatMap((g) => g.items.map((item) => ({ group: g, item }))), [filteredGroups])

  useEffect(() => {
    setActiveIndex(0)
  }, [debounced, category])

  const saveRecent = (q: string) => {
    const trimmed = q.trim()
    if (trimmed.length < 2) return
    const next = [trimmed, ...recent.filter((r) => r !== trimmed)].slice(0, 8)
    setRecent(next)
    try {
      localStorage.setItem('gofox.recentSearches', JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const clearRecent = () => {
    setRecent([])
    try {
      localStorage.removeItem('gofox.recentSearches')
    } catch {
      /* ignore */
    }
  }

  const openResult = (group: { type: string; href: string; items: Row[] }, item: Row) => {
    saveRecent(debounced || term)
    onClose()
    const listOnly = ['activities', 'documents'].includes(group.type)
    navigate(listOnly ? group.href : `${group.href}/${item.id}`)
  }

  const QUICK_COMMANDS = [
    { label: 'Create New Lead', path: '/leads', icon: Target, category: 'Sales' },
    { label: 'Create New Contact', path: '/contacts', icon: Users, category: 'CRM' },
    { label: 'Create New Deal', path: '/sales/deals', icon: Handshake, category: 'Sales' },
    { label: 'Build Email Campaign', path: '/marketing/campaigns/new', icon: Megaphone, category: 'Marketing' },
    { label: 'Create Visual Workflow', path: '/marketing/workflows', icon: Workflow, category: 'Automations' },
    { label: 'Theme Gallery & Appearance', path: '/settings/themes', icon: Sparkles, category: 'Personalization' },
    { label: 'Language & Regional Settings', path: '/settings/language', icon: Globe, category: 'Personalization' },
    { label: 'Compliance & Enterprise GRC (SOC 2, GDPR, CCPA)', path: '/settings/compliance', icon: ShieldAlert, category: 'Administration' },
  ]

  if (!open) return null
  return (
    <div className="gx-scrim" onClick={onClose}>
      <div
        className="gx-card mx-auto mt-[7vh] w-[min(650px,calc(100vw-28px))] overflow-hidden p-0 shadow-[var(--shadow-pop)] border border-line bg-surface"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Global search and command palette"
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-3 bg-surface">
          <Search size={17} className="text-accent shrink-0" />
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-faint font-medium text-ink"
            placeholder="Search contacts, deals, campaigns, workflows, settings..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onClose()
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((i) => Math.min(i + 1, flatResults.length - 1))
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((i) => Math.max(i - 1, 0))
              }
              if (event.key === 'Enter' && flatResults.length > 0) {
                const r = flatResults[activeIndex] ?? flatResults[0]
                openResult(r.group, r.item)
              }
            }}
          />
          <button className="gx-kbd text-[10.5px]" onClick={onClose}>
            Esc
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1 border-b border-line bg-surface-2 px-3 py-1.5 overflow-x-auto gx-scroll">
          {(
            [
              ['all', 'All Categories'],
              ['crm', 'CRM & Contacts'],
              ['sales', 'Deals & Tasks'],
              ['marketing', 'Marketing & Flows'],
              ['support', 'Support Tickets'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setCategory(val)}
              className={cx(
                'rounded-md px-2.5 py-1 text-[11px] font-semibold transition shrink-0',
                category === val
                  ? 'bg-surface text-accent shadow-xs'
                  : 'text-muted hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Results / Suggestions Area */}
        <div className="max-h-[55vh] overflow-y-auto gx-scroll p-2.5">
          {debounced.length < 2 ? (
            <div>
              {/* Quick Navigation Commands */}
              <div className="mb-3">
                <div className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-faint">
                  Quick Actions & Navigation
                </div>
                <div className="grid gap-1 sm:grid-cols-2 mt-1">
                  {QUICK_COMMANDS.map((cmd) => {
                    const Icon = cmd.icon
                    return (
                      <button
                        key={cmd.label}
                        onClick={() => {
                          onClose()
                          navigate(cmd.path)
                        }}
                        className="flex items-center gap-2 rounded-lg border border-line/60 bg-surface p-2 text-left hover:border-accent/40 hover:bg-surface-2 transition group"
                      >
                        <span className="flex size-7 items-center justify-center rounded-md bg-accent-soft text-accent group-hover:scale-105 transition">
                          <Icon size={14} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-bold text-ink truncate group-hover:text-accent transition">
                            {cmd.label}
                          </div>
                          <div className="text-[10px] text-muted">{cmd.category}</div>
                        </div>
                        <ChevronRight size={12} className="text-faint group-hover:text-accent transition" />
                      </button>
                    )
                  })}
                </div>
              </div>

              {recent.length > 0 ? (
                <div className="pt-2 border-t border-line/60">
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-faint">Recent searches</span>
                    <button onClick={clearRecent} className="text-[10.5px] text-muted hover:text-danger">
                      Clear history
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1 px-1">
                    {recent.map((r) => (
                      <button
                        key={r}
                        className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11.5px] text-muted hover:border-accent hover:text-accent transition"
                        onClick={() => setTerm(r)}
                      >
                        <Clock size={11} className="text-faint" />
                        <span>{r}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : loading ? (
            <div className="py-8 text-center text-[12.5px] text-muted">
              <span className="animate-pulse">Searching enterprise CRM database…</span>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-muted">
              No matching records found for "{debounced}". Try searching by full name, domain or deal ID.
            </div>
          ) : (
            filteredGroups.map((group) => (
              <div key={group.type} className="mb-2">
                <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-faint flex items-center justify-between">
                  <span>{group.type}</span>
                  <span className="text-[9.5px] font-normal font-mono">{group.items.length} records</span>
                </div>
                <div className="space-y-0.5 mt-0.5">
                  {group.items.map((item) => {
                    const flatIdx = flatResults.findIndex((r) => r.group === group && r.item.id === item.id)
                    const active = flatIdx === activeIndex
                    return (
                      <button
                        key={item.id}
                        className={cx(
                          'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition',
                          active
                            ? 'bg-accent-soft text-accent ring-1 ring-accent/30'
                            : 'hover:bg-surface-2 text-ink',
                        )}
                        onClick={() => openResult(group, item)}
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold">{item.label}</span>
                          <span className="block truncate text-[11px] text-muted">{item.sub}</span>
                        </div>
                        <ChevronRight size={13} className={active ? 'text-accent' : 'text-faint'} />
                      </button>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Keyboard Footer */}
        <div className="border-t border-line px-3.5 py-2 text-[10.5px] text-faint flex items-center justify-between bg-surface-2">
          <span>↑↓ to navigate · Enter to select · Esc to dismiss</span>
          <span>GoFox Global Engine</span>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ AI panel */
function AIPanel({ open, onClose, onQuickDeal }: { open: boolean; onClose: () => void; onQuickDeal?: () => void }) {
  const { toast } = useApp()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<{ role: string; body: string; sources?: { label: string; href: string }[]; action?: any }[]>([])
  const [panelWidth, setPanelWidth] = useState<number>(560)
  const [isListening, setIsListening] = useState(false)
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const startWidthRef = useRef(560)
  const recognitionRef = useRef<any>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    get<{ messages: Row[] }>('/api/ai/messages')
      .then((data) =>
        setMessages(
          (data.messages || []).map((row) => {
            let sources: { label: string; href: string }[] = []
            let action: any = null
            try {
              if (row.sources) {
                const parsed = typeof row.sources === 'string' ? JSON.parse(row.sources) : row.sources
                if (Array.isArray(parsed)) {
                  sources = parsed
                } else if (parsed && typeof parsed === 'object') {
                  sources = parsed.sources || []
                  action = parsed.action || null
                }
              }
            } catch {
              // ignore parse errors
            }
            return {
              role: String(row.role),
              body: String(row.body),
              sources,
              action,
            }
          }),
        ),
      )
      .catch(() => setMessages([]))
  }, [open])

  // Drag to resize left handle
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault()
    isDraggingRef.current = true
    startXRef.current = e.clientX
    startWidthRef.current = panelWidth

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDraggingRef.current) return
      const delta = startXRef.current - ev.clientX
      const next = Math.max(380, Math.min(940, startWidthRef.current + delta))
      setPanelWidth(next)
    }

    const onMouseUp = () => {
      isDraggingRef.current = false
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  // Audio Transcript (Web Speech API)
  const toggleSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast('Speech Recognition is not natively supported in this browser. You can type commands directly.', 'bad')
      return
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      setIsListening(false)
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'

      recognition.onstart = () => {
        setIsListening(true)
        toast('🎙️ Listening... Speak your request to GoFox AI', 'good')
      }

      recognition.onresult = (event: any) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript
        }
        if (transcript) {
          setMessage(transcript)
        }
      }

      recognition.onerror = (e: any) => {
        setIsListening(false)
        if (e.error !== 'no-speech') {
          toast(`Voice input error: ${e.error || 'Check microphone permission'}`, 'bad')
        }
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (err: any) {
      setIsListening(false)
      toast('Microphone access denied or unavailable.', 'bad')
    }
  }

  const send = async (text?: string) => {
    const content = (text ?? message).trim()
    if (!content || busy) return

    // Stop audio transcription if active
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
      setIsListening(false)
    }

    setMessages((current) => [...current, { role: 'user', body: content }])
    setMessage('')
    setBusy(true)

    try {
      const reply = await post<{ reply: string; sources: { label: string; href: string }[]; action?: any }>('/api/ai/chat', { message: content })
      
      // If mutation action occurred, broadcast live event
      if (reply.action) {
        window.dispatchEvent(new CustomEvent('gofox:copilot-mutation', { detail: reply.action }))
        toast(`✨ ${reply.action.entity?.toUpperCase() || 'CRM'} ${reply.action.type?.toUpperCase() || 'UPDATED'}`, 'good')
      }

      setMessages((current) => [
        ...current,
        { role: 'assistant', body: reply.reply, sources: reply.sources, action: reply.action },
      ])
    } catch (error: any) {
      toast(error?.message ?? 'The assistant could not answer.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <>
      <div className="gx-scrim transition-opacity duration-300 backdrop-blur-xs" onClick={onClose} style={{ zIndex: 88 }} />
      <div
        className="fixed inset-y-0 right-0 z-[89] flex flex-col bg-surface shadow-[var(--shadow-pop)] border-l border-line transition-[width] duration-200 ease-out"
        style={{ width: `min(${panelWidth}px, 100vw)` }}
      >
        {/* Left Drag Resize Handle */}
        <div
          onMouseDown={handleResizeStart}
          className="absolute inset-y-0 -left-2.5 w-5 cursor-col-resize z-50 flex items-center justify-center group"
          title="Drag left/right to resize Copilot drawer"
        >
          <div className="h-10 w-1.5 rounded-full bg-line-strong group-hover:bg-indigo-600 group-hover:scale-y-125 transition-all shadow-xs" />
        </div>

        {/* Header */}
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-line px-4 bg-surface">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-xs">
              <Sparkles size={16} className="animate-spin-slow" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[13.5px] font-bold text-ink leading-tight">GoFox AI Copilot</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.2 text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="size-1 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <div className="truncate text-[11px] text-muted">Direct CRUD Actions, Telemetry & Voice</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Slider Width Presets */}
            <div className="hidden sm:flex items-center rounded-xl border border-line bg-surface-2/60 p-0.5 text-[10px] font-semibold text-muted">
              <button
                type="button"
                onClick={() => setPanelWidth(440)}
                className={cx('px-2 py-0.5 rounded-lg transition', panelWidth <= 460 ? 'bg-surface text-ink shadow-2xs font-bold' : 'hover:text-ink')}
                title="Compact view (440px)"
              >
                Compact
              </button>
              <button
                type="button"
                onClick={() => setPanelWidth(580)}
                className={cx('px-2 py-0.5 rounded-lg transition', panelWidth > 460 && panelWidth <= 650 ? 'bg-surface text-ink shadow-2xs font-bold' : 'hover:text-ink')}
                title="Standard view (580px)"
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setPanelWidth(780)}
                className={cx('px-2 py-0.5 rounded-lg transition', panelWidth > 650 ? 'bg-surface text-ink shadow-2xs font-bold' : 'hover:text-ink')}
                title="Wide Canvas view (780px)"
              >
                Wide
              </button>
            </div>

            {messages.length > 0 && (
              <button
                onClick={() => setMessages([])}
                className="text-[11px] font-semibold text-muted hover:text-ink px-2 py-1 rounded-lg hover:bg-surface-2 transition cursor-pointer"
                title="Reset conversation"
              >
                Clear
              </button>
            )}
            <button
              onClick={onClose}
              className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink transition cursor-pointer"
              aria-label="Close assistant"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto gx-scroll p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center animate-in fade-in-50 duration-300">
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500/20 via-purple-500/20 to-pink-500/20 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 shadow-sm">
                <Sparkles size={28} />
              </div>
              <h3 className="text-[17px] font-bold text-ink mb-1">GoFox Executive AI Copilot</h3>
              <p className="max-w-xs text-[12px] text-muted leading-relaxed mb-5">
                Execute actions directly, query live pipeline metrics, draft executive client emails, or speak with voice transcript.
              </p>

              {/* Quick Prompt Cards */}
              <div className="grid grid-cols-2 gap-2 w-full max-w-md">
                <button
                  type="button"
                  className="flex flex-col text-left p-3 rounded-xl border border-line bg-surface hover:border-indigo-500/50 hover:bg-surface-2 transition shadow-2xs group cursor-pointer"
                  onClick={() => send('Create task Follow up with Acme tomorrow priority urgent')}
                >
                  <span className="text-[12px] font-bold text-ink group-hover:text-indigo-600 flex items-center gap-1.5">
                    ⚡ Create Priority Task
                  </span>
                  <span className="text-[10.5px] text-muted mt-0.5">Direct workspace mutation</span>
                </button>
                <button
                  type="button"
                  className="flex flex-col text-left p-3 rounded-xl border border-line bg-surface hover:border-indigo-500/50 hover:bg-surface-2 transition shadow-2xs group cursor-pointer"
                  onClick={() => send('Create contact Sarah Vance sarah@vance.io VP Sales')}
                >
                  <span className="text-[12px] font-bold text-ink group-hover:text-indigo-600 flex items-center gap-1.5">
                    👤 Add New Contact
                  </span>
                  <span className="text-[10.5px] text-muted mt-0.5">Directory ingestion & sync</span>
                </button>
                <button
                  type="button"
                  className="flex flex-col text-left p-3 rounded-xl border border-line bg-surface hover:border-indigo-500/50 hover:bg-surface-2 transition shadow-2xs group cursor-pointer"
                  onClick={() => send('How is our sales pipeline and revenue looking?')}
                >
                  <span className="text-[12px] font-bold text-ink group-hover:text-indigo-600 flex items-center gap-1.5">
                    📊 Pipeline & Revenue
                  </span>
                  <span className="text-[10.5px] text-muted mt-0.5">Stages, volume & forecast</span>
                </button>
                <button
                  type="button"
                  className="flex flex-col text-left p-3 rounded-xl border border-line bg-surface hover:border-indigo-500/50 hover:bg-surface-2 transition shadow-2xs group cursor-pointer"
                  onClick={() => send('Draft an executive follow-up email')}
                >
                  <span className="text-[12px] font-bold text-ink group-hover:text-indigo-600 flex items-center gap-1.5">
                    ✉️ Follow-Up Draft
                  </span>
                  <span className="text-[10.5px] text-muted mt-0.5">High-converting outreach</span>
                </button>
              </div>
            </div>
          ) : null}

          {messages.map((item, index) => (
            <CopilotMessageView
              key={index}
              message={item}
              onNavigate={(href) => {
                onClose()
                navigate(href)
              }}
              onFollowUp={(prompt) => void send(prompt)}
            />
          ))}
          {busy ? (
            <div className="flex items-center gap-2 text-[12px] text-muted pl-2 animate-pulse">
              <span className="size-2 rounded-full bg-indigo-600 animate-ping" />
              <span>Executing intelligence & live CRM operations…</span>
            </div>
          ) : null}
        </div>

        {/* Quick Suggestions Bar */}
        <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-t border-line bg-surface-2/40 text-[11px]">
          <button
            type="button"
            onClick={() => send('Create task Call priority client tomorrow')}
            className="shrink-0 px-2.5 py-1 rounded-full border border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 transition shadow-2xs cursor-pointer"
          >
            ⚡ Create Task
          </button>
          <button
            type="button"
            onClick={() => send('Executive briefing')}
            className="shrink-0 px-2.5 py-1 rounded-full border border-line bg-surface hover:border-indigo-500 text-ink font-semibold transition shadow-2xs cursor-pointer"
          >
            📈 Briefing
          </button>
          <button
            type="button"
            onClick={() => send('How is our pipeline looking?')}
            className="shrink-0 px-2.5 py-1 rounded-full border border-line bg-surface hover:border-indigo-500 text-ink font-semibold transition shadow-2xs cursor-pointer"
          >
            📊 Pipeline
          </button>
          <button
            type="button"
            onClick={() => send('Who is our top seller?')}
            className="shrink-0 px-2.5 py-1 rounded-full border border-line bg-surface hover:border-indigo-500 text-ink font-semibold transition shadow-2xs cursor-pointer"
          >
            🏆 Top Rep
          </button>
          <button
            type="button"
            onClick={() => send('What are my tasks?')}
            className="shrink-0 px-2.5 py-1 rounded-full border border-line bg-surface hover:border-indigo-500 text-ink font-semibold transition shadow-2xs cursor-pointer"
          >
            ⚡ Tasks
          </button>
          <button
            type="button"
            onClick={() => send('Draft a follow up email')}
            className="shrink-0 px-2.5 py-1 rounded-full border border-line bg-surface hover:border-indigo-500 text-ink font-semibold transition shadow-2xs cursor-pointer"
          >
            ✉️ Draft Email
          </button>
        </div>

        {/* Input Bar */}
        <div className="border-t border-line p-3 bg-surface">
          {/* Audio Transcript Active Banner */}
          {isListening && (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/40 px-3 py-1.5 text-[11.5px] font-semibold text-rose-700 dark:text-rose-300 animate-pulse">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-rose-600 animate-ping" />
                <span>Audio Transcript Active · Listening to your voice…</span>
              </div>
              <div className="flex items-end gap-0.5 h-3">
                <span className="w-1 bg-rose-600 rounded-full h-full animate-[bounce_0.6s_infinite_100ms]" />
                <span className="w-1 bg-rose-600 rounded-full h-2/3 animate-[bounce_0.6s_infinite_200ms]" />
                <span className="w-1 bg-rose-600 rounded-full h-full animate-[bounce_0.6s_infinite_300ms]" />
                <span className="w-1 bg-rose-600 rounded-full h-1/2 animate-[bounce_0.6s_infinite_150ms]" />
              </div>
            </div>
          )}

          <div className="relative rounded-2xl border border-line bg-surface-2 p-1.5 transition-all focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10">
            <textarea
              className="w-full bg-transparent px-3 py-1.5 text-[13px] text-ink outline-none resize-none placeholder:text-muted"
              rows={2}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask anything or command: 'Create task Call Acme tomorrow', 'Mark task Acme as completed'…"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void send()
                }
              }}
            />
            <div className="flex items-center justify-between px-2 pt-1 border-t border-line/40 text-[11px] text-muted">
              <div className="flex items-center gap-1.5">
                {/* Voice Transcript Toggle Button */}
                <button
                  type="button"
                  onClick={toggleSpeechRecognition}
                  className={cx(
                    'flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer',
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse shadow-2xs'
                      : 'border border-line bg-surface text-ink hover:border-indigo-500 hover:text-indigo-600',
                  )}
                  title={isListening ? 'Stop voice recording' : 'Speak via Audio Transcript (Speech-to-Text)'}
                >
                  {isListening ? <MicOff size={12} /> : <Mic size={12} />}
                  <span>{isListening ? 'Listening…' : 'Voice'}</span>
                </button>
                <span>Enter to send · Shift+Enter for new line</span>
              </div>

              <button
                type="button"
                onClick={() => send()}
                disabled={!message.trim() || busy}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-[11.5px] font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40 transition cursor-pointer"
              >
                <Sparkles size={12} /> Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ dial pad */
function DialPad({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me } = useApp()
  const [number, setNumber] = useState('')
  const [agentPhone, setAgentPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [callSid, setCallSid] = useState<string | null>(null)
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'ringing' | 'in-progress' | 'completed'>('idle')
  const [duration, setDuration] = useState(0)
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setError(null)
      if (callStatus === 'completed') {
        setCallStatus('idle')
        setDuration(0)
        setRecordingUrl(null)
        setCallSid(null)
      }
    }
  }, [open])

  useEffect(() => {
    const handler = (e: any) => {
      if (e.detail?.number) {
        setNumber(e.detail.number)
      }
    }
    window.addEventListener('gofox:dial', handler)
    return () => window.removeEventListener('gofox:dial', handler)
  }, [])

  // Poll call status and recordings in real time
  useEffect(() => {
    if (!callSid || callStatus === 'completed') return
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/telephony/calls/${callSid}`, { credentials: 'include' })
        if (res.ok) {
          const data = await res.json() as { status?: string; duration?: number; recording_url?: string }
          if (data.recording_url) setRecordingUrl(data.recording_url)
          if (data.duration) setDuration(data.duration)
          if (data.status === 'in-progress' && callStatus !== 'in-progress') {
            setCallStatus('in-progress')
          } else if (['completed', 'canceled', 'busy', 'no-answer', 'failed'].includes(data.status || '')) {
            setCallStatus('completed')
            clearInterval(interval)
          }
        }
      } catch {}
    }, 1500)
    return () => clearInterval(interval)
  }, [callSid, callStatus])

  // Live stopwatch while in-progress
  useEffect(() => {
    if (callStatus !== 'in-progress') return
    const timer = setInterval(() => {
      setDuration((d) => d + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [callStatus])

  const formatSecs = (s: number) => {
    const mins = Math.floor(s / 60)
    const secs = s % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
  const call = async () => {
    setBusy(true)
    setError(null)
    setRecordingUrl(null)
    setDuration(0)
    setCallStatus('calling')
    try {
      const res = await post<{ ok: boolean; sid: string; recording_url?: string }>('/api/telephony/dial', {
        number,
        agent_phone: agentPhone || me?.phone || '',
      })
      setCallSid(res.sid)
      if (res.recording_url) setRecordingUrl(res.recording_url)
      setCallStatus('ringing')
    } catch (err: any) {
      setError(err?.message ?? 'The call could not be placed.')
      setCallStatus('idle')
    } finally {
      setBusy(false)
    }
  }

  const hangup = async () => {
    if (!callSid) return
    setBusy(true)
    try {
      await post('/api/telephony/hangup', { sid: callSid })
      setCallStatus('completed')
    } catch {}
    finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <>
      <div className="gx-scrim" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-[95] flex w-[330px] flex-col bg-surface shadow-[var(--shadow-pop)] border-l border-line animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-line px-4 bg-surface">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-bold uppercase tracking-wider text-[#667085]">DIAL PAD</span>
            {callStatus === 'in-progress' ? (
              <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 border border-emerald-500/20">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-ping" />
                LIVE
              </span>
            ) : null}
          </div>
          <button
            onClick={onClose}
            className="flex size-6 items-center justify-center rounded text-[#667085] hover:bg-surface-2 hover:text-ink"
            aria-label="Close dial pad"
          >
            <X size={15} />
          </button>
        </div>

        {/* Dial Pad Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="text-[11px] font-semibold text-[#667085] mb-1">Customer phone number</div>
            <div className="flex items-center justify-between gap-1">
              <input
                className="w-full bg-transparent text-[16px] font-mono tracking-wider text-ink outline-none placeholder:text-[#98a2b3]"
                value={number}
                onChange={(event) => setNumber(event.target.value.replace(/[^\d+*#]/g, ''))}
                placeholder="Paste or dial, then Call"
                aria-label="Phone number"
              />
              {number ? (
                <button
                  type="button"
                  className="text-[13px] text-[#667085] hover:text-ink p-1"
                  onClick={() => setNumber((n) => n.slice(0, -1))}
                  title="Backspace"
                >
                  ⌫
                </button>
              ) : null}
            </div>
          </div>

          {/* Agent Phone override */}
          <div className="rounded-xl border border-line bg-surface p-2.5">
            <div className="text-[10.5px] font-medium text-[#667085] mb-1">Your forwarding phone (optional)</div>
            <input
              className="w-full bg-transparent text-[12.5px] font-mono text-ink outline-none placeholder:text-[#98a2b3]"
              value={agentPhone}
              onChange={(e) => setAgentPhone(e.target.value)}
              placeholder={me?.phone || 'Enter your phone number'}
            />
          </div>

          {/* Keypad Grid */}
          <div className="grid grid-cols-3 gap-2">
            {keys.map((key) => (
              <button
                key={key}
                type="button"
                className="flex h-11 items-center justify-center rounded-lg border border-line bg-surface text-[17px] font-medium text-ink hover:bg-surface-2 hover:border-[#d0d5dd] transition-colors shadow-sm"
                onClick={() => setNumber((n) => n + key)}
              >
                {key}
              </button>
            ))}
          </div>

          {/* Active Call Live Control Console */}
          {callStatus === 'calling' || callStatus === 'ringing' || callStatus === 'in-progress' ? (
            <div className="rounded-2xl border border-line bg-surface-2/60 p-4 space-y-3 shadow-sm animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-muted tracking-wider">
                    {callStatus === 'calling' ? 'Connecting to Twilio…' : callStatus === 'ringing' ? 'Ringing destination…' : 'Active Conversation'}
                  </div>
                  <div className="text-[19px] font-mono font-bold text-ink mt-0.5">
                    {formatSecs(duration)}
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-bold text-rose-600 border border-rose-500/20">
                  <span className="size-1.5 rounded-full bg-rose-600 animate-ping" />
                  REC ACTIVE
                </span>
              </div>

              {/* End Call Button */}
              <button
                type="button"
                onClick={hangup}
                disabled={busy}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 text-white font-semibold text-[13.5px] hover:bg-rose-700 transition shadow-sm"
              >
                <Phone size={16} className="rotate-[135deg]" />
                <span>End Call (Disconnect)</span>
              </button>
            </div>
          ) : callStatus === 'completed' ? (
            <div className="rounded-2xl border border-[#a6f4c5] bg-[#edfcf2] p-4 text-[12px] text-[#037847] space-y-2.5 shadow-sm animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[13px]">Call Disconnected</span>
                <span className="text-[11.5px] font-semibold text-[#025a35]">Duration: {formatSecs(duration)}</span>
              </div>
              <div className="text-[11px] text-[#025a35] leading-relaxed">
                Call ended and synchronized to CRM timeline. Dual-channel recording stored securely.
              </div>
              {recordingUrl ? (
                <div className="pt-1">
                  <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-[#025a35]">Call Audio Recording</div>
                  <audio controls className="w-full h-8" src={recordingUrl} preload="none">
                    Your browser does not support audio playback.
                  </audio>
                </div>
              ) : null}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void call()}
                  className="flex-1 rounded-lg bg-[#12b76a] py-2 text-white font-semibold text-[12px] hover:bg-[#039855] text-center"
                >
                  Re-call
                </button>
                <button
                  type="button"
                  onClick={() => { setCallStatus('idle'); setCallSid(null) }}
                  className="rounded-lg border border-[#a6f4c5] bg-white px-3 py-2 text-[#037847] font-semibold text-[12px] hover:bg-surface-2"
                >
                  New Dial
                </button>
              </div>
            </div>
          ) : (
            /* Call Button */
            <button
              type="button"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#12b76a] text-white font-semibold text-[14px] hover:bg-[#039855] disabled:opacity-50 transition-colors shadow-sm"
              onClick={() => void call()}
              disabled={busy || number.replace(/\D/g, '').length < 3}
            >
              <Phone size={16} />
              <span>{busy ? 'Initiating…' : 'Call'}</span>
            </button>
          )}

          {error ? <div className="rounded-lg border border-[#fecdca] bg-[#fef3f2] p-2.5 text-[12px] text-[#b42318]">{error}</div> : null}

          <div className="rounded-xl border border-line bg-surface-2 p-3 text-[11px] text-[#667085] leading-relaxed space-y-1">
            <div className="font-semibold text-ink">Twilio Enterprise Telephony</div>
            <div>Real-time two-way call connection and automated dual-channel call recording active.</div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------------------------------------------------- notification util */
export function useUnreadBadge() {
  const { unread } = useApp()
  return useMemo(() => (unread > 0 ? String(unread) : undefined), [unread])
}

export function EntityChip({ type, id, label }: { type: string; id?: string | null; label: string }) {
  const href = entityHref(type, id)
  return href ? (
    <Link to={href} className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline">
      <Badge tone="accent">{type}</Badge> {label}
    </Link>
  ) : (
    <span className="text-[12px] text-muted">{label}</span>
  )
}

export function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-[10.5px] uppercase tracking-wide text-faint">{label}</div>
      <div className="text-[15px] font-semibold">{value}</div>
    </div>
  )
}

export function StatusLine({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2 text-[12.5px] last:border-0">
      <span className="text-muted">{label}</span>
      {value ? <StatusBadge value={value} /> : <span className="text-faint">—</span>}
    </div>
  )
}

export function ShellEmpty({ title, description }: { title: string; description: string }) {
  return (
    <Card className="m-5">
      <div className="px-4 py-8 text-center">
        <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Plus size={18} />
        </div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mx-auto mt-1 max-w-md text-[12.5px] text-muted">{description}</p>
      </div>
    </Card>
  )
}

export function PersonChip({ name, subtitle }: { name: string; subtitle?: string }) {
  return (
    <span className="flex items-center gap-2">
      <Avatar name={name} size={24} />
      <span className="min-w-0">
        <span className="block truncate text-[12.5px]">{name}</span>
        {subtitle ? <span className="block truncate text-[10.5px] text-muted">{subtitle}</span> : null}
      </span>
    </span>
  )
}

export function RoleBadge({ role }: { role: string }) {
  return <Badge tone={role === 'owner' ? 'accent' : role === 'admin' ? 'info' : 'default'}>{titleCase(role)}</Badge>
}

export function MeAvatar({ user }: { user: Me }) {
  return <Avatar name={user.name} hue={user.avatar_hue} size={32} src={user.avatar_url || user.photo_url} />
}

export function InitialsOnly({ name }: { name: string }) {
  return <span className="text-[11px] text-muted">{initials(name)}</span>
}

export { X }
