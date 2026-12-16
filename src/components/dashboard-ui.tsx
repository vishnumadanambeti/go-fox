import { useEffect, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronDown, Minus, RefreshCw } from 'lucide-react'
import { Link } from '../lib/router'
import { cx } from './ui'

export function DashboardShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('mx-auto w-full max-w-[1600px] space-y-5', className)}>
      {children}
    </div>
  )
}

export function DashboardHeader({
  title,
  subtitle,
  meta,
  actions,
  onRefresh,
  refreshing,
}: {
  title: ReactNode
  subtitle?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  onRefresh?: () => void
  refreshing?: boolean
}) {
  const isExecutiveHome = typeof window !== 'undefined' && window.location.pathname === '/home'
  return (
    <div
      className={cx(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4',
        !isExecutiveHome && 'foxy-banner -mx-5 -mt-5 lg:-mx-8 px-5 lg:px-8 pt-5 pb-5 border-orange-100/80 mb-1'
      )}
    >
      <div className="min-w-0">
        {meta ? <div className="mb-1 flex items-center gap-2 text-[11.5px] font-medium text-faint">{meta}</div> : null}
        <h1
          className={cx(
            'leading-tight tracking-tight text-ink',
            isExecutiveHome ? 'gx-exec-h1 text-[24px] font-semibold' : 'font-display text-[26px] font-bold text-slate-900'
          )}
        >
          {title}
        </h1>
        {subtitle ? <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {actions}
        {onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="gx-btn gx-btn-sm"
            title="Refresh data"
            aria-label="Refresh data"
          >
            <RefreshCw size={13} className={cx(refreshing && 'animate-spin')} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function PeriodPills<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-surface p-0.5 text-[12px]">
      {options.map((opt) => {
        const active = opt.id === value
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={cx(
              'rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap',
              active
                ? 'bg-[var(--color-nav-active)] text-ink'
                : 'text-muted hover:text-ink'
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('gx-kpi-stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4', className)}>
      {children}
    </div>
  )
}

function AnimatedMetricValue({ value }: { value: ReactNode }) {
  const raw = typeof value === 'string' || typeof value === 'number' ? String(value) : null
  const match = raw ? raw.match(/^([^0-9.\-+]*)([-+]?\d[\d,]*(?:\.\d+)?)(.*)$/) : null
  const target = match ? Number(match[2].replace(/,/g, '')) : NaN
  const [display, setDisplay] = useState<string | null>(null)

  useEffect(() => {
    if (!match || !Number.isFinite(target) || typeof window === 'undefined') {
      setDisplay(null)
      return
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || target === 0) {
      setDisplay(raw)
      return
    }
    const [, prefix, numStr, suffix] = match
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0
    const hasCommas = numStr.includes(',')
    const duration = 550
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const cur = target * eased
      const formatted = decimals > 0
        ? cur.toFixed(decimals)
        : hasCommas
          ? Math.round(cur).toLocaleString('en-US')
          : String(Math.round(cur))
      setDisplay(`${prefix}${formatted}${suffix}`)
      if (t < 1) raf = requestAnimationFrame(tick)
      else setDisplay(raw)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [raw])

  return <>{display ?? value}</>
}

export function EnterpriseKpiCard({
  label,
  value,
  change,
  periodLabel,
  trend = 'neutral',
  hint,
  icon,
  sparkline,
  to,
  onClick,
}: {
  label: string
  value: ReactNode
  change?: string
  periodLabel?: string
  trend?: 'up' | 'down' | 'neutral'
  hint?: string
  icon?: ReactNode
  sparkline?: number[]
  to?: string
  onClick?: () => void
}) {
  const trendColor =
    trend === 'up'
      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
      : trend === 'down'
        ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
        : 'text-muted bg-surface-2'

  const content = (
    <div
      className={cx(
        'gx-kpi-card group flex flex-col justify-between rounded-xl border border-line bg-surface p-4',
        (to || onClick) && 'cursor-pointer'
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-muted truncate">{label}</span>
        {icon ? (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted group-hover:border-[#FFD8C4] group-hover:bg-[#FFF4EE] group-hover:text-[#FF641E] transition-colors">
            {icon}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-3">
        <div className="text-[26px] font-semibold tracking-tight text-ink tabular-nums leading-none">
          <AnimatedMetricValue value={value} />
        </div>
        {sparkline && sparkline.length > 1 ? <MiniSparkline values={sparkline} trend={trend} /> : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px]">
        {change ? (
          <span className={cx('inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium', trendColor)}>
            {trend === 'up' ? <ArrowUpRight size={12} /> : trend === 'down' ? <ArrowDownRight size={12} /> : <Minus size={11} />}
            {change}
          </span>
        ) : (
          <span className="text-faint truncate">{hint || '—'}</span>
        )}
        <span className="truncate text-faint">
          {change ? (periodLabel || hint || 'vs prev period') : ''}
        </span>
      </div>
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="block">
        {content}
      </Link>
    )
  }

  return content
}

function MiniSparkline({ values, trend }: { values: number[]; trend: 'up' | 'down' | 'neutral' }) {
  const max = Math.max(1, ...values)
  const min = Math.min(...values)
  const span = Math.max(1, max - min)
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 64
      const y = 20 - ((v - min) / span) * 16 - 2
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const stroke =
    trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : 'var(--color-muted)'

  return (
    <svg width="64" height="22" viewBox="0 0 64 22" className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        className="gx-sparkline-path"
        points={pts}
      />
    </svg>
  )
}

export function DashboardPanel({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cx('gx-panel-enter rounded-xl border border-line bg-surface overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-semibold text-ink truncate">{title}</h2>
          {subtitle ? <p className="text-[11.5px] text-faint truncate">{subtitle}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={cx('p-4', bodyClassName)}>{children}</div>
    </section>
  )
}

export function ExpandableAnalyticsSection({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string
  subtitle?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-xl border border-line bg-surface overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
      >
        <div>
          <div className="text-[13.5px] font-semibold text-ink">{title}</div>
          {subtitle ? <div className="text-[11.5px] text-faint">{subtitle}</div> : null}
        </div>
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
          <span>{open ? 'Hide details' : 'Show details'}</span>
          <ChevronDown size={15} className={cx('transition-transform duration-150', open && 'rotate-180')} />
        </div>
      </button>
      {open ? <div className="border-t border-line p-4">{children}</div> : null}
    </div>
  )
}
