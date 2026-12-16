import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X, Check, AlertTriangle, Loader2, Search, ChevronLeft, ChevronRight, Inbox, Minimize2, Maximize2 } from 'lucide-react'
import { initials, toneForStatus, titleCase } from '../lib/format'
import { useApp } from '../lib/app-context'

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------ buttons */
export function BrandCheckbox({
  checked,
  indeterminate,
  onChange,
  disabled,
  className,
  ariaLabel,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        if (!disabled) onChange(!checked)
      }}
      className={cx(
        'relative inline-flex size-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF641E]/40',
        checked || indeterminate
          ? 'bg-[#FF641E] border-[#FF641E] text-white shadow-xs shadow-orange-500/25 ring-1 ring-[#FF641E]/20'
          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-[#FF641E] hover:bg-orange-50/20',
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
    >
      {checked ? (
        <Check size={12} strokeWidth={3.5} className="text-white drop-shadow-xs" />
      ) : indeterminate ? (
        <div className="w-2.5 h-[2.5px] bg-white rounded-full drop-shadow-xs" />
      ) : null}
    </button>
  )
}

export function Button({
  children,
  variant = 'default',
  size = 'md',
  loading,
  icon,
  className,
  ...rest
}: {
  children: ReactNode
  variant?: 'default' | 'primary' | 'ghost' | 'danger' | 'outline' | 'secondary' | 'destructive'
  size?: 'xs' | 'sm' | 'md'
  loading?: boolean
  icon?: ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cx(
        'gx-btn',
        variant === 'primary' && 'gx-btn-primary',
        variant === 'ghost' && 'gx-btn-ghost',
        (variant === 'danger' || variant === 'destructive') && 'gx-btn-danger',
        (size === 'sm' || size === 'xs') && 'gx-btn-sm',
        className,
      )}
      disabled={rest.disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : icon}
      {children}
    </button>
  )
}

export function IconButton({
  children,
  label,
  className,
  ...rest
}: { children: ReactNode; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cx('gx-icon-btn', className)} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}

/* -------------------------------------------------------------------- badge */
export function StatusBadge({ value, className }: { value: unknown; className?: string }) {
  const tone = toneForStatus(value)
  return (
    <span
      className={cx(
        'gx-badge',
        tone === 'good' && 'gx-badge-good',
        tone === 'warn' && 'gx-badge-warn',
        tone === 'danger' && 'gx-badge-danger',
        tone === 'info' && 'gx-badge-info',
        className,
      )}
    >
      {titleCase(value) || '—'}
    </span>
  )
}

export function Badge({
  children,
  tone,
  variant,
  className,
}: {
  children: ReactNode
  tone?: 'default' | 'accent' | 'good' | 'warn' | 'danger' | 'info' | 'success' | 'warning' | 'neutral'
  variant?: string
  className?: string
}) {
  const effective = tone ?? variant ?? 'default'
  return (
    <span
      className={cx(
        'gx-badge',
        className,
        effective === 'accent' && 'gx-badge-accent',
        (effective === 'good' || effective === 'success') && 'gx-badge-good',
        (effective === 'warn' || effective === 'warning') && 'gx-badge-warn',
        (effective === 'danger' || effective === 'destructive' || effective === 'bad') && 'gx-badge-danger',
        effective === 'info' && 'gx-badge-info',
      )}
    >
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ avatars */
const HUES = [22, 205, 325, 150, 265, 45]
export function Avatar({ name, hue, size = 28, src }: { name: unknown; hue?: number; size?: number; src?: string | null }) {
  if (src) {
    return (
      <img
        src={src}
        alt={String(name ?? '')}
        className="inline-flex shrink-0 rounded-full object-cover border border-line shadow-2xs"
        style={{ width: size, height: size }}
      />
    )
  }
  const color = hue ?? HUES[String(name ?? '').length % HUES.length]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `hsl(${color} 82% 92%)`,
        color: `hsl(${color} 55% 32%)`,
      }}
      title={String(name ?? '')}
    >
      {initials(name)}
    </span>
  )
}

