import type { ReactNode } from 'react'
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  Calendar,
  CalendarClock,
  CheckSquare,
  Compass,
  CreditCard,
  Database,
  Download,
  FileCheck,
  FileInput,
  FileText,
  Filter,
  Flame,
  FolderOpen,
  Gauge,
  Globe,
  Handshake,
  Headphones,
  Home,
  Inbox,
  Key,
  Layers,
  ListFilter,
  Mail,
  MailCheck,
  MapPin,
  Megaphone,
  MessageSquare,
  MessagesSquare,
  Package,
  PanelsTopLeft,
  Phone,
  Plug,
  Receipt,
  ReceiptText,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  Sliders,
  Smartphone,
  Sparkles,
  Tag,
  Target,
  Ticket,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserCircle,
  Users,
  Video,
  Webhook,
  Workflow,
  Zap,
} from 'lucide-react'

export type PrimarySectionKey =
  | 'explore'
  | 'home'
  | 'companies'
  | 'leads'
  | 'people'
  | 'lists'
  | 'marketing'
  | 'sales'
  | 'support'
  | 'reports'
  | 'automations'
  | 'integrations'
  | 'ai'
  | 'settings'

export interface PrimaryNavItem {
  key: PrimarySectionKey
  label: string
  to: string
  icon: ReactNode
}

export interface SecondaryNavItem {
  label: string
  to: string
  icon?: ReactNode
  badge?: string
  external?: boolean
}

export interface SecondaryNavGroup {
  title?: string
  collapsible?: boolean
  defaultOpen?: boolean
  items: SecondaryNavItem[]
}

export interface SidebarModuleEntry {
  key: PrimarySectionKey
  label: string
  to: string
  icon: ReactNode
  countKey?: 'companies' | 'leads' | 'contacts' | 'deals' | 'tickets' | 'tasks'
  dividerAfter?: boolean
  children?: SecondaryNavItem[]
}

