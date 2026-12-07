import type { ReactNode } from 'react'
import { cx } from './index'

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

import { Search } from 'lucide-react'