/* -------------------------------------------------------------------- cards */
export function Card({ children, className, ...rest }: { children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('gx-card', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
      <div className="min-w-0">
        <h3 className="text-[13.5px] font-semibold text-ink">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  onRetry,
  icon,
}: {
  title: string
  description?: string
  action?: ReactNode
  onRetry?: () => void
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        {icon ?? <Inbox size={20} />}
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : onRetry ? <div className="mt-4"><Button size="sm" onClick={onRetry}>Retry</Button></div> : null}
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

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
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

/* ------------------------------------------------------------------- modal */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
  size,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  useEscape(open, onClose)
  useScrollLock(open)
  if (!open) return null
  const isWide = wide || size === 'lg' || size === 'xl'
  const modalContent = (
    <>
      <div className="gx-scrim" onClick={onClose} />
      <div className="gx-modal" role="dialog" aria-modal="true" aria-label={title} style={{ width: isWide ? 'min(720px, calc(100vw - 32px))' : undefined }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold">{title}</h2>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="max-h-[70vh] overflow-y-auto gx-scroll px-5 py-4">{children}</div>
        {footer ? <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div> : null}
      </div>
    </>
  )
  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm deletion',
  description = 'Are you sure you want to proceed with this action? It will move items to trash.',
  confirmText = 'Delete',
  busy = false,
  danger = true,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title?: string
  description?: ReactNode
  confirmText?: string
  busy?: boolean
  danger?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button size="sm" variant="default" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant={danger ? 'danger' : 'primary'}
            onClick={() => void onConfirm()}
            loading={busy}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="py-2 text-[13px] text-muted leading-relaxed">
        {description}
      </div>
    </Modal>
  )
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide = false,
  dirty,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  dirty?: boolean
}) {
  const [isWide, setIsWide] = useState(wide)

  useEffect(() => {
    setIsWide(wide)
  }, [wide])

  useEscape(open, () => {
    if (dirty && !window.confirm('Discard your unsaved changes?')) return
    onClose()
  })
  useScrollLock(open)
  if (!open) return null
  const drawerContent = (
    <>
      <div
        className="gx-scrim backdrop-blur-xs bg-slate-950/40 transition-opacity"
        onClick={() => {
          if (dirty && !window.confirm('Discard your unsaved changes?')) return
          onClose()
        }}
      />
      <aside
        className={cx(
          'gx-drawer shadow-2xl transition-all duration-300',
          isWide ? 'gx-drawer-wide w-[min(880px,96vw)]' : 'w-[min(560px,94vw)]'
        )}
        style={{ width: isWide ? 'min(880px, 96vw)' : 'min(560px, 94vw)' }}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Drawer'}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-ink truncate">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-muted truncate">{subtitle}</p> : null}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsWide((v) => !v)}
              className="flex size-7 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink hover:bg-surface-2 transition"
              title={isWide ? 'Collapse Drawer Width' : 'Expand Drawer Width'}
            >
              {isWide ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
            <span className="hidden sm:inline-flex rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-muted uppercase">
              ESC
            </span>
            <IconButton
              label="Close"
              onClick={() => {
                if (dirty && !window.confirm('Discard your unsaved changes?')) return
                onClose()
              }}
            >
              <X size={16} />
            </IconButton>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto gx-scroll px-6 py-5 pb-12">{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-line bg-surface px-6 py-3.5 shrink-0 z-10 shadow-xs">{footer}</div> : null}
      </aside>
    </>
  )
  return typeof document !== 'undefined' ? createPortal(drawerContent, document.body) : drawerContent
}

function useEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [active, onClose])
}

function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [active])
}

