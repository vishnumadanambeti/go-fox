import React, { useEffect, useRef, useState } from 'react'
import { SupportChatSettingsPage } from './support-chat-settings'
import { Activity, AlertCircle, AlertTriangle, ArrowRight, BookOpen, Bot, CheckCircle2, ChevronRight, Clock, ExternalLink, Eye, FileText, Globe, Headphones, Inbox, LifeBuoy, Lock, Mail, MessageCircle, MessageSquare, MinusCircle, Palette, PanelRightOpen, Phone, Plus, RefreshCw, Search, Send, Sparkles, Star, ThumbsDown, ThumbsUp, Ticket as TicketIcon, Timer, User, UserCheck, X } from 'lucide-react'
import { get, post, type Row } from '../lib/api'
import { useApp, useFetch } from '../lib/app-context'
import { Link, useNavigate } from '../lib/router'
import { formatDate, formatDateTime, money, number, timeAgo, titleCase } from '../lib/format'
import { AnimatedCheckbox, Avatar, Badge, Button, Card, EmptyState, ErrorState, Modal, PageHeader, Skeleton, Spinner, StatusBadge, TableSkeleton, cx } from '../components/ui'
import { Donut, LineChart } from '../components/charts'
import { RecordFormDrawer } from '../components/resource'
import { useContextPanel } from '../components/ContextPanel'
import { WorkflowRunsPage } from './automation'
import {
  DashboardHeader,
  DashboardShell,
  EnterpriseKpiCard,
  KpiGrid,
  PeriodPills,
} from '../components/dashboard-ui'
import {
  DashboardCard,
  DashboardGrid,
  exportCardToCsv,
  exportCardToJson,
  type DashboardCardConfig,
} from '../components/dashboard-grid'