export const SIDEBAR_MODULES: SidebarModuleEntry[] = [
  { key: 'explore', label: 'Explore', to: '/explore', icon: <Compass size={16} /> },
  { key: 'home', label: 'Home', to: '/home', icon: <Home size={16} /> },
  { key: 'companies', label: 'Companies', to: '/companies', icon: <Building2 size={16} />, countKey: 'companies' },
  { key: 'leads', label: 'Leads', to: '/leads', icon: <Target size={16} />, countKey: 'leads' },
  { key: 'people', label: 'Contacts', to: '/contacts', icon: <Users size={16} />, countKey: 'contacts' },
  { key: 'lists', label: 'Lists', to: '/lists', icon: <ListFilter size={16} />, dividerAfter: true },
  {
    key: 'marketing',
    label: 'Marketing',
    to: '/marketing',
    icon: <Megaphone size={16} />,
    children: [
      { label: 'Dashboard', to: '/marketing', icon: <BarChart3 size={15} /> },
      { label: 'Forms', to: '/marketing/forms', icon: <FileInput size={15} /> },
      { label: 'Landing Pages', to: '/marketing/landing-pages', icon: <PanelsTopLeft size={15} /> },
      { label: 'Email Templates', to: '/marketing/emails', icon: <Mail size={15} /> },
      { label: 'Campaigns', to: '/marketing/campaigns', icon: <Send size={15} /> },
      { label: 'Email Sequences', to: '/marketing/sequences', icon: <TrendingUp size={15} /> },
      { label: 'WhatsApp', to: '/marketing/sms', icon: <MessageSquare size={15} /> },
      { label: 'Social Media Posts', to: '/marketing/social', icon: <Globe size={15} /> },
      { label: 'Social Media Ads', to: '/marketing/ads', icon: <Sparkles size={15} /> },
      { label: 'Marketing Analytics', to: '/marketing/analytics', icon: <Activity size={15} /> },
      { label: 'Preference Center', to: '/marketing/preferences', icon: <Sliders size={15} /> },
    ],
  },
  {
    key: 'sales',
    label: 'Sales',
    to: '/sales',
    icon: <TrendingUp size={16} />,
    children: [
      { label: 'Dashboard', to: '/sales', icon: <Gauge size={15} /> },
      { label: 'Deals & Pipelines', to: '/sales/deals', icon: <Handshake size={15} /> },
      { label: 'Tasks', to: '/sales/tasks', icon: <CheckSquare size={15} /> },
      { label: 'Scheduler', to: '/sales/scheduler', icon: <CalendarClock size={15} /> },
      { label: 'Calls', to: '/sales/calls', icon: <Phone size={15} /> },
      { label: 'Meetings', to: '/sales/calendar', icon: <Video size={15} /> },
      { label: 'ProspectIQ', to: '/sales/prospects', icon: <Sparkles size={15} /> },
      { label: 'Quotes', to: '/sales/quotes', icon: <Receipt size={15} /> },
      { label: 'Invoices', to: '/sales/invoices', icon: <ReceiptText size={15} /> },
      { label: 'Documents', to: '/sales/proposals', icon: <FileText size={15} /> },
      { label: 'Products', to: '/sales/products', icon: <Package size={15} /> },
    ],
  },
  {
    key: 'support',
    label: 'Support',
    to: '/support',
    icon: <Headphones size={16} />,
    countKey: 'tickets',
    children: [
      { label: 'Dashboard', to: '/support', icon: <Gauge size={15} /> },
      { label: 'Tickets', to: '/support/tickets', icon: <Ticket size={15} /> },
      { label: 'Support Inbox', to: '/support/inbox', icon: <Inbox size={15} /> },
      { label: 'Live Chat', to: '/support/live-chat', icon: <MessagesSquare size={15} /> },
      { label: 'Live Operations', to: '/support/live-operations', icon: <Activity size={15} /> },
      { label: 'Knowledge Base', to: '/support/kb', icon: <BookOpen size={15} /> },
      { label: 'Canned Responses', to: '/support/canned-responses', icon: <MessageSquare size={15} /> },
      { label: 'SLA Policies', to: '/support/sla', icon: <CalendarClock size={15} /> },
      { label: 'Customer Feedback', to: '/support/feedback', icon: <Sparkles size={15} /> },
      { label: 'Chat Settings', to: '/support/chat-settings', icon: <Bot size={15} /> },
    ],
  },
  {
    key: 'automations',
    label: 'Automations',
    to: '/marketing/workflows',
    icon: <Workflow size={16} />,
    children: [
      { label: 'Workflow Builder', to: '/marketing/workflows', icon: <Workflow size={15} /> },
      { label: 'Execution History', to: '/marketing/automations', icon: <Activity size={15} /> },
      { label: 'Sales Automations', to: '/sales/automations', icon: <TrendingUp size={15} /> },
      { label: 'Support SLAs', to: '/support/automations', icon: <Headphones size={15} /> },
    ],
  },
  {
    key: 'reports',
    label: 'Reports',
    to: '/reports',
    icon: <BarChart3 size={16} />,
    children: [
      { label: 'Reports Dashboard', to: '/reports', icon: <BarChart3 size={15} /> },
      { label: 'CRM Analytics', to: '/crm/analytics', icon: <TrendingUp size={15} /> },
      { label: 'Email Analytics', to: '/marketing/email-analytics', icon: <MailCheck size={15} /> },
      { label: 'Web & Lead Analytics', to: '/marketing/analytics', icon: <Globe size={15} /> },
      { label: 'Support Reports', to: '/support/reports', icon: <Headphones size={15} /> },
    ],
  },
  {
    key: 'integrations',
    label: 'Integrations',
    to: '/settings/apps',
    icon: <Plug size={16} />,
    children: [
      { label: 'Marketplace', to: '/settings/apps', icon: <Plug size={15} /> },
      { label: 'API Keys', to: '/settings/api-keys', icon: <Key size={15} /> },
      { label: 'Webhooks', to: '/settings/webhooks', icon: <Webhook size={15} /> },
    ],
  },
  { key: 'ai', label: 'GoFox AI', to: '/ai', icon: <Sparkles size={16} />, dividerAfter: true },
  {
    key: 'settings',
    label: 'Settings',
    to: '/settings/profile',
    icon: <Settings size={16} />,
    children: [
      { label: 'My Profile', to: '/settings/profile', icon: <UserCircle size={15} /> },
      { label: 'Users & Teams', to: '/settings/users', icon: <Users size={15} /> },
      { label: 'General', to: '/settings/general', icon: <Settings size={15} /> },
      { label: 'Security', to: '/settings/security', icon: <Shield size={15} /> },
      { label: 'Billing', to: '/settings/billing', icon: <CreditCard size={15} /> },
      { label: 'Audit Log', to: '/settings/audit', icon: <Activity size={15} /> },
      { label: 'Import Data', to: '/settings/import', icon: <Upload size={15} /> },
      { label: 'Export Data', to: '/settings/export', icon: <Download size={15} /> },
      { label: 'Custom Fields', to: '/settings/custom-fields', icon: <Database size={15} /> },
      { label: 'Tags', to: '/settings/tags', icon: <Tag size={15} /> },
      { label: 'Email Accounts', to: '/settings/email', icon: <Mail size={15} /> },
      { label: 'Domains', to: '/settings/domains', icon: <Globe size={15} /> },
    ],
  },
]

