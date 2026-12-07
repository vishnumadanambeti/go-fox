import type { ReactNode } from 'react'
import { Inbox, AlertTriangle, Loader2 } from 'lucide-react'
import { cx } from './index'
import { Button } from './buttons'

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        {icon ?? <Inbox size={20} />}
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('gx-skeleton', className)} />
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-line py-3 last:border-0">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className={cx('h-3.5', c === 0 ? 'w-40' : 'w-24')} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <AlertTriangle size={20} className="text-danger" />
      <p className="text-[13px] text-muted">{message}</p>
      {onRetry ? (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-muted">
      <Loader2 size={16} className="animate-spin" />
      {label ?? 'Loading'}
    </div>
  )
}

export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'good' | 'danger' }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div
        className="h-full rounded-full transition-[width]"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: tone === 'good' ? 'var(--color-good)' : tone === 'danger' ? 'var(--color-danger)' : 'var(--color-accent)',
        }}
      />
    </div>
  )
}

const KPI_ACCENTS: Record<string, string> = {
  accent: 'var(--color-accent)',
  good: 'var(--color-good)',
  danger: 'var(--color-danger)',
  info: '#1d4ed8',
  teal: 'var(--color-teal)',
  purple: 'var(--color-purple)',
}

export function Kpi({
  label,
  value,
  hint,
  tone,
  icon,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: 'accent' | 'good' | 'danger' | 'info' | 'teal' | 'purple'
  icon?: ReactNode
}) {
  return (
    <div className="gx-kpi" style={{ '--kpi-accent': KPI_ACCENTS[tone ?? 'accent'] } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-faint">{label}</span>
        {icon ? (
          <span
            className="flex size-7 items-center justify-center rounded-lg"
            style={{
              background:
                tone === 'good' ? 'var(--color-good-soft)' : tone === 'danger' ? 'var(--color-danger-soft)' : tone === 'info' ? 'var(--color-info-soft)' : 'var(--color-accent-soft)',
              color: tone === 'good' ? 'var(--color-good)' : tone === 'danger' ? 'var(--color-danger)' : tone === 'info' ? 'var(--color-info)' : 'var(--color-accent)',
            }}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-1.5 text-[22px] font-semibold leading-tight tracking-tight">{value}</div>
      {hint ? <div className="mt-0.5 text-[11.5px] text-muted">{hint}</div> : null}
    </div>
  )
}
