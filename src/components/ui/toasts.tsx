import { useApp } from '../../lib/app-context'
import { X, Check, AlertTriangle } from 'lucide-react'
import { Modal } from './modals'
import { Button } from './buttons'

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
