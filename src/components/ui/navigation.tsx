import { cx } from './index'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from './buttons'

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
    <div className={cx('flex flex-wrap items-center gap-5 border-b border-line px-1', className)}>
      {tabs.map((tab) => (
        <button key={tab.key} className="gx-tab flex items-center gap-1.5" data-active={active === tab.key} onClick={() => onChange(tab.key)}>
          {tab.label}
          {tab.count !== undefined ? <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-muted">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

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