export const PRIMARY_NAV: PrimaryNavItem[] = [
  { key: 'explore', label: 'Explore', to: '/explore', icon: <Compass size={16} /> },
  { key: 'home', label: 'Home', to: '/home', icon: <Home size={16} /> },
  { key: 'companies', label: 'Companies', to: '/companies', icon: <Building2 size={16} /> },
  { key: 'leads', label: 'Leads', to: '/leads', icon: <Target size={16} /> },
  { key: 'people', label: 'Contacts', to: '/contacts', icon: <Users size={16} /> },
  { key: 'lists', label: 'Lists', to: '/lists', icon: <ListFilter size={16} /> },
  { key: 'marketing', label: 'Marketing', to: '/marketing', icon: <Megaphone size={16} /> },
  { key: 'sales', label: 'Sales', to: '/sales', icon: <TrendingUp size={16} /> },
  { key: 'support', label: 'Support', to: '/support', icon: <Headphones size={16} /> },
  { key: 'reports', label: 'Reports', to: '/reports', icon: <BarChart3 size={16} /> },
  { key: 'automations', label: 'Automations', to: '/marketing/workflows', icon: <Workflow size={16} /> },
  { key: 'integrations', label: 'Integrations', to: '/settings/apps', icon: <Plug size={16} /> },
  { key: 'ai', label: 'GoFox AI', to: '/ai', icon: <Sparkles size={16} /> },
]

export function getPrimarySectionForPath(path: string): PrimarySectionKey {
  if (path === '/explore' || path === '/' || path === '/app') return 'explore'
  if (path === '/home' || path === '/dashboard') return 'home'
  if (path === '/ai' || path.startsWith('/ai/')) return 'ai'
  if (
    path.startsWith('/marketing/workflows') ||
    path.startsWith('/marketing/automations') ||
    path === '/sales/automations' ||
    path === '/support/automations'
  ) {
    return 'automations'
  }
  if (
    path === '/settings/apps' ||
    path.startsWith('/settings/apps/') ||
    path === '/settings/integrations' ||
    path === '/settings/api-keys' ||
    path === '/settings/webhooks'
  ) {
    return 'integrations'
  }
  if (path.startsWith('/settings') || path.startsWith('/general-settings') || path === '/compliance' || path === '/trash') return 'settings'
  if (path.startsWith('/sales')) return 'sales'
  if (path.startsWith('/lists') || path === '/marketing/lists') return 'lists'
  if (path.startsWith('/marketing/email-analytics')) return 'reports'
  if (path.startsWith('/marketing') || path.startsWith('/landing-editor')) return 'marketing'
  if (path.startsWith('/support') || path.startsWith('/inbox')) return 'support'
  if (path.startsWith('/companies')) return 'companies'
  if (path.startsWith('/contacts')) return 'people'
  if (path.startsWith('/leads')) return 'leads'
  if (path.startsWith('/reports') || path.startsWith('/crm/analytics') || path.startsWith('/email-analytics')) return 'reports'
  return 'explore'
}