/* -------------------------------------------------------------------- tabs */
export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { key: string; label: string; count?: number }[]
  active: string
  onChange: (key: string) => void
  className?: string
}) {
  return (
    <div className={cx('flex flex-nowrap items-center gap-5 overflow-x-auto border-b border-line px-1', className)}>
      {tabs.map((tab) => (
        <button key={tab.key} className="gx-tab flex shrink-0 items-center gap-1.5 whitespace-nowrap" data-active={active === tab.key} onClick={() => onChange(tab.key)}>
          {tab.label}
          {tab.count !== undefined ? <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-muted">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* --------------------------------------------------------------- form bits */
export function FormRow({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-medium text-muted">{label}</span>
        {hint ? <span className="text-[10.5px] text-faint">{hint}</span> : null}
      </span>
      {children}
      {error ? <span className="mt-1 block text-[11.5px] text-danger">{error}</span> : null}
    </label>
  )
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (value: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cx('relative', className)}>
      <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
      <input className="gx-input gx-input-icon" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder ?? 'Search…'} />
    </div>
  )
}

export type SearchableSelectOption = { value: string; label: string; detail?: string }

export function SearchableSelect({
  value,
  options,
  onChange,
  placeholder = 'Search records…',
  disabled,
  id,
  invalid,
}: {
  value: string
  options: SearchableSelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  id?: string
  invalid?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()
  const selected = options.find((option) => option.value === value)
  const matches = query.trim()
    ? options.filter((option) => `${option.label} ${option.detail ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
    : []
  const visibleOptions = matches.slice(0, 8)

  useEffect(() => {
    if (!open) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
        setActiveIndex(0)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [open])

  const select = (option: SearchableSelectOption) => {
    onChange(option.value)
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
  }

  return (
    <div ref={containerRef} className="relative">
      <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 text-faint" />
      <input
        ref={inputRef}
        id={id}
        className="gx-input gx-input-icon pr-9"
        role="combobox"
        aria-invalid={invalid ? 'true' : undefined}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && visibleOptions[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
        value={open ? query : selected?.label ?? ''}
        placeholder={placeholder}
        disabled={disabled}
        onFocus={() => {
          setQuery('')
          setActiveIndex(0)
          setOpen(true)
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
        }}
        onBlur={(event) => {
          if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
            setOpen(false)
            setQuery('')
            setActiveIndex(0)
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false)
            setQuery('')
            setActiveIndex(0)
          } else if (event.key === 'ArrowDown' && visibleOptions.length) {
            event.preventDefault()
            setActiveIndex((index) => Math.min(index + 1, visibleOptions.length - 1))
          } else if (event.key === 'ArrowUp' && visibleOptions.length) {
            event.preventDefault()
            setActiveIndex((index) => Math.max(index - 1, 0))
          } else if (event.key === 'Enter' && open && visibleOptions[activeIndex]) {
            event.preventDefault()
            select(visibleOptions[activeIndex])
          }
        }}
      />
      {value && !disabled ? (
        <button
          type="button"
          className="absolute right-2 top-1/2 z-10 grid size-5 -translate-y-1/2 place-items-center rounded text-muted transition hover:bg-surface-2 hover:text-ink"
          aria-label="Clear selection"
          onClick={() => {
            onChange('')
            setQuery('')
            setOpen(true)
            inputRef.current?.focus()
          }}
        >
          <X size={12} />
        </button>
      ) : null}
      {open ? (
        <div id={listboxId} role="listbox" className="absolute left-0 right-0 top-full z-[90] mt-1 max-h-60 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-xl">
          {!query.trim() ? (
            <p className="px-2.5 py-3 text-[11.5px] text-muted">Type to search {options.length} records.</p>
          ) : visibleOptions.length ? (
            <>
              {visibleOptions.map((option, index) => (
                <button
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  className={cx(
                    'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition',
                    index === activeIndex ? 'bg-accent-soft text-accent' : 'text-ink hover:bg-surface-2',
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => select(option)}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium">{option.label}</span>
                    {option.detail ? <span className="mt-0.5 block truncate text-[10.5px] text-muted">{option.detail}</span> : null}
                  </span>
                  {option.value === value ? <Check size={14} className="shrink-0" /> : null}
                </button>
              ))}
              {matches.length > visibleOptions.length ? (
                <p className="px-2.5 py-2 text-[10.5px] text-muted">Refine your search to see more results.</p>
              ) : null}
            </>
          ) : (
            <p className="px-2.5 py-3 text-[11.5px] text-muted">No matching records.</p>
          )}
        </div>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------- pagination */
export function Pagination({
  page,
  limit,
  total,
  onPage,
  onLimit,
}: {
  page: number
  limit: number
  total: number
  onPage: (page: number) => void
  onLimit: (limit: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / limit))
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
      <div className="flex items-center gap-2">
        <span className="whitespace-nowrap">
          {total === 0 ? '0' : `${(page - 1) * limit + 1}–${Math.min(page * limit, total)}`} of {total}
        </span>
        <select className="gx-select w-auto py-1 text-xs" value={limit} onChange={(event) => onLimit(Number(event.target.value))} aria-label="Rows per page">
          {[10, 25, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size} / page
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-1">
        <IconButton label="Previous page" onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1}>
          <ChevronLeft size={15} />
        </IconButton>
        <span className="hidden px-2 whitespace-nowrap sm:inline">
          Page {page} of {pages}
        </span>
        <IconButton label="Next page" onClick={() => onPage(Math.min(pages, page + 1))} disabled={page >= pages}>
          <ChevronRight size={15} />
        </IconButton>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ toasts */
export function Toasts() {
  const { toasts, dismiss } = useApp()
  if (!toasts.length) return null
  return (
    <div className="fixed bottom-5 left-1/2 z-[80] flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((toast) => (
        <div key={toast.id} className="gx-toast gx-fade flex items-center gap-2">
          {toast.tone === 'good' ? <Check size={14} /> : toast.tone === 'bad' ? <AlertTriangle size={14} /> : null}
          <span className="flex-1">{toast.message}</span>
          <button onClick={() => dismiss(toast.id)} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

/* --------------------------------------------------------------- dropdown */
export function Dropdown({
  trigger,
  children,
  align = 'right',
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open ? (
        <div
          className={cx(
            'gx-card absolute z-50 mt-1.5 min-w-[190px] overflow-hidden p-1 shadow-[var(--shadow-pop)]',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  )
}

export function MenuItem({ children, onClick, tone }: { children: ReactNode; onClick?: () => void; tone?: 'danger' }) {
  return (
    <button
      className={cx(
        'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] hover:bg-surface-2',
        tone === 'danger' ? 'text-danger' : 'text-ink',
      )}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/* -------------------------------------------------------------- page header */
export function PageHeader({
  title,
  subtitle,
  children,
  actions,
  breadcrumb,
}: {
  title: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  breadcrumb?: ReactNode
}) {
  return (
    <div className="gx-page-header flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-transparent px-4 py-4 sm:px-5 sm:py-5 lg:px-6">
      <div className="min-w-0">
        {breadcrumb}
        <h1 className="truncate text-[21px] font-semibold leading-tight tracking-[-0.025em] text-ink">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{subtitle}</p> : null}
      </div>
      <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">{actions}{children}</div>
    </div>
  )
}

export function Spinner({ label, size }: { label?: string; size?: 'sm' | 'md' | 'lg' | number }) {
  const iconSize = typeof size === 'number' ? size : size === 'lg' ? 22 : size === 'sm' ? 14 : 16
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-muted">
      <Loader2 size={iconSize} className="animate-spin" />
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

export function EnterpriseKpiCard({
  title,
  value,
  change,
  trend,
  hint,
  icon,
  gradient = 'blue-indigo',
  to,
  tooltip,
  className,
}: {
  title: string
  value: ReactNode
  change?: string
  trend?: 'up' | 'down' | 'neutral'
  hint?: string
  icon: ReactNode
  gradient?: 'blue-indigo' | 'indigo-violet' | 'teal-cyan' | 'blue-cyan' | 'coral-violet' | 'emerald-teal'
  to?: string
  tooltip?: string
  className?: string
}) {
  const gradientClass = {
    'blue-indigo': 'from-[#315ef5] to-[#625beb]',
    'indigo-violet': 'from-[#625beb] to-[#805ad5]',
    'teal-cyan': 'from-[#0d9488] to-[#0891b2]',
    'blue-cyan': 'from-[#315ef5] to-[#0891b2]',
    'coral-violet': 'from-[#f4776b] to-[#805ad5]',
    'emerald-teal': 'from-[#16a37b] to-[#0d9488]',
  }[gradient]

  const content = (
    <div
      className={cx(
        'group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface p-4.5 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md',
        className,
      )}
      title={tooltip}
    >
      {/* Subtle top gradient accent glow */}
      <div className={cx('absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r opacity-90', gradientClass)} />

      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-wider text-muted group-hover:text-ink transition-colors">
            {title}
          </span>
          <div className="mt-2 text-[26px] font-black tracking-tight text-ink">
            {value}
          </div>
        </div>
        <div
          className={cx(
            'flex size-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-xs shrink-0',
            gradientClass,
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between border-t border-line/50 pt-2.5 text-[11.5px]">
        {hint ? <span className="text-muted truncate max-w-[70%]">{hint}</span> : <span />}
        {change ? (
          <span
            className={cx(
              'inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 text-[10.5px]',
              trend === 'up'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : trend === 'down'
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                : 'bg-surface-2 text-muted',
            )}
          >
            {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '•'} {change}
          </span>
        ) : null}
      </div>
    </div>
  )

  if (to) {
    return (
      <a href={to} className="block focus:outline-none">
        {content}
      </a>
    )
  }

  return content
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
  loading,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onCancel: () => void
  onConfirm: () => void
  loading?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[13px] text-muted">{message}</p>
    </Modal>
  )
}


/* ------------------------------------------------------------- animated checkbox */
export function AnimatedCheckbox({
  checked = false,
  indeterminate = false,
  disabled = false,
  onChange,
  ariaLabel = 'Select',
  className,
}: {
  checked?: boolean
  indeterminate?: boolean
  disabled?: boolean
  onChange?: (checked: boolean) => void
  ariaLabel?: string
  className?: string
}) {
  const state = indeterminate ? 'indeterminate' : checked ? 'checked' : 'unchecked'

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!disabled && onChange) {
      onChange(!checked)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      if (!disabled && onChange) {
        onChange(!checked)
      }
    }
  }

  return (
    <div
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      tabIndex={disabled ? -1 : 0}
      data-state={state}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cx(
        'gx-checkbox-root',
        disabled && 'opacity-40 cursor-not-allowed',
        className
      )}
    >
      {checked && !indeterminate ? (
        <svg viewBox="0 0 14 14" aria-hidden="true">
          <path className="gx-checkmark-path" d="M2.5 7.5L5.5 10.5L11.5 3.5" />
        </svg>
      ) : indeterminate ? (
        <svg viewBox="0 0 14 14" aria-hidden="true">
          <line x1="3" y1="7" x2="11" y2="7" />
        </svg>
      ) : null}
    </div>
  )
}

export const CLIENT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidClientEmail(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed || /\s/.test(trimmed)) return false
  return CLIENT_EMAIL_REGEX.test(trimmed)
}

/**
 * Reusable interactive tag-chip input that persists as comma-separated text
 * for seamless compatibility with D1 `tags` columns and backend search.
 */
export function TagChipsInput({
  value,
  onChange,
  placeholder = '+ Add tag',
  suggestions = [],
  disabled = false,
}: {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  suggestions?: string[]
  disabled?: boolean
}) {
  const [draft, setDraft] = useState('')
  const tags = useMemo(
    () =>
      String(value || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [value],
  )

  const commitTag = (raw: string) => {
    const clean = raw.replace(/,/g, '').trim()
    if (!clean) return
    if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setDraft('')
      return
    }
    onChange([...tags, clean].join(', '))
    setDraft('')
  }

  const removeTag = (target: string) => {
    onChange(tags.filter((t) => t !== target).join(', '))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      commitTag(draft)
    } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
      e.preventDefault()
      onChange(tags.slice(0, -1).join(', '))
    }
  }

  return (
    <div
      className={cx(
        'flex min-h-[40px] flex-wrap items-center gap-1.5 rounded-[var(--radius-control)] border border-input-border bg-input px-2.5 py-1.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15',
        disabled && 'opacity-60 pointer-events-none',
      )}
    >
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-0.5 text-[11.5px] font-semibold text-accent border border-accent/20"
        >
          <span>{tag}</span>
          <button
            type="button"
            onClick={() => removeTag(tag)}
            aria-label={`Remove ${tag} tag`}
            className="rounded hover:bg-accent/20 p-0.5 text-accent transition cursor-pointer"
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          const v = e.target.value
          if (v.includes(',')) {
            const parts = v.split(',')
            parts.slice(0, -1).forEach((p) => commitTag(p))
            setDraft(parts[parts.length - 1] ?? '')
          } else {
            setDraft(v)
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          if (draft.trim()) commitTag(draft)
        }}
        list={suggestions.length ? 'gx-tag-suggestions' : undefined}
        placeholder={tags.length ? '+ Add tag' : placeholder}
        className="min-w-[90px] flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-faint focus:outline-none"
      />
      {suggestions.length > 0 && (
        <datalist id="gx-tag-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </div>
  )
}
