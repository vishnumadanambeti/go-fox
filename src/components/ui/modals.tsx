import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cx } from './index'
import { IconButton } from './buttons'

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEscape(open, onClose)
  if (!open) return null
  return (
    <>
      <div className="gx-scrim" onClick={onClose} />
      <div className="gx-modal" role="dialog" aria-modal="true" aria-label={title} style={{ width: wide ? 'min(720px, calc(100vw - 32px))' : undefined }}>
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
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide,
  dirty,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  dirty?: boolean
}) {
  useEscape(open, () => {
    if (dirty && !window.confirm('Discard your unsaved changes?')) return
    onClose()
  })
  if (!open) return null
  return (
    <>
      <div
        className="gx-scrim"
        onClick={() => {
          if (dirty && !window.confirm('Discard your unsaved changes?')) return
          onClose()
        }}
      />
      <aside className={cx('gx-drawer', wide && 'gx-drawer-wide')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
          </div>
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
        <div className="flex-1 overflow-y-auto gx-scroll px-5 py-4">{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div> : null}
      </aside>
    </>
  )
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