export const SECONDARY_NAV_MAP: Partial<Record<PrimarySectionKey, SecondaryNavGroup[]>> = {
  home: [
    {
      title: 'Workspace',
      items: [
        { label: 'Main Dashboard', to: '/home', icon: <Gauge size={15} /> },
        { label: 'Recent Activities', to: '/marketing/activities', icon: <Activity size={15} /> },
        { label: 'Tasks', to: '/sales/tasks', icon: <CheckSquare size={15} /> },
        { label: 'Inbox', to: '/sales/inbox', icon: <Inbox size={15} /> },
        { label: 'Calendar Overview', to: '/sales/calendar', icon: <Calendar size={15} /> },
      ],
    },
  ],
  companies: [
    {
      title: 'Companies',
      items: [
        { label: 'All Companies', to: '/companies', icon: <Building2 size={15} /> },
        { label: 'Company Lists', to: '/lists?type=company', icon: <ListFilter size={15} /> },
        { label: 'Import Companies', to: '/settings/import', icon: <Upload size={15} /> },
        { label: 'Export Companies', to: '/settings/export', icon: <Download size={15} /> },
      ],
    },
  ],
  leads: [
    {
      title: 'Leads & Views',
      items: [
        { label: 'All Leads', to: '/leads', icon: <Layers size={15} /> },
        { label: 'Lead Map', to: '/leads/map', icon: <MapPin size={15} /> },
        { label: 'Added This Week', to: '/leads?filter=week', icon: <Calendar size={15} /> },
        { label: 'Closing This Month', to: '/leads?filter=closing', icon: <FileCheck size={15} /> },
        { label: 'Open Leads', to: '/leads?filter=open', icon: <Filter size={15} /> },
        { label: 'Hot Leads', to: '/leads?filter=hot', icon: <Flame size={15} /> },
      ],
    },
  ],
  people: [
    {
      title: 'Contacts',
      items: [
        { label: 'All Contacts', to: '/contacts', icon: <Users size={15} /> },
        { label: 'Contact Lists', to: '/lists?type=contact', icon: <ListFilter size={15} /> },
        { label: 'PeopleIQ', to: '/settings/people-iq', icon: <UserCheck size={15} /> },
        { label: 'Contact Import', to: '/settings/import', icon: <Upload size={15} /> },
        { label: 'Contact Export', to: '/settings/export', icon: <Download size={15} /> },
      ],
    },
  ],
  lists: [
    {
      title: 'Lists & Segments',
      items: [
        { label: 'All Lists', to: '/lists', icon: <ListFilter size={15} /> },
        { label: 'Contact Lists', to: '/lists?type=contact', icon: <Users size={15} /> },
        { label: 'Company Lists', to: '/lists?type=company', icon: <Building2 size={15} /> },
        { label: 'Lead Lists', to: '/lists?type=lead', icon: <Target size={15} /> },
      ],
    },
  ],
  sales: [
    {
      items: [{ label: 'Sales Dashboard', to: '/sales', icon: <Gauge size={15} /> }],
    },
    {
      title: 'Outreach',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Scheduler', to: '/sales/scheduler', icon: <CalendarClock size={15} /> },
        { label: 'Calls', to: '/sales/calls', icon: <Phone size={15} /> },
        { label: 'Meetings', to: '/sales/calendar', icon: <Video size={15} /> },
        { label: 'ProspectIQ', to: '/sales/prospects', icon: <Sparkles size={15} /> },
        { label: 'Email Templates', to: '/marketing/emails', icon: <Mail size={15} /> },
      ],
    },
    {
      title: 'Revenue',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Quotes', to: '/sales/quotes', icon: <Receipt size={15} /> },
        { label: 'Invoices', to: '/sales/invoices', icon: <ReceiptText size={15} /> },
        { label: 'Documents', to: '/sales/proposals', icon: <FileText size={15} /> },
        { label: 'Products', to: '/sales/products', icon: <Package size={15} /> },
      ],
    },
    {
      title: 'Strategy',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Pipelines & Deals', to: '/sales/deals', icon: <Handshake size={15} /> },
        { label: 'Quotas & Goals', to: '/sales/quotas', icon: <Target size={15} /> },
        { label: 'Tasks', to: '/sales/tasks', icon: <CheckSquare size={15} /> },
        { label: 'Sales Automations', to: '/sales/automations', icon: <Zap size={15} /> },
      ],
    },
  ],
  marketing: [
    {
      items: [{ label: 'Marketing Dashboard', to: '/marketing', icon: <Gauge size={15} /> }],
    },
    {
      title: 'Email',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Broadcasts', to: '/marketing/campaigns', icon: <Send size={15} /> },
        { label: 'Newsletters', to: '/marketing/newsletters', icon: <MailCheck size={15} /> },
        { label: 'Email Templates', to: '/marketing/emails', icon: <Mail size={15} /> },
        { label: 'Preference Center', to: '/marketing/preferences', icon: <Sliders size={15} /> },
      ],
    },
    {
      title: 'Channels & Lead Gen',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Smart Sequences', to: '/marketing/sequences', icon: <Workflow size={15} /> },
        { label: 'SMS & WhatsApp', to: '/marketing/sms', icon: <MessageSquare size={15} /> },
        { label: 'Forms', to: '/marketing/forms', icon: <FileInput size={15} /> },
        { label: 'Landing Pages', to: '/marketing/landing-pages', icon: <PanelsTopLeft size={15} /> },
        { label: 'Marketing Analytics', to: '/marketing/analytics', icon: <BarChart3 size={15} /> },
        { label: 'Audiences', to: '/lists', icon: <ListFilter size={15} /> },
        { label: 'Domain Setup', to: '/settings/domains', icon: <Settings size={15} /> },
      ],
    },
  ],
  support: [
    {
      items: [{ label: 'Support Dashboard', to: '/support', icon: <Gauge size={15} /> }],
    },
    {
      title: 'Operations',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Tickets', to: '/support/tickets', icon: <Ticket size={15} /> },
        { label: 'Support Inbox', to: '/support/inbox', icon: <Inbox size={15} /> },
        { label: 'Live Chat', to: '/support/live-chat', icon: <MessagesSquare size={15} /> },
        { label: 'Live Operations', to: '/support/live-operations', icon: <Activity size={15} /> },
      ],
    },
    {
      title: 'Service & Knowledge',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Knowledge Base', to: '/support/kb', icon: <BookOpen size={15} /> },
        { label: 'Canned Responses', to: '/support/canned-responses', icon: <MessageSquare size={15} /> },
        { label: 'SLA Policies', to: '/support/sla', icon: <CalendarClock size={15} /> },
        { label: 'Customer Feedback', to: '/support/feedback', icon: <Sparkles size={15} /> },
        { label: 'Chat Settings', to: '/support/chat-settings', icon: <Bot size={15} /> },
        { label: 'Support Reports', to: '/support/reports', icon: <BarChart3 size={15} /> },
      ],
    },
  ],
  reports: [
    {
      title: 'Reports & BI',
      items: [
        { label: 'Reports Dashboard', to: '/reports', icon: <BarChart3 size={15} /> },
        { label: 'CRM Analytics', to: '/crm/analytics', icon: <TrendingUp size={15} /> },
        { label: 'Email Analytics', to: '/marketing/email-analytics', icon: <MailCheck size={15} /> },
        { label: 'Web & Lead Analytics', to: '/marketing/analytics', icon: <Globe size={15} /> },
        { label: 'Support Reports', to: '/support/reports', icon: <Headphones size={15} /> },
      ],
    },
  ],
  automations: [
    {
      title: 'Automation & Workflows',
      items: [
        { label: 'Workflow Builder', to: '/marketing/workflows', icon: <Workflow size={15} /> },
        { label: 'Execution History', to: '/marketing/automations', icon: <Activity size={15} /> },
        { label: 'Sales Automations', to: '/sales/automations', icon: <TrendingUp size={15} /> },
        { label: 'Support SLAs', to: '/support/automations', icon: <Headphones size={15} /> },
      ],
    },
  ],
  integrations: [
    {
      title: 'Ecosystem',
      items: [
        { label: 'Marketplace', to: '/settings/apps', icon: <Plug size={15} /> },
        { label: 'API Keys', to: '/settings/api-keys', icon: <Key size={15} /> },
        { label: 'Webhooks', to: '/settings/webhooks', icon: <Webhook size={15} /> },
      ],
    },
  ],
  settings: [
    {
      title: 'Your settings',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'Profile', to: '/settings/profile', icon: <UserCircle size={14} /> },
        { label: 'Phone', to: '/settings/phone', icon: <Phone size={14} /> },
        { label: 'Calendar', to: '/settings/calendar', icon: <Calendar size={14} /> },
        { label: 'Email', to: '/settings/email', icon: <Mail size={14} /> },
        { label: 'Meetings', to: '/settings/meetings', icon: <Video size={14} /> },
      ],
    },
    {
      title: 'Administration',
      collapsible: true,
      defaultOpen: true,
      items: [
        { label: 'General', to: '/settings/general', icon: <Settings size={14} /> },
        { label: 'All features', to: '/settings/ai-features', icon: <Sparkles size={14} /> },
        { label: 'Security', to: '/settings/security', icon: <Shield size={14} /> },
        { label: 'Billing', to: '/settings/billing', icon: <CreditCard size={14} /> },
        { label: 'Users & teams', to: '/settings/users', icon: <Users size={14} /> },
        { label: 'Audit log', to: '/settings/audit', icon: <Activity size={14} /> },
        { label: 'Email security', to: '/settings/email-security', icon: <ShieldAlert size={14} /> },
      ],
    },
    {
      title: 'Data',
      collapsible: true,
      defaultOpen: false,
      items: [
        { label: 'Import', to: '/settings/import', icon: <Upload size={14} /> },
        { label: 'Export', to: '/settings/export', icon: <Download size={14} /> },
        { label: 'Scheduled exports', to: '/settings/scheduled-exports', icon: <CalendarClock size={14} /> },
        { label: 'PeopleIQ', to: '/settings/people-iq', icon: <UserCheck size={14} /> },
        { label: 'Trash', to: '/trash', icon: <Trash2 size={14} /> },
      ],
    },
    {
      title: 'Organization',
      collapsible: true,
      defaultOpen: false,
      items: [
        { label: 'Activity types', to: '/settings/activity-types', icon: <Activity size={14} /> },
        { label: 'Channels & sources', to: '/settings/sources', icon: <Globe size={14} /> },
        { label: 'Company types', to: '/settings/company-types', icon: <Building2 size={14} /> },
        { label: 'Competitors', to: '/settings/competitors', icon: <Target size={14} /> },
        { label: 'Custom fields', to: '/settings/custom-fields', icon: <Database size={14} /> },
        { label: 'Tags', to: '/settings/tags', icon: <Tag size={14} /> },
      ],
    },
    {
      title: 'Connections',
      collapsible: true,
      defaultOpen: false,
      items: [
        { label: 'API keys', to: '/settings/api-keys', icon: <Key size={14} /> },
        { label: 'Webhooks', to: '/settings/webhooks', icon: <Webhook size={14} /> },
        { label: 'Mobile devices', to: '/settings/mobile-devices', icon: <Smartphone size={14} /> },
      ],
    },
    {
      title: 'Website',
      collapsible: true,
      defaultOpen: false,
      items: [
        { label: 'Domains', to: '/settings/domains', icon: <Globe size={14} /> },
        { label: 'Tracking snippet', to: '/settings/tracking-snippet', icon: <FolderOpen size={14} /> },
      ],
    },
    {
      items: [{ label: 'Integrations', to: '/settings/apps', icon: <Plug size={14} /> }],
    },
  ],
}
