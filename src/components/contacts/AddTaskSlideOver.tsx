import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  CheckSquare,
  User,
  Calendar,
  Clock,
  Tag,
  Building2,
  AlertCircle,
  Check,
  Plus,
} from 'lucide-react'
import { Button, cx } from '../ui'
import { useApp } from '../../lib/app-context'
import { post } from '../../lib/api'

export function AddTaskSlideOver({
  open,
  onClose,
  contact,
  onTaskCreated,
}: {
  open: boolean
  onClose: () => void
  contact: { id: string; first_name?: string; last_name?: string; company_id?: string; company_name?: string } | null
  onTaskCreated?: () => void
}) {
  const { meta, toast } = useApp()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('task')
  const [priority, setPriority] = useState('medium')
  const [status, setStatus] = useState('open')
  const [assigneeId, setAssigneeId] = useState(meta?.currentUser?.id || '')
  const [dueDate, setDueDate] = useState('')
  const [dueTime, setDueTime] = useState('')
  const [tags, setTags] = useState('')
  const [saving, setSaving] = useState(false)
  const [validationError, setValidationError] = useState('')

  const fullName = contact
    ? `${contact.first_name ?? ''} ${contact.last_name ?? ''}`.trim() || 'Selected Contact'
    : ''

  const company = meta?.companies.find((c) => c.id === contact?.company_id)

  useEffect(() => {
    if (open) {
      setTitle('')
      setDescription('')
      setType('task')
      setPriority('medium')
      setStatus('open')
      setAssigneeId(meta?.currentUser?.id || meta?.users[0]?.id || '')
      // Default due date to tomorrow
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      setDueDate(tomorrow.toISOString().split('T')[0])
      setDueTime('17:00')
      setTags('')
      setValidationError('')
    }
  }, [open, contact, meta])

  const handleSave = async (createAnother = false) => {
    if (!title.trim()) {
      setValidationError('Task title is mandatory.')
      return
    }
    if (!contact?.id) {
      setValidationError('No contact reference associated.')
      return
    }

    setSaving(true)
    setValidationError('')

    try {
      const fullDue = dueDate ? (dueTime ? `${dueDate}T${dueTime}:00` : dueDate) : undefined

      // 1. Create task in persistent database
      await post('/api/resources/tasks', {
        title: title.trim(),
        description: description.trim() || undefined,
        type,
        priority,
        status,
        assignee_id: assigneeId || undefined,
        owner_id: meta?.currentUser?.id,
        due_date: fullDue,
        related_type: 'contact',
        related_id: contact.id,
        tags: tags.trim() || undefined,
      })

      // 2. Log activity in contact timeline
      await post('/api/resources/activities', {
        entity_type: 'contact',
        entity_id: contact.id,
        activity_type: 'task',
        title: `Task created: ${title.trim()}`,
        description: `Priority: ${priority.toUpperCase()} · Due: ${dueDate || 'Not set'} · Assigned to: ${meta?.users.find((u) => u.id === assigneeId)?.name || 'Team member'}`,
      }).catch(() => {})

      toast(`Task "${title.trim()}" created and linked to ${fullName}.`, 'good')

      if (onTaskCreated) {
        onTaskCreated()
      }

      if (createAnother) {
        setTitle('')
        setDescription('')
        setTags('')
      } else {
        onClose()
      }
    } catch (err: any) {
      setValidationError(err?.message || 'Could not save task.')
    } finally {
      setSaving(false)
    }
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
        aria-label="Create Contact Task"
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-orange-500/15 text-[#FF641E]">
              <CheckSquare size={16} />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Create Contact Task</h2>
              <p className="text-[11px] text-muted">
                Task will be linked to <span className="font-semibold text-ink">{fullName}</span> and synchronized globally
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <div className="min-h-0 flex-1 overflow-y-auto gx-scroll p-5 space-y-4">
          {validationError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-3 text-[12px] text-rose-600">
              <AlertCircle size={15} className="shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Contact Association Chip */}
          <div className="rounded-xl border border-line bg-surface-2/40 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-accent text-xs font-bold">
                {fullName.slice(0, 2).toUpperCase() || 'CT'}
              </div>
              <div>
                <div className="text-[12.5px] font-bold text-ink">{fullName}</div>
                <div className="text-[10.5px] text-muted">Associated Contact • Primary Context</div>
              </div>
            </div>
            {company?.name && (
              <span className="flex items-center gap-1 rounded-md bg-surface px-2 py-0.5 text-[11px] font-medium text-muted border border-line">
                <Building2 size={11} /> {company.name}
              </span>
            )}
          </div>

          {/* Task Title */}
          <div>
            <label className="block text-[12px] font-bold text-ink mb-1">
              Task Title <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              className="gx-input w-full text-[13px] font-medium h-9"
              placeholder="e.g., Follow up on enterprise proposal and pricing sheet"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                if (validationError) setValidationError('')
              }}
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[12px] font-bold text-ink mb-1">Description / Notes</label>
            <textarea
              className="gx-input w-full text-[12.5px] min-h-[72px]"
              placeholder="Add briefing notes, context, or discussion agenda items..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Type & Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-bold text-ink mb-1">Task Type</label>
              <select
                className="gx-select w-full text-[12px] h-9"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="task">General Task</option>
                <option value="call">Phone Call</option>
                <option value="email">Email Follow-up</option>
                <option value="meeting">Meeting / Demo</option>
                <option value="follow_up">Quarterly Review</option>
              </select>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-ink mb-1">Priority</label>
              <select
                className="gx-select w-full text-[12px] h-9"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent (SLA)</option>
              </select>
            </div>
          </div>

          {/* Assignee & Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-bold text-ink mb-1">Assigned User</label>
              <select
                className="gx-select w-full text-[12px] h-9"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                {meta?.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-ink mb-1">Status</label>
              <select
                className="gx-select w-full text-[12px] h-9"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Due Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-bold text-ink mb-1 flex items-center gap-1">
                <Calendar size={12} /> Due Date
              </label>
              <input
                type="date"
                className="gx-input w-full text-[12px] h-9"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-ink mb-1 flex items-center gap-1">
                <Clock size={12} /> Due Time
              </label>
              <input
                type="time"
                className="gx-input w-full text-[12px] h-9"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-[11.5px] font-bold text-ink mb-1 flex items-center gap-1">
              <Tag size={12} /> Tags
            </label>
            <input
              type="text"
              className="gx-input w-full text-[12px] h-9"
              placeholder="e.g. renewal, urgent, high-value (comma separated)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-line bg-surface p-4 shrink-0">
          <Button size="sm" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="text-muted hover:text-ink hidden sm:inline-flex"
            >
              <Plus size={13} /> Save & Create Another
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleSave(false)}
              loading={saving}
              className="bg-[#FF641E] hover:bg-[#E55515]"
            >
              <Check size={14} /> Save Task
            </Button>
          </div>
        </div>
      </aside>
    </>
  )

  return typeof document !== 'undefined' ? createPortal(drawerContent, document.body) : drawerContent
}
