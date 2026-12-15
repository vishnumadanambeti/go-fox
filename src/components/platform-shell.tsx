import { type ReactNode, useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Building2,
  Sparkles,
  CreditCard,
  ShieldCheck,
  FileText,
  Settings,
  LogOut,
  ArrowLeft,
  ExternalLink,
  Cpu,
  Menu,
  X,
  Server,
  Zap,
} from 'lucide-react'
import { Link, useNavigate, usePath } from '../lib/router'
import { post, get } from '../lib/api'
import { useApp } from '../lib/app-context'
import { cx } from './ui'

interface PlatformShellProps {
  children: ReactNode
}

export function PlatformShell({ children }: PlatformShellProps) {
  const path = usePath()
  const navigate = useNavigate()
  const { me } = useApp()
  const [healthStatus, setHealthStatus] = useState<{ status: string; latencyMs: number } | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  // Fetch edge health status
  useEffect(() => {
    let active = true
    get<{ status: string; latencyMs: number }>('/api/platform/health')
      .then((res) => {
        if (active && res) setHealthStatus(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [path])

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await post('/api/platform/auth/logout', {})
    } catch {}
    navigate('/platform/login', { replace: true })
    window.location.href = '/platform/login'
  }

  const navGroups = [
    {
      title: 'Overview',
      items: [
        {
          label: 'Command Center',
          path: '/platform',
          match: ['/platform', '/platform/dashboard'],
          icon: <LayoutDashboard size={17} />,
          badge: 'Live',
        },
      ],
    },
    {
      title: 'Tenant Management',
      items: [
        {
          label: 'Organizations',
          path: '/platform/organizations',
          match: ['/platform/organizations'],
          icon: <Building2 size={17} />,
        },
        {
          label: 'Membership Plans',
          path: '/platform/plans',
          match: ['/platform/plans'],
          icon: <Sparkles size={17} />,
        },
        {
          label: 'Billing & Invoices',
          path: '/platform/billing',
          match: ['/platform/billing', '/platform/subscriptions'],
          icon: <CreditCard size={17} />,
        },
      ],
    },
    {
      title: 'Operations & Security',
      items: [
        {
          label: 'System Health',
          path: '/platform/system-health',
          match: ['/platform/system-health', '/platform/health'],
          icon: <Cpu size={17} />,
          badge: healthStatus?.latencyMs ? `${healthStatus.latencyMs}ms` : '32ms',
        },
        {
          label: 'Security Center',
          path: '/platform/security',
          match: ['/platform/security'],
          icon: <ShieldCheck size={17} />,
          badge: '98%',
        },
        {
          label: 'Platform Audit Logs',
          path: '/platform/audit-logs',
          match: ['/platform/audit-logs'],
          icon: <FileText size={17} />,
        },
        {
          label: 'Platform Settings',
          path: '/platform/settings',
          match: ['/platform/settings'],
          icon: <Settings size={17} />,
        },
      ],
    },
  ]

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#F8FAFC] text-[#0F172A] font-sans antialiased">
      {/* ----------------- Clean Enterprise Top Header ----------------- */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/90 bg-white px-4 sm:px-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="md:hidden p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* GoFox Platform Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-white p-1 shadow-xs border border-slate-200">
              <img src="/brand/gofox-fox-icon.png" alt="GoFox Platform" className="size-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-black tracking-tight text-[#0F172A]">GoFox</span>
                <span className="rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#FF641E] uppercase">
                  Super Admin
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">Global Cloud & Tenant Control Plane</p>
            </div>
          </div>

          {/* Operational Status Pill */}
          <div className="hidden lg:flex items-center gap-2 ml-4 pl-4 border-l border-slate-200 text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Edge Cluster Active
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 font-mono">
              Cloudflare D1 · 99.99%
            </span>
          </div>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-2.5">
          {/* Switch to CRM Workspace */}
          <button
            type="button"
            onClick={() => navigate('/app')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors shadow-2xs"
          >
            <ArrowLeft size={13} />
            <span className="hidden sm:inline">Return to CRM Workspace</span>
            <span className="sm:hidden">CRM</span>
          </button>

          {/* Admin User Badge */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 px-2.5 shadow-2xs">
            <div className="flex size-7 items-center justify-center rounded-lg bg-orange-500 font-bold text-xs text-white">
              {(me?.name || 'Super Admin').slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-[11.5px] font-bold text-slate-900 leading-tight">{me?.name || 'Primary Admin'}</div>
              <div className="text-[10px] text-slate-500 leading-tight truncate max-w-[120px]">{me?.email || 'admin@gofox.dev'}</div>
            </div>
          </div>

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors shadow-2xs"
            title="Sign out of Super Admin"
            aria-label="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {/* ----------------- Clean Side Navigation + Content ----------------- */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Platform Sidebar */}
        <aside
          className={cx(
            'flex flex-col shrink-0 border-r border-slate-200/90 bg-white text-slate-700 w-64 transition-all duration-200 z-20 shadow-[1px_0_3px_rgba(0,0,0,0.02)]',
            mobileMenuOpen ? 'fixed inset-y-16 left-0 shadow-2xl z-40' : 'hidden md:flex'
          )}
        >
          {/* Edge Cluster Info Card */}
          <div className="p-3 border-b border-slate-100">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/70 p-2 text-xs">
              <div className="flex items-center gap-2">
                <Server size={14} className="text-[#FF641E]" />
                <span className="font-bold text-slate-800">Production Grid</span>
              </div>
              <span className="font-mono text-[10.5px] font-semibold text-emerald-600">v2.4-live</span>
            </div>
          </div>

          {/* Grouped Navigation Links */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-4">
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const active = item.match.some((m) => path === m || (m !== '/platform' && path.startsWith(m)))
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cx(
                        'group flex items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-medium transition-all',
                        active
                          ? 'bg-[#FF641E]/10 text-[#FF641E] font-bold border border-[#FF641E]/20 shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={cx('transition-colors', active ? 'text-[#FF641E]' : 'text-slate-400 group-hover:text-slate-700')}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={cx(
                            'rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-tight',
                            active ? 'bg-[#FF641E] text-white' : 'bg-slate-100 text-slate-600'
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            ))}
          </nav>

          {/* Bottom Sidebar Footer */}
          <div className="p-3 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => navigate('/app')}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shadow-2xs"
            >
              <ExternalLink size={13} />
              <span>Open Tenant Workspace</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-[#F8FAFC] p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1550px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