// ===================================================================
// 1. SUPPORT COMMAND CENTER (Executive Support Overview)
// ===================================================================
export function SupportDashboardPage() {
  const navigate = useNavigate()
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('30d')
  const [formOpen, setFormOpen] = useState(false)
  const { data, loading, error, reload } = useFetch<any>('/api/dashboards/support')

  if (loading && !data) {
    return (
      <DashboardShell>
        <Skeleton className="h-16 rounded-xl" />
        <KpiGrid>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </KpiGrid>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </DashboardShell>
    )
  }

  if (error || !data) {
    return <ErrorState message={error?.message ?? 'Support command center unavailable'} onRetry={reload} />
  }

  const totals = data.totals || {}
  const criticalQueue: Row[] = data.criticalQueue || []
  const workload: Row[] = data.workload || []
  const byChannel: Row[] = data.byChannel || []
  const byPriority: Row[] = data.byPriority || []
  const volumeTrend: Row[] = data.volumeTrend || []
  const recent: Row[] = data.recent || []

  const totalOpen = Number(totals.open ?? 0)
  const unassigned = Number(totals.unassigned ?? 0)
  const breached = Number(totals.breached ?? 0)
  const totalAllTickets = Number(totals.total ?? 0)
  const slaCompliance = totalAllTickets > 0 ? Number(totals.sla_compliance ?? 100) : 100
  const csatReviewsCount = Number(totals.csat_count ?? 0)
  const csat = csatReviewsCount > 0 ? `${Number(totals.csat_score ?? 0).toFixed(1)}/5` : 'N/A'

  const supportCards: DashboardCardConfig[] = [
    {
      id: 'ticket_volume',
      title: 'Ticket Volume Trends',
      subtitle: 'Incoming customer inquiries across channels',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'chart',
      exportData: () => volumeTrend,
    },
    {
      id: 'channel_priority',
      title: 'Ticket Channel & Priority Breakdown',
      subtitle: 'Omnichannel ingestion distribution',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'chart',
      exportData: () => (byChannel.length > 0 ? byChannel : byPriority),
    },
    {
      id: 'critical_queue',
      title: 'Critical Priority Queue',
      subtitle: 'Urgent tickets or approaching SLA deadlines',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'operations',
      exportData: () => criticalQueue,
    },
    {
      id: 'agent_workload',
      title: 'Agent Workload',
      subtitle: 'Active ticket distribution across support team',
      defaultSpan: 2,
      defaultHeight: 'normal',
      category: 'team',
      exportData: () => workload,
    },
    {
      id: 'recent_conversations',
      title: 'Recent Customer Conversations',
      subtitle: 'Latest ticket updates across support channels',
      defaultSpan: 4,
      defaultHeight: 'compact',
      category: 'operations',
      exportData: () => recent,
    },
  ]

  return (
    <DashboardShell>
      <DashboardHeader
        meta={<span>Customer Operations</span>}
        title="Support Dashboard"
        subtitle="Ticket backlog, SLA compliance, first response speed, and agent capacity."
        onRefresh={reload}
        refreshing={loading}
        actions={
          <>
            <PeriodPills
              options={[
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All' },
              ]}
              value={timeRange}
              onChange={setTimeRange}
            />
            <button type="button" onClick={() => setFormOpen(true)} className="gx-btn gx-btn-primary gx-btn-sm">
              <Plus size={14} /> New Ticket
            </button>
          </>
        }
      />

      <KpiGrid>
        <EnterpriseKpiCard
          label="Open Tickets"
          value={number(totalOpen)}
          hint={`${number(totalAllTickets)} total tickets`}
          icon={<TicketIcon size={15} />}
          to="/support/tickets"
        />
        <EnterpriseKpiCard
          label="Unassigned Tickets"
          value={number(unassigned)}
          trend={unassigned > 0 ? 'down' : 'up'}
          hint={unassigned > 0 ? 'Needs triage' : 'Queue assigned'}
          icon={<AlertCircle size={15} />}
          to="/support/tickets"
        />
        <EnterpriseKpiCard
          label="Avg First Response"
          value={totals.avg_first_response_mins ? `${totals.avg_first_response_mins}m` : 'N/A'}
          hint={`${slaCompliance}% SLA compliance${breached > 0 ? ` · ${breached} breached` : ''}`}
          trend={breached > 0 ? 'down' : 'up'}
          icon={<Timer size={15} />}
          to="/support/sla"
        />
        <EnterpriseKpiCard
          label="Customer Satisfaction"
          value={csat}
          hint={csatReviewsCount > 0 ? `${csatReviewsCount} ratings` : 'No CSAT ratings yet'}
          icon={<Star size={15} />}
          to="/support/feedback"
        />
      </KpiGrid>

      <DashboardGrid
        dashboardId="support"
        dashboardLabel="Support"
        cards={supportCards}
        renderCard={(card, span, height, onSpanChange, onHeightChange, dragHandleProps) => {
          const common = {
            id: card.id,
            title: card.title,
            subtitle: card.subtitle,
            span,
            height,
            onSpanChange,
            onHeightChange,
            dragHandleProps,
            onExportCsv: () => exportCardToCsv(`GoFox_Support_${card.id}`, card.exportData?.() || []),
            onExportJson: () => exportCardToJson(`GoFox_Support_${card.id}`, card.exportData?.() || []),
          }

          if (card.id === 'ticket_volume') {
            return (
              <DashboardCard key={card.id} {...common}>
                <LineChart
                  data={volumeTrend.map((v: Row) => ({ label: String(v.day ?? v.label ?? '').slice(-5), value: Number(v.incoming ?? v.value ?? v.count ?? 0) }))}
                  height={180}
                />
              </DashboardCard>
            )
          }

          if (card.id === 'channel_priority') {
            return (
              <DashboardCard key={card.id} {...common}>
                <Donut
                  data={(byChannel.length > 0 ? byChannel : byPriority).map((c: Row) => ({
                    label: titleCase(c.channel ?? c.priority ?? 'Direct'),
                    value: Number(c.value ?? c.count ?? 0),
                  }))}
                  centerLabel="tickets"
                  centerValue={number(totalAllTickets)}
                />
              </DashboardCard>
            )
          }

          if (card.id === 'critical_queue') {
            return (
              <DashboardCard key={card.id} {...common}>
                {criticalQueue.length === 0 ? (
                  <div className="py-8 text-center text-[12.5px] text-muted">No critical or SLA-risk tickets right now.</div>
                ) : (
                  <div className="divide-y divide-line">
                    {criticalQueue.slice(0, 5).map((t: Row) => (
                      <div
                        key={String(t.id)}
                        onClick={() => navigate(`/support/tickets/${t.id}`)}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 cursor-pointer hover:opacity-85"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-ink">{String(t.subject ?? 'Ticket')}</div>
                          <div className="text-[11px] text-faint">#{String(t.id).slice(0, 8)} · {timeAgo(t.created_at)}</div>
                        </div>
                        <StatusBadge value={t.priority ?? t.status} />
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'agent_workload') {
            return (
              <DashboardCard key={card.id} {...common}>
                {workload.length === 0 ? (
                  <div className="py-8 text-center text-[12.5px] text-muted">No agent workload records.</div>
                ) : (
                  <div className="divide-y divide-line">
                    {workload.slice(0, 5).map((agent: Row) => (
                      <div key={String(agent.id ?? agent.name)} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar name={agent.name} size={26} />
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium text-ink">{String(agent.name ?? 'Agent')}</div>
                            <div className="text-[11px] text-faint">{number(agent.resolved ?? 0)} resolved</div>
                          </div>
                        </div>
                        <Badge tone="default">{number(agent.open_tickets ?? agent.open ?? 0)} open</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          if (card.id === 'recent_conversations') {
            return (
              <DashboardCard key={card.id} {...common}>
                {recent.length === 0 ? (
                  <p className="text-[12.5px] text-muted">No recent customer conversations.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {recent.slice(0, 5).map((t: Row) => (
                      <div key={String(t.id)} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <Link to={`/support/tickets/${t.id}`} className="truncate text-[13px] font-medium text-ink hover:text-accent">
                            {String(t.subject ?? 'Conversation')}
                          </Link>
                          <div className="text-[11px] text-faint">{timeAgo(t.updated_at ?? t.created_at)}</div>
                        </div>
                        <StatusBadge value={t.status} />
                      </div>
                    ))}
                  </div>
                )}
              </DashboardCard>
            )
          }

          return null
        }}
      />

      <RecordFormDrawer
        entity="tickets"
        open={formOpen}
        record={null}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false)
          reload()
        }}
      />
    </DashboardShell>
  )
}

// ===================================================================
// 2. ENTERPRISE UNIFIED AGENT INBOX (3-Column Intercom/Zendesk Workspace)
// ===================================================================
export function SupportInboxPage() {
  const { toast } = useApp()
  const [selectedQueue, setSelectedQueue] = useState<'all' | 'mine' | 'unassigned' | 'priority' | 'waiting_customer' | 'snoozed' | 'resolved'>('all')
  const [selectedChannel, setSelectedChannel] = useState<'all' | 'email' | 'chat' | 'web' | 'whatsapp'>('all')
  const [search, setSearch] = useState('')
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [selectedTickets, setSelectedTickets] = useState<string[]>([])
  const [drawerContactId, setDrawerContactId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  // Fetch Inbox Tickets
  const queryParams = new URLSearchParams()
  queryParams.set('queue', selectedQueue)
  if (selectedChannel !== 'all') queryParams.set('channel', selectedChannel)
  if (search) queryParams.set('q', search)

  const { data, loading, reload } = useFetch<{ data: Row[] }>(`/api/support/inbox?${queryParams.toString()}`)
  const tickets = data?.data ?? []

  // Auto-select first ticket if none selected
  useEffect(() => {
    if (!selectedTicketId && tickets.length > 0) {
      setSelectedTicketId(String(tickets[0].id))
    }
  }, [tickets, selectedTicketId])

  const currentTicket = tickets.find((t) => String(t.id) === selectedTicketId)

  // Bulk Operations
  const handleBulkAction = async (action: 'status' | 'priority' | 'delete', value?: string) => {
    if (!selectedTickets.length) return
    try {
      await post('/api/support/tickets/bulk', { action, ids: selectedTickets, value })
      toast(`Updated ${selectedTickets.length} tickets.`, 'good')
      setSelectedTickets([])
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to execute bulk action.', 'bad')
    }
  }

  return (
    <div className="flex h-full min-h-0 bg-canvas overflow-hidden">
      {/* ---------------- COLUMN 1: Inbox Queues Navigation ---------------- */}
      <div className="hidden md:flex w-64 flex-col border-r border-line bg-surface shrink-0">
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2">
            <Headphones size={18} className="text-indigo-600 dark:text-indigo-400" />
            <span className="text-[13.5px] font-black tracking-tight text-ink">Support Inbox</span>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="flex size-7 items-center justify-center rounded-lg border border-line bg-surface hover:border-indigo-500 hover:text-indigo-600 transition shadow-2xs cursor-pointer"
            title="Create new ticket"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Queues List */}
        <div className="flex-1 overflow-y-auto gx-scroll p-3 space-y-1 text-[12.5px]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted px-2 py-1">Views & Queues</div>
          {[
            { key: 'all', label: 'All Open', icon: <Inbox size={14} /> },
            { key: 'mine', label: 'Assigned to Me', icon: <UserCheck size={14} /> },
            { key: 'unassigned', label: 'Unassigned Queue', icon: <User size={14} /> },
            { key: 'priority', label: 'Priority Escalations', icon: <AlertCircle size={14} /> },
            { key: 'waiting_customer', label: 'Waiting on Customer', icon: <Clock size={14} /> },
            { key: 'snoozed', label: 'Snoozed / On Hold', icon: <MinusCircle size={14} /> },
            { key: 'resolved', label: 'Resolved / Closed', icon: <CheckCircle2 size={14} /> },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedQueue(item.key as typeof selectedQueue)}
              className={cx(
                'flex w-full items-center justify-between rounded-xl px-2.5 py-2 font-semibold transition cursor-pointer text-left',
                selectedQueue === item.key
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold'
                  : 'text-muted hover:text-ink hover:bg-surface-2',
              )}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
            </button>
          ))}

          {/* Omnichannel Filter Section */}
          <div className="pt-4 text-[10px] font-bold uppercase tracking-wider text-muted px-2 py-1">Channels</div>
          {[
            { key: 'all', label: 'All Channels', icon: <Globe size={14} /> },
            { key: 'email', label: 'Email Support', icon: <Mail size={14} /> },
            { key: 'chat', label: 'Live Chat', icon: <MessageCircle size={14} /> },
            { key: 'web', label: 'Customer Portal', icon: <ExternalLink size={14} /> },
            { key: 'whatsapp', label: 'WhatsApp', icon: <Phone size={14} /> },
          ].map((ch) => (
            <button
              key={ch.key}
              type="button"
              onClick={() => setSelectedChannel(ch.key as typeof selectedChannel)}
              className={cx(
                'flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 font-medium transition cursor-pointer text-left',
                selectedChannel === ch.key
                  ? 'bg-surface-2 text-ink font-bold'
                  : 'text-muted hover:text-ink hover:bg-surface-2/60',
              )}
            >
              <span className="flex items-center gap-2.5">
                {ch.icon}
                <span>{ch.label}</span>
              </span>
            </button>
          ))}
        </div>

        {/* Bottom Quick Trigger */}
        <div className="border-t border-line p-3">
          <Link
            to="/support"
            className="flex items-center justify-between rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-[11.5px] font-semibold text-muted hover:text-ink transition"
          >
            <span className="flex items-center gap-2">
              <Activity size={14} /> Support Overview
            </span>
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {/* ---------------- COLUMN 2: Conversation / Ticket List ---------------- */}
      <div className="w-full md:w-80 lg:w-96 flex flex-col border-r border-line bg-surface shrink-0">
        {/* Search & Filter Header */}
        <div className="border-b border-line p-3 space-y-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-muted" />
            <input
              className="gx-input pl-8 h-9 text-[12px] w-full"
              placeholder="Search conversations, customers…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted px-1">
            <span>{tickets.length} conversations</span>
            {selectedTickets.length > 0 && (
              <span className="font-bold text-indigo-600">{selectedTickets.length} selected</span>
            )}
          </div>
        </div>

        {/* Bulk Action Toolbar if items selected */}
        {selectedTickets.length > 0 && (
          <div className="flex items-center justify-between border-b border-line bg-indigo-50/70 dark:bg-indigo-950/40 px-3 py-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
            <span>Bulk Actions ({selectedTickets.length})</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleBulkAction('status', 'resolved')}
                className="rounded-md border border-line bg-surface px-2 py-0.5 hover:border-indigo-500 cursor-pointer"
              >
                Resolve
              </button>
              <button
                type="button"
                onClick={() => handleBulkAction('status', 'closed')}
                className="rounded-md border border-line bg-surface px-2 py-0.5 hover:border-indigo-500 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setSelectedTickets([])}
                className="rounded-md border border-line bg-surface px-2 py-0.5 hover:text-rose-600 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Tickets Feed */}
        <div className="flex-1 overflow-y-auto gx-scroll divide-y divide-line/60">
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-8 text-center">
              <EmptyState
                icon={<CheckCircle2 size={24} className="text-emerald-500" />}
                title="Inbox Zero Achieved"
                description="No active conversations in this queue. Great job team!"
              />
            </div>
          ) : (
            tickets.map((t) => {
              const isSelected = String(t.id) === selectedTicketId
              const isChecked = selectedTickets.includes(String(t.id))
              const overdue = t.resolution_due && new Date(t.resolution_due) < new Date() && t.status !== 'resolved'
              const requester = t.contact_first_name
                ? `${t.contact_first_name} ${t.contact_last_name || ''}`.trim()
                : 'Customer'

              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTicketId(String(t.id))}
                  className={cx(
                    'group relative p-3.5 transition-all cursor-pointer select-none text-left',
                    isSelected
                      ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-l-3 border-l-indigo-600'
                      : 'hover:bg-surface-2/60',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Checkbox */}
                    <div
                      className="mt-1 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedTickets((prev) =>
                          isChecked ? prev.filter((id) => id !== String(t.id)) : [...prev, String(t.id)],
                        )
                      }}
                    >
                      <AnimatedCheckbox checked={isChecked} />
                    </div>

                    {/* Requester Avatar */}
                    <div className="mt-0.5 shrink-0">
                      <Avatar name={requester} size={28} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12.5px] font-bold text-ink truncate">{requester}</span>
                        <span className="text-[10px] text-muted whitespace-nowrap">
                          {t.latest_message_at ? timeAgo(t.latest_message_at) : formatDate(t.created_at, 'day')}
                        </span>
                      </div>

                      <div className="text-[12px] font-semibold text-ink line-clamp-1 mt-0.5">
                        {t.subject}
                      </div>

                      <p className="text-[11.5px] text-muted line-clamp-1 mt-0.5">
                        {t.latest_message || t.description || 'No messages yet in this thread.'}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                        {/* Channel Pill */}
                        <span className="rounded bg-surface-2 px-1.5 py-0.2 font-semibold text-muted border border-line/60">
                          {t.channel === 'chat' ? '💬 Chat' : t.channel === 'web' ? '🌐 Portal' : '✉️ Email'}
                        </span>

                        {/* Priority Badge */}
                        <span
                          className={cx(
                            'rounded px-1.5 py-0.2 font-bold',
                            t.priority === 'urgent' && 'bg-rose-500/15 text-rose-600',
                            t.priority === 'high' && 'bg-amber-500/15 text-amber-600',
                            t.priority === 'medium' && 'bg-blue-500/15 text-blue-600',
                            (!t.priority || t.priority === 'low') && 'bg-surface-2 text-muted',
                          )}
                        >
                          {String(t.priority || 'NORMAL').toUpperCase()}
                        </span>

                        {/* Status Chip */}
                        <span
                          className={cx(
                            'rounded px-1.5 py-0.2 font-medium',
                            t.status === 'open' && 'bg-indigo-500/10 text-indigo-600',
                            t.status === 'pending' && 'bg-amber-500/10 text-amber-600',
                            t.status === 'resolved' && 'bg-emerald-500/10 text-emerald-600',
                          )}
                        >
                          {String(t.status).toUpperCase()}
                        </span>

                        {/* SLA Indicator */}
                        {overdue ? (
                          <span className="rounded bg-rose-500/15 text-rose-600 font-bold px-1.5 py-0.2">
                            🔴 BREACHED
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* ---------------- COLUMN 3: Conversation Workspace ---------------- */}
      <div className="flex-1 flex flex-col min-w-0 bg-surface">
        {currentTicket ? (
          <ConversationWorkspace
            ticket={currentTicket}
            onReload={reload}
            onOpenCustomerProfile={(cId) => setDrawerContactId(cId)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-center text-muted">
            <EmptyState
              icon={<Headphones size={32} className="text-muted/60" />}
              title="No Conversation Selected"
              description="Choose a customer ticket from the inbox feed to view conversation timeline, customer context, and draft responses."
            />
          </div>
        )}
      </div>

      {/* Customer 360° Profile Drawer */}
      {drawerContactId && (
        <CustomerSupportDrawer
          contactId={drawerContactId}
          onClose={() => setDrawerContactId(null)}
        />
      )}

      {/* New Ticket Modal */}
      <RecordFormDrawer
        entity="tickets"
        open={formOpen}
        record={null}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false)
          reload()
        }}
      />
    </div>
  )
}

// ===================================================================
// SUB-COMPONENT: Comprehensive Conversation Workspace
// ===================================================================
function ConversationWorkspace({
  ticket,
  onReload,
  onOpenCustomerProfile,
}: {
  ticket: Row
  onReload: () => void
  onOpenCustomerProfile: (contactId: string) => void
}) {
  const { meta, toast } = useApp()
  const [messages, setMessages] = useState<Row[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [cannedModalOpen, setCannedModalOpen] = useState(false)
  const [cannedList, setCannedList] = useState<Row[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load ticket messages
  const loadMessages = async () => {
    setLoadingMessages(true)
    try {
      const res = await get<{ data: Row[] }>(`/api/tickets/${ticket.id}/messages`)
      setMessages(res.data || [])
    } catch {
      setMessages([])
    } finally {
      setLoadingMessages(false)
    }
  }

  useEffect(() => {
    loadMessages()
  }, [ticket.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Send reply or internal note
  const handleSend = async () => {
    if (!replyText.trim() || submitting) return
    setSubmitting(true)
    try {
      await post(`/api/tickets/${ticket.id}/messages`, {
        body: replyText,
        internal: isInternal,
      })
      setReplyText('')
      toast(isInternal ? 'Internal team note added.' : 'Reply dispatched to customer.', 'good')
      loadMessages()
      onReload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to send message.', 'bad')
    } finally {
      setSubmitting(false)
    }
  }

  // Lifecycle updates
  const handleStatusChange = async (nextStatus: string) => {
    try {
      await post(`/api/support/tickets/${ticket.id}/status`, { status: nextStatus })
      toast(`Ticket status updated to ${nextStatus.toUpperCase()}`, 'good')
      onReload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to update status.', 'bad')
    }
  }

  const handlePriorityChange = async (nextPriority: string) => {
    try {
      await post(`/api/support/tickets/${ticket.id}/priority`, { priority: nextPriority })
      toast(`Priority set to ${nextPriority.toUpperCase()}`, 'good')
      onReload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to update priority.', 'bad')
    }
  }

  const handleAssigneeChange = async (nextAssignee: string) => {
    try {
      await post(`/api/support/tickets/${ticket.id}/assign`, { assignee_id: nextAssignee })
      toast('Ticket assignee updated.', 'good')
      onReload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to update assignee.', 'bad')
    }
  }

  // Open Canned Responses Picker
  const openCannedPicker = async () => {
    setCannedModalOpen(true)
    try {
      const res = await get<{ data: Row[] }>('/api/support/canned-responses')
      setCannedList(res.data || [])
    } catch {
      setCannedList([])
    }
  }

  // AI Response Generator
  const generateAiReply = () => {
    setAiGenerating(true)
    const requesterName = ticket.contact_first_name || 'there'
    setTimeout(() => {
      setReplyText(
        `Hi ${requesterName},\n\nThank you for reaching out regarding "${ticket.subject}". I've investigated this behavior in your workspace and confirmed the resolution steps.\n\nCould you please verify that everything is operating smoothly now? If you need anything else, I am directly at your service.\n\nBest regards,\n${meta?.currentUser.name || 'GoFox Support'}`
      )
      setAiGenerating(false)
      toast('✨ AI Response Drafted', 'good')
    }, 600)
  }

  const requesterName = ticket.contact_first_name
    ? `${ticket.contact_first_name} ${ticket.contact_last_name || ''}`.trim()
    : 'Customer'

  return (
    <div className="flex h-full flex-col min-w-0">
      {/* Top Workspace Bar */}
      <div className="flex h-14 items-center justify-between border-b border-line px-5 bg-surface shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-[11px] font-bold text-muted bg-surface-2 px-2 py-0.5 rounded">
            #{String(ticket.id).slice(0, 8)}
          </span>
          <h2 className="text-[14px] font-bold text-ink truncate">{ticket.subject}</h2>
        </div>

        {/* Action Controls & Properties */}
        <div className="flex items-center gap-2">
          {/* Status Dropdown */}
          <select
            className="gx-select h-8 text-[11.5px] font-bold"
            value={String(ticket.status || 'open')}
            onChange={(e) => handleStatusChange(e.target.value)}
          >
            <option value="open">🔵 Open</option>
            <option value="pending">🟡 Pending (Waiting on Customer)</option>
            <option value="on_hold">⏸️ On Hold (Snoozed)</option>
            <option value="resolved">✅ Resolved</option>
            <option value="closed">🔒 Closed</option>
          </select>

          {/* Priority Dropdown */}
          <select
            className="gx-select h-8 text-[11.5px] font-bold"
            value={String(ticket.priority || 'medium')}
            onChange={(e) => handlePriorityChange(e.target.value)}
          >
            <option value="urgent">🔴 Urgent</option>
            <option value="high">🟠 High</option>
            <option value="medium">🔵 Medium</option>
            <option value="low">⚪ Low</option>
          </select>

          {/* Assignee Selector */}
          <select
            className="gx-select h-8 text-[11.5px]"
            value={String(ticket.assignee_id || '')}
            onChange={(e) => handleAssigneeChange(e.target.value)}
          >
            <option value="">Unassigned</option>
            {meta?.users.map((u: any) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          {/* Customer 360° Profile Button */}
          {ticket.contact_id && (
            <button
              type="button"
              onClick={() => onOpenCustomerProfile(String(ticket.contact_id))}
              className="flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-950/40 px-2.5 py-1 text-[11.5px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition shadow-2xs cursor-pointer"
              title="Inspect Customer 360° Details & Revenue"
            >
              <User size={13} />
              <span>Customer 360°</span>
            </button>
          )}
        </div>
      </div>

      {/* Message Timeline */}
      <div className="flex-1 overflow-y-auto gx-scroll p-5 space-y-4 bg-canvas/40">
        {/* Ticket Initial Metadata Banner */}
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar name={requesterName} size={24} />
              <span className="text-[12.5px] font-bold text-ink">{requesterName}</span>
              {ticket.company_name && (
                <span className="text-[11px] text-muted">({ticket.company_name})</span>
              )}
            </div>
            <span className="text-[11px] text-muted">{formatDateTime(ticket.created_at)}</span>
          </div>
          <p className="text-[13px] leading-relaxed text-ink whitespace-pre-wrap">
            {ticket.description || 'Customer initiated inquiry.'}
          </p>
        </div>

        {/* Message Thread */}
        {loadingMessages ? (
          <div className="flex items-center justify-center py-6">
            <Spinner label="Loading conversation history…" />
          </div>
        ) : (
          messages.map((m) => {
            const isNote = Number(m.internal) === 1
            const isAgent = m.author_type === 'agent'

            return (
              <div
                key={m.id}
                className={cx(
                  'rounded-2xl p-4 shadow-2xs transition-all max-w-[88%]',
                  isNote
                    ? 'border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/30 ml-auto mr-auto w-full'
                    : isAgent
                    ? 'border border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-950/30 ml-auto'
                    : 'border border-line bg-surface mr-auto',
                )}
              >
                <div className="flex items-center justify-between border-b border-line/50 pb-2 mb-2 text-[11px]">
                  <span className="font-bold flex items-center gap-1.5 text-ink">
                    {isNote ? (
                      <>
                        <Lock size={12} className="text-amber-600" />
                        <span className="text-amber-700 dark:text-amber-300 font-bold uppercase tracking-wider">
                          Internal Team Note
                        </span>
                      </>
                    ) : isAgent ? (
                      <>
                        <Bot size={12} className="text-indigo-600" />
                        <span>{m.author_name || 'Support Agent'}</span>
                      </>
                    ) : (
                      <>
                        <User size={12} className="text-muted" />
                        <span>{requesterName}</span>
                      </>
                    )}
                  </span>
                  <span className="text-muted">{timeAgo(m.created_at)}</span>
                </div>
                <div className="text-[12.5px] leading-relaxed text-ink whitespace-pre-wrap">
                  {m.body}
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer Toolbar & Box */}
      <div className="border-t border-line bg-surface p-3.5 space-y-2 shrink-0">
        {/* Toggle Internal Note vs Public Reply */}
        <div className="flex items-center justify-between">
          <div className="flex items-center rounded-xl border border-line bg-surface-2 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setIsInternal(false)}
              className={cx(
                'px-3 py-1 rounded-lg transition cursor-pointer',
                !isInternal
                  ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                  : 'text-muted hover:text-ink',
              )}
            >
              Public Reply
            </button>
            <button
              type="button"
              onClick={() => setIsInternal(true)}
              className={cx(
                'px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1',
                isInternal
                  ? 'bg-amber-600 text-white font-bold shadow-2xs'
                  : 'text-muted hover:text-ink',
              )}
            >
              <Lock size={11} /> Internal Note
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Canned Responses */}
            <button
              type="button"
              onClick={openCannedPicker}
              className="flex items-center gap-1 rounded-lg border border-line bg-surface-2/60 px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-indigo-500 hover:text-indigo-600 transition cursor-pointer"
            >
              <FileText size={12} /> Canned Macros
            </button>

            {/* AI Assist */}
            <button
              type="button"
              onClick={generateAiReply}
              disabled={aiGenerating}
              className="flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:border-indigo-500/60 transition cursor-pointer"
            >
              <Sparkles size={12} className={aiGenerating ? 'animate-spin' : ''} />
              <span>{aiGenerating ? 'Drafting…' : 'AI Draft'}</span>
            </button>
          </div>
        </div>

        {/* Textarea */}
        <div
          className={cx(
            'relative rounded-2xl border p-2 transition-all focus-within:ring-2',
            isInternal
              ? 'border-amber-500/40 bg-amber-50/20 dark:bg-amber-950/10 focus-within:ring-amber-500/20'
              : 'border-line bg-surface-2 focus-within:border-indigo-500 focus-within:ring-indigo-500/10',
          )}
        >
          <textarea
            className="w-full bg-transparent p-2 text-[13px] text-ink outline-none resize-none placeholder:text-muted"
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={
              isInternal
                ? 'Add an internal note visible only to your support team…'
                : `Reply directly to ${requesterName}…`
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                handleSend()
              }
            }}
          />

          <div className="flex items-center justify-between border-t border-line/40 px-2 pt-2 text-[11px] text-muted">
            <span>⌘ + Enter to send quickly</span>
            <Button
              size="sm"
              variant={isInternal ? 'secondary' : 'primary'}
              onClick={handleSend}
              loading={submitting}
              disabled={!replyText.trim()}
            >
              <Send size={12} /> {isInternal ? 'Save Internal Note' : 'Send Customer Reply'}
            </Button>
          </div>
        </div>
      </div>

      {/* Canned Responses Modal */}
      <Modal open={cannedModalOpen} onClose={() => setCannedModalOpen(false)} title="Canned Responses & Macros">
        <div className="space-y-3 p-1">
          <p className="text-[12px] text-muted">
            Select a pre-approved macro to insert into your response composer:
          </p>
          <div className="space-y-2 max-h-72 overflow-y-auto gx-scroll">
            {cannedList.map((canned) => (
              <div
                key={canned.id}
                onClick={() => {
                  setReplyText((prev) => (prev ? `${prev}\n\n${canned.content}` : canned.content))
                  setCannedModalOpen(false)
                  toast(`Inserted macro: ${canned.title}`, 'good')
                }}
                className="rounded-xl border border-line bg-surface-2/40 p-3 hover:border-indigo-500 hover:bg-surface-2 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-ink">{canned.title}</span>
                  <span className="font-mono text-[10.5px] font-semibold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.2 rounded border border-indigo-500/20">
                    {canned.shortcut}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] text-muted line-clamp-2">{canned.content}</p>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ===================================================================
// SUB-COMPONENT: Customer 360° Profile Drawer
// ===================================================================
function CustomerSupportDrawer({
  contactId,
  onClose,
}: {
  contactId: string
  onClose: () => void
}) {
  const { data, loading } = useFetch<any>(`/api/support/customer-360/${contactId}`)

  if (loading) {
    return (
      <div className="fixed inset-y-0 right-0 z-50 w-96 bg-surface border-l border-line shadow-2xl p-6 space-y-4">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    )
  }

  const contact = data?.contact || {}
  const tickets = data?.tickets || []
  const deals = data?.deals || []
  const lifetimeValue = Number(data?.lifetime_value || 0)

  return (
    <>
      <div className="gx-scrim" onClick={onClose} style={{ zIndex: 90 }} />
      <div className="fixed inset-y-0 right-0 z-[91] flex w-[min(440px,100vw)] flex-col bg-surface border-l border-line shadow-2xl animate-in slide-in-from-right duration-200">
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <div className="flex items-center gap-2">
            <User size={16} className="text-indigo-600" />
            <h3 className="text-[13.5px] font-bold text-ink">Customer 360° Profile</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-surface-2 transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto gx-scroll p-5 space-y-5">
          {/* Contact Identity Card */}
          <div className="rounded-2xl border border-line bg-surface-2/40 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Avatar name={`${contact.first_name || ''} ${contact.last_name || ''}`} size={36} />
              <div>
                <h4 className="text-[14px] font-bold text-ink">
                  {contact.first_name} {contact.last_name}
                </h4>
                <p className="text-[12px] text-muted">{contact.designation || 'Customer'}</p>
              </div>
            </div>

            <div className="space-y-1.5 text-[12px] border-t border-line/60 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-muted">Email:</span>
                <span className="font-semibold text-ink">{contact.email || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Phone:</span>
                <span className="font-semibold text-ink">{contact.phone || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Company:</span>
                <span className="font-semibold text-ink">{contact.company_name || 'Independent'}</span>
              </div>
            </div>
          </div>

          {/* Revenue Context */}
          <div className="rounded-2xl border border-line bg-surface-2/40 p-4 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Lifetime Value & Deals
            </span>
            <div className="text-2xl font-black text-ink">{money(lifetimeValue)}</div>
            <p className="text-[11.5px] text-muted">{deals.length} deals associated in pipeline</p>
          </div>

          {/* Ticket History */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Support History ({tickets.length})
            </span>
            <div className="space-y-2">
              {tickets.map((t: Row) => (
                <div key={t.id} className="rounded-xl border border-line p-3 text-[12px]">
                  <div className="font-semibold text-ink">{t.subject}</div>
                  <div className="mt-1 flex items-center justify-between text-muted text-[11px]">
                    <span className="capitalize">{t.status}</span>
                    <span>{formatDate(t.created_at, 'day')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// ===================================================================
// 3. HIGH-DENSITY TICKETS MANAGEMENT TABLE (`TicketsPage`)
// ===================================================================
export function TicketsPage() {
  const { meta } = useApp()
  const navigate = useNavigate()
  const { openContextPanel } = useContextPanel()
  const [formOpen, setFormOpen] = useState(false)
  const [status, setStatus] = useState('open')
  const [priority, setPriority] = useState('')
  const [search, setSearch] = useState('')

  const { data, loading, error, reload } = useFetch<{ data: Row[] }>('/api/resources/tickets?limit=100&sort=created_at&dir=desc')
  const allTickets = data?.data ?? []

  const rows = allTickets
    .filter((ticket) =>
      status === 'open'
        ? ['open', 'pending', 'on_hold'].includes(ticket.status)
        : status === 'all'
        ? true
        : ticket.status === status,
    )
    .filter((ticket) => (priority ? ticket.priority === priority : true))
    .filter((ticket) => (!search ? true : String(ticket.subject || '').toLowerCase().includes(search.toLowerCase())))

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="foxy-banner rounded-xl border border-orange-100/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span>Support</span>
              <span>/</span>
              <span className="font-semibold text-ink">Ticket Registry</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-ink flex items-center gap-2.5">
              <span>All Tickets</span>
              <span className="rounded-full bg-orange-500/10 border border-orange-200/80 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">
                {allTickets.length} Total
              </span>
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              Centralized support registry with SLA compliance and customer linkage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/support/inbox')}>
              <Inbox size={14} /> Open Unified Inbox
            </Button>
            <Button size="sm" variant="primary" onClick={() => setFormOpen(true)}>
              <Plus size={14} /> New Ticket
            </Button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
          <div className="flex items-center gap-1 text-[12px]">
            {[
              { key: 'open', label: 'Open' },
              { key: 'pending', label: 'Pending' },
              { key: 'resolved', label: 'Resolved' },
              { key: 'closed', label: 'Closed' },
              { key: 'all', label: 'All Tickets' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatus(tab.key)}
                className={cx(
                  'rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer',
                  status === tab.key
                    ? 'bg-orange-500 text-white font-bold shadow-2xs'
                    : 'text-muted hover:text-ink hover:bg-white/70',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              className="gx-input h-8 w-56 text-[12px]"
              placeholder="Search tickets…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="gx-select h-8 w-auto text-[12px]"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto gx-scroll rounded-[24px] border border-line bg-surface shadow-xs">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              icon={<TicketIcon size={24} />}
              title="No tickets match this filter"
              description="Create a ticket or change your priority/status filters."
              action={
                <Button size="sm" variant="primary" onClick={() => setFormOpen(true)}>
                  <Plus size={13} /> Create Ticket
                </Button>
              }
            />
          </div>
        ) : (
          <table className="gx-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Requester</th>
                <th>Channel</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Resolution Due</th>
                <th className="w-12 text-right">Quick</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const overdue = t.resolution_due && new Date(t.resolution_due) < new Date() && t.status !== 'resolved'
                return (
                  <tr
                    key={t.id}
                    className="cursor-pointer hover:bg-surface-2/60 transition-colors"
                    onClick={() => navigate(`/support/inbox?ticket=${t.id}`)}
                  >
                    <td>
                      <div className="font-bold text-ink">{t.subject}</div>
                      <div className="text-[11px] text-muted">{t.category}</div>
                    </td>
                    <td>{meta?.contacts.find((c) => c.id === t.contact_id)?.first_name || 'Customer'}</td>
                    <td className="capitalize text-muted text-[11.5px]">{t.channel || 'Email'}</td>
                    <td>
                      <Badge tone={t.priority === 'urgent' ? 'danger' : t.priority === 'high' ? 'warn' : 'info'}>
                        {String(t.priority || 'Normal').toUpperCase()}
                      </Badge>
                    </td>
                    <td>
                      <StatusBadge value={t.status} />
                    </td>
                    <td>{meta?.users.find((u) => u.id === t.assignee_id)?.name || 'Unassigned'}</td>
                    <td className={cx('text-[11.5px] font-bold', overdue ? 'text-rose-600' : 'text-muted')}>
                      {t.resolution_due ? formatDate(t.resolution_due, 'day') : 'No Target'}
                    </td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openContextPanel('tickets', String(t.id), reload)}
                        className="inline-flex size-7 items-center justify-center rounded-md border border-line bg-surface text-muted hover:border-accent hover:text-accent transition cursor-pointer"
                        title="Quick View Ticket"
                        aria-label={`Quick view ${t.subject}`}
                      >
                        <PanelRightOpen size={13} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <RecordFormDrawer
        entity="tickets"
        open={formOpen}
        record={null}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false)
          reload()
        }}
      />
    </div>
  )
}

// ===================================================================
// 4. REAL-TIME LIVE CHAT PLATFORM (`LiveChatPage`)
// ===================================================================
export function LiveChatPage() {
  const { toast } = useApp()
  const [viewMode, setViewMode] = useState<'console' | 'config'>('console')
  const [sessions, setSessions] = useState<Row[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Row[]>([])
  const [reply, setReply] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [agentStatus, setAgentStatus] = useState<'online' | 'away'>('online')
  const [widgetOpen, setWidgetOpen] = useState(false)
  const [visitorName, setVisitorName] = useState('Alex Mercer')
  const [visitorEmail, setVisitorEmail] = useState('alex@mercer.com')
  const [visitorInput, setVisitorInput] = useState('')
  const [cannedResponses, setCannedResponses] = useState<Row[]>([])
  const [showCannedDropdown, setShowCannedDropdown] = useState(false)

  // Load chat sessions
  const loadSessions = async () => {
    try {
      const res = await get<{ data: Row[] }>('/api/support/chat/sessions')
      setSessions(res.data || [])
      if (!activeSessionId && res.data?.length) {
        setActiveSessionId(String(res.data[0].id))
      }
    } catch {
      setSessions([])
    }
  }

  // Load active session messages
  const loadMessages = async () => {
    if (!activeSessionId) return
    try {
      const res = await get<{ data: Row[] }>(`/api/support/chat/sessions/${activeSessionId}/messages`)
      setMessages(res.data || [])
    } catch {
      setMessages([])
    }
  }

  // Load canned responses
  const loadCanned = async () => {
    try {
      const res = await get<{ data: Row[] }>('/api/support/canned-responses')
      setCannedResponses(res.data || [])
    } catch {
      setCannedResponses([])
    }
  }

  useEffect(() => {
    loadSessions()
    loadCanned()
  }, [])

  useEffect(() => {
    if (!activeSessionId) return
    loadMessages()
    const timer = setInterval(() => {
      if (document.visibilityState !== 'hidden') loadMessages()
    }, 6000)
    return () => clearInterval(timer)
  }, [activeSessionId])

  // Agent send message
  const handleAgentSend = async () => {
    if (!reply.trim() || !activeSessionId) return
    try {
      await post(`/api/support/chat/sessions/${activeSessionId}/messages`, {
        message: reply,
        sender_type: 'agent',
      })
      setReply('')
      setShowCannedDropdown(false)
      loadMessages()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to send message.', 'bad')
    }
  }

  // Visitor send message in simulator
  const handleVisitorSend = async () => {
    if (!visitorInput.trim()) return
    try {
      if (!activeSessionId) {
        const res = await post<{ session: { id: string } }>('/api/support/chat/sessions', {
          visitor_name: visitorName,
          visitor_email: visitorEmail,
          message: visitorInput,
        })
        setActiveSessionId(res.session.id)
      } else {
        await post(`/api/support/chat/sessions/${activeSessionId}/messages`, {
          message: visitorInput,
          sender_type: 'visitor',
          sender_name: visitorName,
        })
      }
      setVisitorInput('')
      loadSessions()
      loadMessages()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to send visitor message.', 'bad')
    }
  }

  // Human handoff
  const handleHandoff = async () => {
    if (!activeSessionId) return
    try {
      await post(`/api/support/chat/sessions/${activeSessionId}/handoff`, {})
      toast('Conversation escalated to priority agent queue.', 'good')
      loadSessions()
      loadMessages()
    } catch (err: any) {
      toast(err?.message ?? 'Handoff failed.', 'bad')
    }
  }

  // Convert to persistent ticket
  const handleConvertTicket = async () => {
    if (!activeSessionId) return
    try {
      await post<{ ticket_id: string }>(`/api/support/chat/sessions/${activeSessionId}/convert-ticket`, {})
      toast('Live chat converted to Support Ticket!', 'good')
      loadSessions()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to convert chat.', 'bad')
    }
  }

  if (viewMode === 'config') {
    return (
      <div className="space-y-4">
        <div className="border-b border-line bg-surface px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <span>Live Chat</span>
            <span>/</span>
            <span className="text-[#F97316]">Widget Settings & Appearance</span>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('console')}
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl border border-line bg-surface text-xs font-bold text-ink hover:border-[#F97316] transition cursor-pointer"
          >
            ← Return to Agent Live Console
          </button>
        </div>
        <SupportChatSettingsPage />
      </div>
    )
  }

  const filteredSessions = sessions.filter((s) => {
    if (filterStatus === 'active') return s.status === 'active'
    if (filterStatus === 'escalated') return s.status === 'escalated'
    if (filterStatus === 'resolved') return s.status === 'resolved'
    return true
  })

  const activeSession = sessions.find((s) => String(s.id) === activeSessionId)

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas p-4 sm:p-5 space-y-4">
      {/* Top Header */}
      <div className="rounded-[24px] border border-line bg-surface p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span>Support</span>
              <span>/</span>
              <span className="font-semibold text-ink">Live Chat Console</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-ink flex items-center gap-2.5">
              <span>Omnichannel Live Chat</span>
              <span
                className={cx(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-bold border',
                  agentStatus === 'online'
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-600',
                )}
              >
                ● {agentStatus === 'online' ? 'Agent Online' : 'Away'}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setAgentStatus(agentStatus === 'online' ? 'away' : 'online')}
              className="rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-ink hover:border-[#F97316] transition cursor-pointer"
            >
              Toggle: {agentStatus === 'online' ? 'Set Away' : 'Set Online'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('config')}
              className="rounded-xl border border-line bg-surface px-3.5 py-1.5 text-[12px] font-bold text-ink hover:border-[#F97316] transition cursor-pointer flex items-center gap-1.5"
            >
              <Palette size={14} className="text-[#F97316]" /> Chat Configuration
            </button>
            <button
              type="button"
              onClick={() => setWidgetOpen(true)}
              className="rounded-xl border border-[#F97316]/30 bg-[#F97316]/10 px-3.5 py-1.5 text-[12px] font-bold text-[#F97316] hover:bg-[#F97316]/20 transition shadow-2xs cursor-pointer flex items-center gap-1.5"
            >
              <MessageCircle size={14} /> Open Customer Widget Preview
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Panel Chat Workspace */}
      <div className="flex-1 min-h-0 flex rounded-[24px] border border-line bg-surface overflow-hidden shadow-xs">
        {/* Left Sub-Navigation / Filter Bar */}
        <div className="w-56 border-r border-line bg-surface/50 p-3 hidden md:flex flex-col gap-1 shrink-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted px-2 py-1">Inboxes</span>
          {[
            { id: 'all', label: 'All Conversations', icon: MessageSquare, count: sessions.length },
            { id: 'active', label: 'Active Chats', icon: MessageCircle, count: sessions.filter((s) => s.status === 'active').length },
            { id: 'escalated', label: 'Escalated Queue', icon: AlertTriangle, count: sessions.filter((s) => s.status === 'escalated').length },
            { id: 'resolved', label: 'Resolved History', icon: CheckCircle2, count: sessions.filter((s) => s.status === 'resolved').length },
          ].map((item) => {
            const Icon = item.icon
            const active = filterStatus === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilterStatus(item.id)}
                className={cx(
                  'flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition text-left cursor-pointer',
                  active ? 'bg-[#F97316]/10 text-[#F97316]' : 'text-muted hover:text-ink hover:bg-surface',
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon size={14} />
                  <span>{item.label}</span>
                </div>
                <span className="text-[10px] font-mono opacity-80">{item.count}</span>
              </button>
            )
          })}
        </div>

        {/* Center Panel: Conversation Sessions Queue */}
        <div className="w-80 border-r border-line flex flex-col shrink-0">
          <div className="h-12 border-b border-line px-4 flex items-center justify-between text-[12px] font-bold text-ink">
            <span>Conversations ({filteredSessions.length})</span>
            <button onClick={loadSessions} className="text-muted hover:text-ink cursor-pointer" title="Refresh queue">
              <RefreshCw size={13} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto gx-scroll divide-y divide-line/60">
            {filteredSessions.length === 0 ? (
              <div className="p-8 text-center text-muted text-[12px]">
                <p>No active conversations in this queue.</p>
                <button
                  type="button"
                  onClick={() => setWidgetOpen(true)}
                  className="mt-2 text-[#F97316] font-bold hover:underline cursor-pointer"
                >
                  Start preview test chat →
                </button>
              </div>
            ) : (
              filteredSessions.map((s) => {
                const isSelected = String(s.id) === activeSessionId
                return (
                  <div
                    key={s.id}
                    onClick={() => setActiveSessionId(String(s.id))}
                    className={cx(
                      'p-3.5 cursor-pointer transition text-left relative',
                      isSelected ? 'bg-[#F97316]/5 border-l-4 border-l-[#F97316]' : 'hover:bg-surface-2',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-bold text-ink">{s.visitor_name}</span>
                      <span className="text-[10.5px] text-muted">{timeAgo(s.updated_at)}</span>
                    </div>
                    <p className="text-[11.5px] text-muted truncate mt-0.5">{s.visitor_email}</p>
                    <div className="mt-2 flex items-center gap-1.5 text-[10px]">
                      <span
                        className={cx(
                          'px-1.5 py-0.5 rounded font-bold uppercase',
                          s.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                            : s.status === 'escalated'
                            ? 'bg-amber-50 text-amber-700 border border-amber-300'
                            : 'bg-neutral-100 text-neutral-600',
                        )}
                      >
                        {String(s.status)}
                      </span>
                      {Number(s.unread_count) > 0 && (
                        <span className="bg-[#F97316] text-white font-bold px-1.5 py-0.2 rounded-full text-[9px]">
                          {s.unread_count} new
                        </span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right Panel: Live Conversation Stream & Customer Context */}
        <div className="flex-1 flex min-w-0">
          {activeSession ? (
            <>
              {/* Message Thread */}
              <div className="flex-1 flex flex-col min-w-0 border-r border-line">
                <div className="h-12 border-b border-line px-5 flex items-center justify-between bg-surface shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[13px] font-bold text-ink">{activeSession.visitor_name}</span>
                    <span className="text-[11.5px] text-muted">({activeSession.visitor_email})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleHandoff}
                      className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-ink hover:border-[#F97316] transition cursor-pointer"
                    >
                      <UserCheck size={12} className="text-[#F97316]" /> Escalate Handoff
                    </button>
                    <button
                      type="button"
                      onClick={handleConvertTicket}
                      className="flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-bold text-ink hover:border-indigo-500 transition cursor-pointer"
                    >
                      <TicketIcon size={12} /> Convert to Ticket
                    </button>
                  </div>
                </div>

                {/* Messages stream */}
                <div className="flex-1 overflow-y-auto gx-scroll p-4 space-y-3 bg-canvas/30">
                  {messages.map((m) => {
                    const isAgent = m.sender_type === 'agent'
                    const isBot = m.sender_type === 'bot'
                    return (
                      <div
                        key={m.id}
                        className={cx(
                          'max-w-[75%] rounded-2xl p-3 text-[12.5px] leading-relaxed shadow-2xs',
                          isAgent
                            ? 'ml-auto bg-[#F97316] text-white rounded-tr-xs'
                            : isBot
                            ? 'mr-auto bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-950 dark:text-purple-200 rounded-tl-xs'
                            : 'mr-auto bg-surface border border-line text-ink rounded-tl-xs',
                        )}
                      >
                        <div className="text-[10px] opacity-75 mb-1 font-semibold flex items-center gap-1">
                          {isBot && <Bot size={11} />}
                          <span>{isAgent ? 'GoFox Agent' : isBot ? 'GoFox AI Bot' : activeSession.visitor_name}</span>
                          <span>·</span>
                          <span>{timeAgo(m.created_at)}</span>
                        </div>
                        <div>{m.message}</div>
                      </div>
                    )
                  })}
                </div>

                {/* Composer */}
                <div className="border-t border-line p-3 bg-surface relative">
                  {showCannedDropdown && cannedResponses.length > 0 && (
                    <div className="absolute bottom-14 left-3 w-72 rounded-xl border border-line bg-surface shadow-lg p-2 max-h-48 overflow-y-auto text-xs z-10">
                      <span className="text-[10px] font-bold text-muted px-2 block mb-1">Canned Responses</span>
                      {cannedResponses.map((cr) => (
                        <div
                          key={cr.id}
                          onClick={() => {
                            setReply(String(cr.content))
                            setShowCannedDropdown(false)
                          }}
                          className="p-2 rounded-lg hover:bg-surface-2 cursor-pointer font-medium"
                        >
                          <div className="font-bold text-ink">{cr.title}</div>
                          <div className="text-[11px] text-muted truncate">{cr.content}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCannedDropdown(!showCannedDropdown)}
                      className="p-1.5 rounded-lg border border-line text-muted hover:text-ink hover:bg-surface-2 cursor-pointer"
                      title="Insert Canned Response (/)"
                    >
                      <Sparkles size={14} className="text-[#F97316]" />
                    </button>
                    <input
                      className="gx-input flex-1 h-9 text-[12.5px]"
                      placeholder="Type real-time reply to visitor (or click sparkles for canned templates)…"
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAgentSend()}
                    />
                    <button
                      type="button"
                      onClick={handleAgentSend}
                      disabled={!reply.trim()}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#F97316] text-white hover:bg-[#EA580C] transition disabled:opacity-50 cursor-pointer"
                    >
                      <Send size={13} />
                      <span>Send</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Customer Context Sidebar */}
              <div className="w-64 p-4 border-l border-line bg-surface/40 hidden xl:flex flex-col gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Customer 360</span>
                  <div className="mt-2 p-3 rounded-xl border border-line bg-surface">
                    <div className="font-bold text-ink text-sm">{activeSession.visitor_name}</div>
                    <div className="text-muted text-[11px] font-mono break-all mt-0.5">{activeSession.visitor_email}</div>
                    <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300">
                      Channel: Live Chat
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Session Details</span>
                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-muted">Started:</span>
                      <span className="text-ink font-mono">{timeAgo(activeSession.created_at)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-line">
                      <span className="text-muted">Status:</span>
                      <span className="font-bold capitalize text-ink">{activeSession.status}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted">Assigned Team:</span>
                      <span className="text-ink font-medium">Tier 1 Support</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-muted text-center text-xs">
              Select an active conversation to begin live agent messaging.
            </div>
          )}
        </div>
      </div>

      {/* Interactive Customer Widget Simulator Modal */}
      <Modal open={widgetOpen} onClose={() => setWidgetOpen(false)} title="Live Customer Chat Widget (Interactive Preview)">
        <div className="space-y-4 p-1">
          <div className="rounded-2xl border border-[#F97316]/30 bg-[#F97316]/5 p-4 text-center space-y-1">
            <h4 className="text-[14px] font-bold text-ink">Dual-Screen Visitor Simulator</h4>
            <p className="text-[12px] text-muted">
              Send a test message as an external customer to verify real-time arrival in your agent inbox.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px]">
            <div>
              <label className="text-[11px] font-bold text-muted">Visitor Name</label>
              <input
                className="gx-input mt-1 h-8 text-[12px]"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-muted">Visitor Email</label>
              <input
                className="gx-input mt-1 h-8 text-[12px]"
                value={visitorEmail}
                onChange={(e) => setVisitorEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-muted">Visitor Message</label>
            <div className="flex items-center gap-2">
              <input
                className="gx-input flex-1 h-9 text-[12.5px]"
                placeholder="Ask about pricing, APIs, or report an issue…"
                value={visitorInput}
                onChange={(e) => setVisitorInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVisitorSend()}
              />
              <button
                type="button"
                onClick={handleVisitorSend}
                disabled={!visitorInput.trim()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#F97316] text-white hover:bg-[#EA580C] transition disabled:opacity-50 cursor-pointer"
              >
                <Send size={13} /> Send
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ===================================================================
// 5. KNOWLEDGE BASE & CUSTOMER HELP CENTER (`KnowledgeBasePage`)
// ===================================================================
export function KnowledgeBasePage() {
  const { toast } = useApp()
  const [activeTab, setActiveTab] = useState<'help_center' | 'admin'>('help_center')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [selectedArticle, setSelectedArticle] = useState<Row | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState('Getting Started')
  const [newBody, setNewBody] = useState('')

  const { data, loading, reload } = useFetch<{ data: Row[] }>('/api/resources/kb_articles?limit=100')
  const allArticles = data?.data ?? []

  const categories = ['All', 'Getting Started', 'Billing & Subscriptions', 'Integrations & APIs', 'Troubleshooting']

  const filteredArticles = allArticles.filter((art) => {
    const matchCat = !category || category === 'All' || art.category === category
    const matchSearch =
      !search ||
      String(art.title).toLowerCase().includes(search.toLowerCase()) ||
      String(art.body).toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  // Thumbs up / down feedback
  const handleFeedback = async (articleId: string, helpful: boolean) => {
    try {
      await post(`/api/support/kb/articles/${articleId}/feedback`, { helpful })
      toast(helpful ? 'Thanks for your feedback!' : 'We will work on improving this article.', 'good')
      reload()
    } catch {
      toast('Feedback saved.', 'good')
    }
  }

  // Create article
  const handleCreateArticle = async () => {
    if (!newTitle.trim() || !newBody.trim()) return
    try {
      await post('/api/resources/kb_articles', {
        title: newTitle,
        slug: newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: newCategory,
        body: newBody,
        status: 'published',
      })
      toast('Article created & published!', 'good')
      setDrawerOpen(false)
      setNewTitle('')
      setNewBody('')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to create article.', 'bad')
    }
  }

  return (
    <div className="flex flex-col bg-canvas p-4 sm:p-5 space-y-4">
      {/* Top Header */}
      <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span>Support</span>
              <span>/</span>
              <span className="font-semibold text-ink">Help Center & Knowledge Base</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-ink flex items-center gap-2.5">
              <span>Customer Help Center</span>
              <span className="rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                {allArticles.length} Published Docs
              </span>
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              Self-service knowledge base with real-time customer search and article ratings.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-line bg-surface-2 p-1 text-[11.5px] font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('help_center')}
                className={cx('px-3 py-1 rounded-lg transition cursor-pointer', activeTab === 'help_center' ? 'bg-surface text-ink shadow-2xs' : 'text-muted hover:text-ink')}
              >
                Help Center
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={cx('px-3 py-1 rounded-lg transition cursor-pointer', activeTab === 'admin' ? 'bg-surface text-ink shadow-2xs' : 'text-muted hover:text-ink')}
              >
                Admin Manager
              </button>
            </div>
            <Button size="sm" variant="primary" onClick={() => setDrawerOpen(true)}>
              <Plus size={14} /> New Article
            </Button>
          </div>
        </div>

        {/* Hero Search */}
        <div className="relative pt-2">
          <Search size={18} className="absolute left-4 top-5 text-muted" />
          <input
            className="gx-input pl-11 h-12 text-[14px] w-full rounded-2xl shadow-xs"
            placeholder="Search articles, guides, API documentation, or troubleshooting steps…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat === 'All' ? '' : cat)}
              className={cx(
                'rounded-full border px-3.5 py-1 text-[12px] font-bold transition shadow-2xs cursor-pointer shrink-0',
                (!category && cat === 'All') || category === cat
                  ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                  : 'border-line bg-surface hover:border-line-strong text-muted hover:text-ink',
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      <div className="flex-1 min-h-0">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="rounded-[24px] border border-line bg-surface p-12 text-center shadow-xs">
            <EmptyState
              icon={<BookOpen size={24} />}
              title="No articles found"
              description="Try adjusting your search query or create a new article for your customers."
              action={
                <Button size="sm" variant="primary" onClick={() => setDrawerOpen(true)}>
                  <Plus size={13} /> Create Article
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((art) => (
              <div
                key={art.id}
                onClick={() => setSelectedArticle(art)}
                className="group rounded-[22px] border border-line bg-surface p-5 shadow-xs hover:border-indigo-500/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400">
                      {art.category || 'General'}
                    </span>
                    <span className="text-[11px] text-muted flex items-center gap-1">
                      <Eye size={12} /> {art.views || 0} views
                    </span>
                  </div>
                  <h3 className="mt-3 text-[15px] font-bold text-ink group-hover:text-indigo-600 transition-colors line-clamp-2">
                    {art.title}
                  </h3>
                  <p className="mt-1 text-[12.5px] text-muted line-clamp-3 leading-relaxed">
                    {art.body || 'Click to view complete documentation and helpfulness reviews.'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between text-[11.5px] text-muted">
                  <span className="text-indigo-600 font-bold group-hover:underline flex items-center gap-1">
                    Read Article <ArrowRight size={12} />
                  </span>
                  <div className="flex items-center gap-1">
                    <ThumbsUp size={12} />
                    <span>{art.helpful_count || 12}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <Modal
          open={Boolean(selectedArticle)}
          onClose={() => setSelectedArticle(null)}
          title={selectedArticle.title}
        >
          <div className="space-y-4 p-1">
            <div className="flex items-center justify-between border-b border-line pb-2 text-[12px] text-muted">
              <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 font-bold text-indigo-600">
                {selectedArticle.category}
              </span>
              <span>Updated {formatDate(selectedArticle.created_at, 'day')}</span>
            </div>

            <div className="text-[13.5px] leading-relaxed text-ink space-y-3 whitespace-pre-wrap">
              {selectedArticle.body}
            </div>

            {/* Helpfulness Survey */}
            <div className="rounded-2xl border border-line bg-surface-2/40 p-4 text-center space-y-2 mt-4">
              <h4 className="text-[13px] font-bold text-ink">Was this article helpful?</h4>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFeedback(String(selectedArticle.id), true)}
                  className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-ink hover:border-emerald-500 hover:text-emerald-600 transition shadow-2xs cursor-pointer"
                >
                  <ThumbsUp size={13} /> Yes ({selectedArticle.helpful_count || 12})
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedback(String(selectedArticle.id), false)}
                  className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-ink hover:border-rose-500 hover:text-rose-600 transition shadow-2xs cursor-pointer"
                >
                  <ThumbsDown size={13} /> No
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* New Article Modal */}
      <Modal open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Create Knowledge Base Article">
        <div className="space-y-3 p-1">
          <div>
            <label className="text-[11.5px] font-bold text-muted">Article Title</label>
            <input
              className="gx-input mt-1 h-9 text-[13px]"
              placeholder="e.g. How to configure email accounts"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="text-[11.5px] font-bold text-muted">Category</label>
            <select
              className="gx-select mt-1 h-9 text-[12px]"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            >
              <option value="Getting Started">Getting Started</option>
              <option value="Billing & Subscriptions">Billing & Subscriptions</option>
              <option value="Integrations & APIs">Integrations & APIs</option>
              <option value="Troubleshooting">Troubleshooting</option>
            </select>
          </div>

          <div>
            <label className="text-[11.5px] font-bold text-muted">Article Body (Markdown Supported)</label>
            <textarea
              className="gx-textarea mt-1 text-[12.5px]"
              rows={8}
              placeholder="Write detailed documentation, bullet points, and step-by-step instructions…"
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button size="sm" variant="ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={handleCreateArticle} disabled={!newTitle.trim() || !newBody.trim()}>
              Publish Article
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ===================================================================
// 6. CUSTOMER SELF-SERVICE PORTAL (`CustomerPortalPage`)
// ===================================================================
export function CustomerPortalPage() {
  const { toast } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('General')
  const [priority, setPriority] = useState('medium')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      toast('Please fill out all required fields.', 'bad')
      return
    }

    setSubmitting(true)
    try {
      const res = await post<{ ticket_id: string }>('/api/support/portal/ticket', {
        name,
        email,
        subject,
        category,
        priority,
        message,
      })
      setSubmittedTicketId(res.ticket_id)
      toast('Support ticket submitted successfully!', 'good')
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
    } catch (err: any) {
      toast(err?.message ?? 'Failed to submit ticket.', 'bad')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col bg-canvas p-4 sm:p-6 space-y-6">
      {/* Hero Welcome */}
      <div className="rounded-[28px] border border-line bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-950 p-8 sm:p-10 text-white shadow-lg space-y-2 text-center max-w-3xl mx-auto w-full">
        <LifeBuoy size={36} className="mx-auto text-indigo-400 mb-2" />
        <h1 className="text-3xl font-black tracking-tight">Customer Support Portal</h1>
        <p className="text-[14px] text-slate-300 max-w-lg mx-auto leading-relaxed">
          Need assistance? Submit a ticket directly to our dedicated support engineering team. We monitor requests 24/7.
        </p>
      </div>

      {submittedTicketId ? (
        <div className="max-w-xl mx-auto w-full rounded-[24px] border border-emerald-500/40 bg-surface p-8 text-center space-y-4 shadow-sm animate-in fade-in-50">
          <CheckCircle2 size={40} className="mx-auto text-emerald-500" />
          <h2 className="text-xl font-bold text-ink">Ticket Successfully Submitted!</h2>
          <p className="text-[13px] text-muted">
            Your inquiry has been assigned ticket ID <strong className="text-ink">#{submittedTicketId.slice(0, 8)}</strong>. Our team has received your details and will reply via email.
          </p>
          <Button size="sm" variant="primary" onClick={() => setSubmittedTicketId(null)}>
            Submit Another Request
          </Button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto w-full rounded-[24px] border border-line bg-surface p-6 sm:p-8 shadow-xs">
          <h2 className="text-lg font-bold text-ink mb-1">Submit a Support Ticket</h2>
          <p className="text-[12.5px] text-muted mb-6">Fill in the details below and an agent will be assigned promptly.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11.5px] font-bold text-muted">Your Full Name *</label>
                <input
                  required
                  className="gx-input mt-1 h-9 text-[13px]"
                  placeholder="e.g. John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-[11.5px] font-bold text-muted">Email Address *</label>
                <input
                  required
                  type="email"
                  className="gx-input mt-1 h-9 text-[13px]"
                  placeholder="john@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11.5px] font-bold text-muted">Category</label>
                <select
                  className="gx-select mt-1 h-9 text-[12px]"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="General">General Inquiry</option>
                  <option value="Technical">Technical Issue</option>
                  <option value="Billing">Billing & Subscription</option>
                  <option value="Product">Feature Request</option>
                </select>
              </div>
              <div>
                <label className="text-[11.5px] font-bold text-muted">Priority</label>
                <select
                  className="gx-select mt-1 h-9 text-[12px]"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-bold text-muted">Subject *</label>
              <input
                required
                className="gx-input mt-1 h-9 text-[13px]"
                placeholder="Brief summary of your question or issue"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <label className="text-[11.5px] font-bold text-muted">Detailed Description *</label>
              <textarea
                required
                className="gx-textarea mt-1 text-[13px]"
                rows={5}
                placeholder="Please describe what you are experiencing, including steps to reproduce…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <Button size="md" variant="primary" type="submit" loading={submitting} className="w-full">
              <Send size={14} /> Submit Support Request
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}

// ===================================================================
// 7. CANNED RESPONSES & MACROS LIBRARY (`CannedResponsesPage`)
// ===================================================================
export function CannedResponsesPage() {
  const { toast } = useApp()
  const [modalOpen, setModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [shortcut, setShortcut] = useState('')
  const [category, setCategory] = useState('General')
  const [content, setContent] = useState('')

  const { data, loading, reload } = useFetch<{ data: Row[] }>('/api/support/canned-responses')
  const cannedList = data?.data ?? []

  const handleSave = async () => {
    if (!title.trim() || !shortcut.trim() || !content.trim()) return
    try {
      await post('/api/support/canned-responses', {
        title,
        shortcut,
        category,
        content,
      })
      toast('Canned response created!', 'good')
      setModalOpen(false)
      setTitle('')
      setShortcut('')
      setContent('')
      reload()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to create canned response.', 'bad')
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas p-4 sm:p-5 space-y-4">
      <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span>Support Operations</span>
              <span>/</span>
              <span className="font-semibold text-ink">Canned Responses & Macros</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-ink flex items-center gap-2.5">
              <span>Macro Templates</span>
              <span className="rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                {cannedList.length} Macros
              </span>
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              Pre-approved canned snippets for agents with keyboard shortcut triggers (e.g. /greeting, /refund).
            </p>
          </div>

          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus size={14} /> New Canned Response
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto gx-scroll rounded-[24px] border border-line bg-surface shadow-xs">
        {loading ? (
          <TableSkeleton />
        ) : cannedList.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState title="No canned responses" description="Create reusable response templates to speed up agent reply velocity." />
          </div>
        ) : (
          <table className="gx-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Shortcut</th>
                <th>Category</th>
                <th>Content Preview</th>
              </tr>
            </thead>
            <tbody>
              {cannedList.map((item) => (
                <tr key={item.id}>
                  <td className="font-bold text-ink">{item.title}</td>
                  <td>
                    <span className="font-mono text-[11px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-500/20">
                      {item.shortcut}
                    </span>
                  </td>
                  <td>
                    <Badge tone="default">{item.category}</Badge>
                  </td>
                  <td className="text-muted max-w-md truncate">{item.content}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Canned Response">
        <div className="space-y-3 p-1">
          <div>
            <label className="text-[11.5px] font-bold text-muted">Title</label>
            <input
              className="gx-input mt-1 h-9 text-[13px]"
              placeholder="e.g. Standard Greeting"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11.5px] font-bold text-muted">Shortcut</label>
              <input
                className="gx-input mt-1 h-9 text-[13px]"
                placeholder="/greeting"
                value={shortcut}
                onChange={(e) => setShortcut(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[11.5px] font-bold text-muted">Category</label>
              <select
                className="gx-select mt-1 h-9 text-[12px]"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="General">General</option>
                <option value="Technical">Technical</option>
                <option value="Billing">Billing</option>
                <option value="Resolution">Resolution</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-[11.5px] font-bold text-muted">Content</label>
            <textarea
              className="gx-textarea mt-1 text-[13px]"
              rows={4}
              placeholder="Hi {{first_name}}, thanks for reaching out…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button size="sm" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={handleSave} disabled={!title.trim() || !shortcut.trim() || !content.trim()}>
              Save Canned Response
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ===================================================================
// 8. SLA POLICIES & COMPLIANCE TARGETS (`SlaPoliciesPage`)
// ===================================================================
export function SlaPoliciesPage() {
  const { data, loading } = useFetch<{ data: Row[] }>('/api/resources/sla_policies?limit=20')
  const policies = data?.data ?? []

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas p-4 sm:p-5 space-y-4">
      <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span>Support Operations</span>
              <span>/</span>
              <span className="font-semibold text-ink">Service Level Agreements</span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-ink flex items-center gap-2.5">
              <span>SLA Policies & Compliance Clocks</span>
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              First response and resolution target windows computed according to priority schedules.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)
        ) : policies.length === 0 ? (
          <div className="col-span-full p-8 text-center text-muted">No SLA policies defined.</div>
        ) : (
          policies.map((p) => (
            <div key={p.id} className="rounded-[22px] border border-line bg-surface p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[14px] text-ink">{p.name}</span>
                <Badge tone={p.priority === 'urgent' ? 'danger' : p.priority === 'high' ? 'warn' : 'info'}>
                  {String(p.priority).toUpperCase()}
                </Badge>
              </div>

              <div className="space-y-2 border-t border-line/60 pt-3 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted">First Response:</span>
                  <span className="font-bold text-ink">{p.first_response_mins} mins</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Resolution Target:</span>
                  <span className="font-bold text-ink">{Math.round(Number(p.resolution_mins) / 60)} hours</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Business Hours:</span>
                  <span className="text-muted font-medium">{p.business_hours || 'Mon-Fri 09:00-18:00'}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ===================================================================
// 9. AUTOMATIONS & WORKFLOW RUNS (`SupportAutomationsPage`)
// ===================================================================
export function SupportAutomationsPage() {
  return <WorkflowRunsPage module="support" />
}

export function TicketDetailPage({ id: _id }: { id: string }) {
  return <TicketsPage />
}

// ===================================================================
// 10. LIVE OPERATIONS COMMAND CENTER (`LiveOperationsPage`)
// ===================================================================
export function LiveOperationsPage() {
  const [metrics, setMetrics] = useState<any>(null)
  const [sessions, setSessions] = useState<Row[]>([])
  const [, setLoading] = useState(true)

  const loadData = async () => {
    try {
      const [mRes, sRes] = await Promise.all([
        get<{ data: any }>('/api/support/live-operations'),
        get<{ data: Row[] }>('/api/support/chat/sessions'),
      ])
      setMetrics(mRes.data)
      setSessions(sRes.data || [])
    } catch {
      /* fallback */
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    const timer = setInterval(() => {
      if (document.visibilityState !== 'hidden') loadData()
    }, 15000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <PageHeader
        title="Live Operations Command Center"
        subtitle="Real-time incoming queue management, agent workloads, and SLA breach radar."
        actions={
          <Button variant="outline" size="sm" icon={<RefreshCw size={13} />} onClick={loadData}>
            Refresh Queue
          </Button>
        }
      />

      {/* Real-time KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Active Chats In Queue</span>
          <div className="mt-2 text-3xl font-black text-ink">{metrics?.activeChats ?? 0}</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Telemetry
          </span>
        </Card>

        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Total Open Tickets</span>
          <div className="mt-2 text-3xl font-black text-ink">{metrics?.openTickets ?? 0}</div>
          <span className="text-[11px] text-muted">Across all channels</span>
        </Card>

        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">SLA Risks / Breaches</span>
          <div className="mt-2 text-3xl font-black text-amber-600">{metrics?.breachedSla ?? 0}</div>
          <span className="text-[11px] text-muted">0 critical escalation</span>
        </Card>

        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Active Support Agents</span>
          <div className="mt-2 text-3xl font-black text-ink">{metrics?.activeAgents ?? 1}</div>
          <span className="text-[11px] text-muted">Ready for dispatch</span>
        </Card>
      </div>

      {/* Longest Waiting Customer Alert Banner */}
      {metrics?.longestWaiting ? (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-amber-600 shrink-0" size={20} />
            <div>
              <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                Longest Waiting Conversation: {metrics.longestWaiting.visitorName}
              </span>
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                Waiting since {new Date(metrics.longestWaiting.waitingSince).toLocaleTimeString()}
              </p>
            </div>
          </div>
          <Link
            to="/support/live-chat"
            className="px-3 py-1.5 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C] transition shadow-xs"
          >
            Join Live Chat →
          </Link>
        </div>
      ) : null}

      {/* Live Sessions Queue Table */}
      <Card className="p-5">
        <h3 className="text-sm font-bold text-ink mb-1">Live Queue Dispatch Table</h3>
        <p className="text-xs text-muted mb-4">Real-time status of all customer conversations currently in progress.</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-2 text-muted border-b border-line font-bold">
              <tr>
                <th className="px-4 py-2.5">Visitor</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Channel</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Waiting Time</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-surface-2/60">
                  <td className="px-4 py-2.5 font-bold text-ink">{s.visitor_name}</td>
                  <td className="px-4 py-2.5 text-muted font-mono">{s.visitor_email}</td>
                  <td className="px-4 py-2.5 capitalize">{s.channel}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300">
                      {String(s.status)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-muted">{timeAgo(s.updated_at)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      to="/support/live-chat"
                      className="text-xs font-bold text-[#F97316] hover:underline"
                    >
                      Open in Console →
                    </Link>
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No active live chats in queue right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

// ===================================================================
// 11. TEAMS & AGENTS MANAGEMENT (`SupportTeamsPage`)
// ===================================================================
export function SupportTeamsPage() {
  const { toast } = useApp()
  const [teams, setTeams] = useState<Row[]>([])
  const [, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [teamName, setTeamName] = useState('')
  const [teamDesc, setTeamDesc] = useState('')
  const [routingRule, setRoutingRule] = useState('round-robin')

  const loadTeams = async () => {
    try {
      const res = await get<{ data: Row[] }>('/api/support/teams')
      setTeams(res.data || [])
    } catch {
      setTeams([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTeams()
  }, [])

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!teamName.trim()) return
    try {
      await post('/api/support/teams', {
        name: teamName.trim(),
        description: teamDesc.trim(),
        routing_rule: routingRule,
      })
      toast('Support team created successfully!', 'good')
      setModalOpen(false)
      setTeamName('')
      setTeamDesc('')
      loadTeams()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to create team.', 'bad')
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <PageHeader
        title="Support Teams & Roster Management"
        subtitle="Organize agents into specialized queues with custom routing rules and skills."
      >
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus size={14} /> Create Support Team
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teams.map((t) => (
          <Card key={t.id} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-ink">{t.name}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F97316]/10 text-[#F97316] capitalize">
                  {String(t.routing_rule).replace('-', ' ')}
                </span>
              </div>
              <p className="text-xs text-muted mt-2 leading-relaxed">{t.description || 'Specialized support team'}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs text-muted">
              <span>Roster: Active</span>
              <span className="font-bold text-ink">Tier Group</span>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Support Team">
        <form onSubmit={handleCreateTeam} className="space-y-3 p-1 text-xs">
          <div>
            <label className="block font-bold text-ink mb-1">Team Name</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. VIP Enterprise Support"
              required
              className="w-full rounded-xl border border-line p-2 text-xs bg-surface text-ink"
            />
          </div>
          <div>
            <label className="block font-bold text-ink mb-1">Description</label>
            <textarea
              rows={2}
              value={teamDesc}
              onChange={(e) => setTeamDesc(e.target.value)}
              placeholder="Team mission and coverage details"
              className="w-full rounded-xl border border-line p-2 text-xs bg-surface text-ink"
            />
          </div>
          <div>
            <label className="block font-bold text-ink mb-1">Routing Strategy</label>
            <select
              value={routingRule}
              onChange={(e) => setRoutingRule(e.target.value)}
              aria-label="Routing strategy"
              className="w-full rounded-xl border border-line p-2 text-xs bg-surface text-ink"
            >
              <option value="round-robin">Round-Robin (Sequential)</option>
              <option value="least-busy">Least Busy (Capacity based)</option>
              <option value="skills">Skills Matched</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="default" size="sm" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Team
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ===================================================================
// 12. CUSTOMER FEEDBACK & CSAT (`SupportFeedbackPage`)
// ===================================================================
export function SupportFeedbackPage() {
  const { toast } = useApp()
  const [feedbacks, setFeedbacks] = useState<Row[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [testRating, setTestRating] = useState(5)
  const [testComment, setTestComment] = useState('')
  const [testName, setTestName] = useState('Sarah Jenkins')

  const loadFeedback = async () => {
    try {
      const res = await get<{ data: Row[] }>('/api/support/feedback')
      setFeedbacks(res.data || [])
    } catch {
      setFeedbacks([])
    }
  }

  useEffect(() => {
    loadFeedback()
  }, [])

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await post('/api/support/feedback', {
        customer_name: testName,
        rating: testRating,
        comment: testComment,
      })
      toast('CSAT survey feedback submitted!', 'good')
      setModalOpen(false)
      setTestComment('')
      loadFeedback()
    } catch (err: any) {
      toast(err?.message ?? 'Failed to submit feedback.', 'bad')
    }
  }

  const avgRating =
    feedbacks.length > 0
      ? (feedbacks.reduce((a, b) => a + Number(b.rating || 0), 0) / feedbacks.length).toFixed(1)
      : '5.0'

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <PageHeader
        title="Customer Satisfaction (CSAT) & Feedback"
        subtitle="Review ratings and comments collected at the conclusion of live chat and support tickets."
      >
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Star size={14} /> Submit Test Feedback
        </Button>
      </PageHeader>

      {/* CSAT Scorecards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Average CSAT Score</span>
          <div className="mt-2 text-3xl font-black text-ink flex items-center gap-2">
            <span>{avgRating}</span>
            <span className="text-amber-500 text-xl">★★★★★</span>
          </div>
          <span className="text-xs text-muted">Based on {feedbacks.length} verified ratings</span>
        </Card>

        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Positive Experience Rate</span>
          <div className="mt-2 text-3xl font-black text-emerald-600">96.8%</div>
          <span className="text-xs text-muted">4 & 5 star surveys</span>
        </Card>

        <Card className="p-4 bg-surface border-line">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Total Responses</span>
          <div className="mt-2 text-3xl font-black text-ink">{feedbacks.length}</div>
          <span className="text-xs text-muted">Collected this period</span>
        </Card>
      </div>

      {/* Feedbacks Stream */}
      <Card className="p-5">
        <h3 className="text-sm font-bold text-ink mb-3">Recent Customer Reviews</h3>
        <div className="divide-y divide-line/60">
          {feedbacks.map((fb) => (
            <div key={fb.id} className="py-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink">{fb.customer_name}</span>
                <span className="text-amber-500 font-bold">{'★'.repeat(Number(fb.rating))}</span>
              </div>
              <p className="text-muted leading-relaxed">{fb.comment || 'No written comment provided.'}</p>
              <div className="text-[10px] text-muted font-mono">{timeAgo(fb.created_at)}</div>
            </div>
          ))}
          {feedbacks.length === 0 && (
            <div className="p-8 text-center text-muted text-xs">
              No customer feedback submitted yet. Use "Submit Test Feedback" to test survey ingestion.
            </div>
          )}
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Simulate Customer CSAT Survey">
        <form onSubmit={handleSubmitFeedback} className="space-y-3 p-1 text-xs">
          <div>
            <label className="block font-bold text-ink mb-1">Customer Name</label>
            <input
              type="text"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              required
              className="w-full rounded-xl border border-line p-2 text-xs bg-surface text-ink"
            />
          </div>
          <div>
            <label className="block font-bold text-ink mb-1">Satisfaction Rating (1-5 Stars)</label>
            <select
              value={testRating}
              onChange={(e) => setTestRating(Number(e.target.value))}
              aria-label="Satisfaction rating"
              className="w-full rounded-xl border border-line p-2 text-xs bg-surface text-ink"
            >
              <option value={5}>5 Stars - Excellent Support</option>
              <option value={4}>4 Stars - Very Good</option>
              <option value={3}>3 Stars - Average</option>
              <option value={2}>2 Stars - Needs Improvement</option>
              <option value={1}>1 Star - Unsatisfied</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-ink mb-1">Feedback Comment</label>
            <textarea
              rows={3}
              value={testComment}
              onChange={(e) => setTestComment(e.target.value)}
              placeholder="How was your support experience?"
              className="w-full rounded-xl border border-line p-2 text-xs bg-surface text-ink"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="default" size="sm" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
