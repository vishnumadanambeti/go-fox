import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  History,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Download,
  FileSpreadsheet,
  ChevronRight,
  User,
} from 'lucide-react'
import { Button, cx, Modal, Spinner } from '../ui'
import { formatDateTime } from '../../lib/format'

export type ImportRecord = {
  id: string
  entity_type: string
  file_name: string
  file_size: number
  started_at: string
  completed_at?: string
  status: 'pending' | 'processing' | 'completed' | 'completed_with_errors' | 'failed' | 'cancelled'
  total_rows: number
  successful_rows: number
  failed_rows: number
  skipped_rows: number
  error_details?: string
  imported_by?: string
  created_at: string
}

export function ImportHistoryDrawer({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [history, setHistory] = useState<ImportRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<ImportRecord | null>(null)

  const fetchHistory = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/import-history')
      if (res.ok) {
        const json = await res.json()
        setHistory(json.data ?? [])
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      fetchHistory()
    }
  }, [open])

  const downloadErrorReport = (record: ImportRecord) => {
    let errors: { index: number; reason: string }[] = []
    try {
      errors = JSON.parse(record.error_details || '[]')
    } catch {}

    const csvContent = [
      'Row Number,Failure Reason',
      ...errors.map((e) => `${e.index + 1},"${(e.reason || 'Validation error').replace(/"/g, '""')}"`),
    ].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `error_report_${record.file_name.replace(/\.[^/.]+$/, '')}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (!open) return null

  const drawerContent = (
    <>
      <div
        className="fixed inset-0 z-[90] bg-slate-950/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <aside
        className="fixed inset-y-0 right-0 z-[95] flex w-full max-w-lg flex-col bg-surface border-l border-line shadow-2xl animate-in slide-in-from-right duration-250 ease-out"
        role="dialog"
        aria-modal="true"
        aria-label="Import History & Audit Log"
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <History size={16} />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Import History & Audit Log</h2>
              <p className="text-[11px] text-muted">Audited timeline of past CSV/Excel bulk imports</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={fetchHistory}
              disabled={loading}
              className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink transition"
              title="Refresh history"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink transition"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-y-auto gx-scroll p-5">
          {loading && history.length === 0 ? (
            <div className="py-12">
              <Spinner label="Loading persistent import records..." />
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-8 text-center text-muted space-y-2">
              <FileSpreadsheet size={32} className="mx-auto text-slate-400 opacity-60" />
              <div className="text-[13px] font-bold text-ink">No Import History Yet</div>
              <p className="text-[11.5px] max-w-xs mx-auto">
                Bulk contact imports will be recorded here with audit logs, row counts, and downloadable error reports.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((rec) => {
                const isSuccess = rec.status === 'completed'
                const isWarning = rec.status === 'completed_with_errors'
                const isError = rec.status === 'failed'

                return (
                  <div
                    key={rec.id}
                    onClick={() => setSelectedRecord(rec)}
                    className="rounded-xl border border-line bg-surface p-3.5 hover:border-slate-400 hover:shadow-xs transition-all cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileSpreadsheet size={16} className="text-accent shrink-0" />
                        <span className="font-bold text-[13px] text-ink truncate">{rec.file_name}</span>
                      </div>

                      <span
                        className={cx(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider',
                          isSuccess && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30',
                          isWarning && 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30',
                          isError && 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30',
                          rec.status === 'processing' && 'bg-blue-500/15 text-blue-600 border border-blue-500/30'
                        )}
                      >
                        {isSuccess && <CheckCircle2 size={11} />}
                        {isWarning && <AlertTriangle size={11} />}
                        {isError && <XCircle size={11} />}
                        {rec.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Stats metrics */}
                    <div className="grid grid-cols-4 gap-2 text-center text-[11px] bg-surface-2/40 rounded-lg p-2 border border-line/60">
                      <div>
                        <div className="text-muted text-[10px]">Total</div>
                        <div className="font-bold text-ink">{rec.total_rows}</div>
                      </div>
                      <div>
                        <div className="text-muted text-[10px]">Imported</div>
                        <div className="font-bold text-emerald-600">{rec.successful_rows}</div>
                      </div>
                      <div>
                        <div className="text-muted text-[10px]">Skipped</div>
                        <div className="font-bold text-amber-600">{rec.skipped_rows}</div>
                      </div>
                      <div>
                        <div className="text-muted text-[10px]">Failed</div>
                        <div className="font-bold text-rose-600">{rec.failed_rows}</div>
                      </div>
                    </div>

                    {/* Footer timestamp & user */}
                    <div className="flex items-center justify-between text-[11px] text-muted pt-1">
                      <span className="flex items-center gap-1">
                        <Clock size={11} /> {formatDateTime(rec.started_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <User size={11} /> {rec.imported_by || 'Workspace User'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-line bg-surface p-4 shrink-0">
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </aside>

      {/* Details & Error Modal */}
      {selectedRecord && (
        <Modal
          open={Boolean(selectedRecord)}
          onClose={() => setSelectedRecord(null)}
          title={`Import Details: ${selectedRecord.file_name}`}
          size="md"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div className="p-3 rounded-xl bg-surface-2/50 border border-line">
                <span className="text-muted text-[11px] block">Execution Timestamp</span>
                <span className="font-bold text-ink">{formatDateTime(selectedRecord.started_at)}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-2/50 border border-line">
                <span className="text-muted text-[11px] block">Imported By</span>
                <span className="font-bold text-ink">{selectedRecord.imported_by || 'Workspace User'}</span>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-3 space-y-2">
              <div className="text-[12.5px] font-bold text-ink flex items-center justify-between">
                <span>Summary Breakdown</span>
                <span className="text-[11px] text-muted">
                  {selectedRecord.successful_rows} of {selectedRecord.total_rows} rows processed successfully
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${Math.round((selectedRecord.successful_rows / (selectedRecord.total_rows || 1)) * 100)}%` }}
                />
                <div
                  className="bg-amber-500 h-full"
                  style={{ width: `${Math.round((selectedRecord.skipped_rows / (selectedRecord.total_rows || 1)) * 100)}%` }}
                />
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${Math.round((selectedRecord.failed_rows / (selectedRecord.total_rows || 1)) * 100)}%` }}
                />
              </div>
            </div>

            {selectedRecord.failed_rows > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-rose-600 flex items-center gap-1.5">
                    <AlertTriangle size={13} /> {selectedRecord.failed_rows} Validation Errors Detected
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => downloadErrorReport(selectedRecord)}
                    className="text-accent text-[11.5px]"
                  >
                    <Download size={12} /> Download Error Log CSV
                  </Button>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-line">
              <Button size="sm" variant="primary" onClick={() => setSelectedRecord(null)}>
                Done
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )

  return typeof document !== 'undefined' ? createPortal(drawerContent, document.body) : drawerContent
}
