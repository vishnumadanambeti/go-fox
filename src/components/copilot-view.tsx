import React, { useState } from 'react'
import {
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  Mail,
  BarChart2,
  TrendingUp,
  AlertCircle,
  Clock,
  User,
  CheckCircle2,
  PlusCircle,
  RefreshCw,
  Trash2,
  Layers,
  Calendar,
  DollarSign,
  Tag,
} from 'lucide-react'
import { useApp } from '../lib/app-context'
import { Avatar, cx } from './ui'

export type CopilotAction = {
  type: 'created' | 'updated' | 'deleted'
  entity: 'task' | 'contact' | 'deal'
  id: string
  title: string
  details?: Record<string, any>
}

export type CopilotMessage = {
  role: 'user' | 'assistant' | string
  body: string
  sources?: { label: string; href: string }[]
  action?: CopilotAction
}

export function CopilotMessageView({
  message,
  onNavigate,
  onFollowUp,
}: {
  message: CopilotMessage
  onNavigate: (href: string) => void
  onFollowUp?: (prompt: string) => void
}) {
  const { me, toast } = useApp()
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      toast('Copied to clipboard', 'good')
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-2.5 pl-6 animate-in fade-in-50 slide-in-from-bottom-1 duration-200">
        <div className="rounded-2xl rounded-tr-xs bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-[13px] font-medium text-white shadow-xs leading-relaxed max-w-[85%] whitespace-pre-wrap">
          {message.body}
        </div>
        <div className="shrink-0 mt-0.5">
          <Avatar name={me?.name || 'You'} hue={me?.avatar_hue || 215} size={28} />
        </div>
      </div>
    )
  }

  // Parse Assistant Content
  const raw = message.body || ''
  const isEmailDraft = raw.includes('Executive Follow-Up Email Draft') || raw.includes('**Subject:**')

  // Check if message has an action attached or encoded
  const action = message.action

  // Helper to parse links [label](url) and bold **text**
  const renderInlineContent = (text: string) => {
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
    const elements: React.ReactNode[] = []
    let lastIdx = 0
    let match: RegExpExecArray | null

    while ((match = linkRegex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        const textBefore = text.slice(lastIdx, match.index)
        elements.push(...renderBoldSpans(textBefore))
      }
      const label = match[1]
      const href = match[2]
      elements.push(
        <button
          key={`link-${match.index}`}
          type="button"
          onClick={() => onNavigate(href)}
          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer inline-flex items-center gap-0.5"
        >
          {label}
        </button>,
      )
      lastIdx = linkRegex.lastIndex
    }

    if (lastIdx < text.length) {
      elements.push(...renderBoldSpans(text.slice(lastIdx)))
    }

    return elements
  }

  const renderBoldSpans = (text: string) => {
    const parts = text.split('**')
    return parts.map((p, pIdx) => {
      if (pIdx % 2 === 1) {
        return (
          <strong key={pIdx} className="font-bold text-ink">
            {p}
          </strong>
        )
      }
      return <span key={pIdx}>{p}</span>
    })
  }

  // Helper to parse basic markdown bold and bullet markers
  const renderFormattedLine = (line: string, idx: number) => {
    const trimmed = line.trim()
    if (!trimmed) return <div key={idx} className="h-1.5" />

    // Section Heading (e.g. ### 💼 Pipeline & Revenue Telemetry)
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      const heading = trimmed.replace(/^#+\s*/, '')
      return (
        <div key={idx} className="mt-3 mb-2 flex items-center gap-2 border-b border-line/60 pb-1.5 first:mt-0">
          <h4 className="text-[13.5px] font-black tracking-tight text-ink flex items-center gap-1.5">
            {heading}
          </h4>
        </div>
      )
    }

    // Bullet point with Key-Value (e.g. • **Open Pipeline:** **$809,300**)
    if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const itemContent = trimmed.replace(/^[•\-*]\s*/, '')
      return (
        <div key={idx} className="my-1 flex items-start gap-2 text-[12.5px] leading-relaxed">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
          <div className="flex-1 text-ink">{renderInlineContent(itemContent)}</div>
        </div>
      )
    }

    // Numbered list item (e.g. 1. Navigate...)
    if (/^\d+\.\s/.test(trimmed)) {
      const num = trimmed.match(/^(\d+)\.\s/)?.[1]
      const text = trimmed.replace(/^\d+\.\s*/, '')
      return (
        <div key={idx} className="my-1 flex items-start gap-2.5 text-[12.5px] leading-relaxed">
          <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-500/25">
            {num}
          </span>
          <div className="flex-1 text-ink">{renderInlineContent(text)}</div>
        </div>
      )
    }

    // Standard paragraph with link & bold parsing
    return (
      <p key={idx} className="my-1 text-[12.5px] leading-relaxed text-ink/90">
        {renderInlineContent(trimmed)}
      </p>
    )
  }

  return (
    <div className="flex items-start gap-2.5 pr-2 animate-in fade-in-50 slide-in-from-bottom-2 duration-300">
      {/* Bot Icon */}
      <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-2xs mt-0.5">
        <Sparkles size={14} className="animate-spin-slow" />
      </div>

      <div className="flex-1 min-w-0">
        {/* Action Result Card if Copilot executed a Mutation */}
        {action && (
          <div className={cx(
            'mb-3 rounded-2xl border p-3.5 shadow-sm transition-all',
            action.type === 'created' && 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100',
            action.type === 'updated' && 'border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-100',
            action.type === 'deleted' && 'border-rose-500/40 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100',
          )}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={cx(
                  'flex size-6 items-center justify-center rounded-lg text-white shadow-2xs',
                  action.type === 'created' && 'bg-emerald-600',
                  action.type === 'updated' && 'bg-blue-600',
                  action.type === 'deleted' && 'bg-rose-600',
                )}>
                  {action.type === 'created' ? <CheckCircle2 size={13} /> : action.type === 'updated' ? <RefreshCw size={12} /> : <Trash2 size={12} />}
                </span>
                <span className="text-[12px] font-bold uppercase tracking-wider">
                  {action.entity} {action.type}
                </span>
              </div>
              <span className="text-[11px] font-semibold opacity-75">Live Synced</span>
            </div>

            <div className="mt-2 text-[13px] font-bold text-ink">
              {action.title}
            </div>

            {action.details && (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                {Object.entries(action.details).map(([k, v]) => (
                  <span key={k} className="rounded-md border border-line/60 bg-surface/70 px-2 py-0.5 font-medium text-ink">
                    <span className="opacity-60">{k}:</span> {String(v)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl rounded-tl-xs border border-line bg-surface p-4 shadow-2xs transition-all hover:border-indigo-500/30">
          {isEmailDraft ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <span className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                  <Mail size={15} className="text-indigo-600" /> Executive Email Template
                </span>
                <button
                  type="button"
                  onClick={() => copyText(raw.replace(/^###[^\n]+\n/i, ''))}
                  className="flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-indigo-500 hover:text-indigo-600 transition cursor-pointer shadow-2xs"
                  title="Copy email draft"
                >
                  {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy Draft'}</span>
                </button>
              </div>
              <div className="rounded-xl border border-line/70 bg-surface-2/40 p-3.5 text-[12.5px] leading-relaxed font-sans text-ink space-y-2 whitespace-pre-wrap">
                {raw.replace(/^###[^\n]+\n/i, '').trim()}
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              {raw.split('\n').map((line, idx) => renderFormattedLine(line, idx))}
            </div>
          )}

          {/* Action Navigation Buttons */}
          {message.sources && message.sources.length > 0 && (
            <div className="mt-3.5 pt-3 border-t border-line/60 flex flex-wrap gap-2">
              {message.sources.map((src) => (
                <button
                  key={src.href}
                  type="button"
                  onClick={() => onNavigate(src.href)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/25 bg-indigo-50/60 dark:bg-indigo-950/40 px-3 py-1.5 text-[11.5px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 hover:border-indigo-500 transition shadow-2xs cursor-pointer group"
                >
                  <span>{src.label}</span>
                  <ArrowRight size={12} className="text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
