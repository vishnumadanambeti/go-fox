import { DEFAULT_DATE_SPEC, type DateRangeSpec } from '../../lib/date-ranges'

export type WidgetType =
  | 'metrics'
  | 'quotas'
  | 'hot_leads'
  | 'pipeline'
  | 'leaderboard'
  | 'revenue_trend'
  | 'list_summary'

export type MetricKey =
  | 'newLeads'
  | 'openLeads'
  | 'sales'
  | 'wonDeals'
  | 'lostDeals'
  | 'conversionRate'
  | 'avgDealValue'

export interface SalesWidgetConfig {
  id: string
  type: WidgetType
  title: string
  width: 'half' | 'full'
  visibleMetrics?: MetricKey[]
  hotThreshold?: number
  maxRows?: number
}

export interface SalesDashboardConfig {
  id: string
  name: string
  ownerId: string
  ownerName: string
  visibility: 'private' | 'team' | 'org'
  isDefault: boolean
  dateSpec: DateRangeSpec
  widgets: SalesWidgetConfig[]
  updatedAt: string
}

export const ALL_METRIC_KEYS: { key: MetricKey; label: string; description: string }[] = [
  { key: 'newLeads', label: 'New leads', description: 'Leads created within the selected period' },
  { key: 'openLeads', label: 'Open leads', description: 'Open pipeline value and active opportunities' },
  { key: 'sales', label: 'Sales', description: 'Closed-won revenue in the selected period' },
  { key: 'wonDeals', label: 'Won deals', description: 'Deals closed-won within the period' },
  { key: 'lostDeals', label: 'Lost deals', description: 'Deals marked lost within the period' },
  { key: 'conversionRate', label: 'Conversion rate', description: 'Won deals divided by total closed deals' },
  { key: 'avgDealValue', label: 'Avg deal value', description: 'Average value of won deals in the period' },
]

export const WIDGET_CATALOG: {
  type: WidgetType
  title: string
  desc: string
  defaultWidth: 'half' | 'full'
  category: 'Sales' | 'Leads' | 'Reports'
}[] = [
  { type: 'leaderboard', title: 'Leaderboard', desc: 'Rank by sales or activities', defaultWidth: 'half', category: 'Sales' },
  { type: 'list_summary', title: 'List summary', desc: 'Totals for saved lists', defaultWidth: 'half', category: 'Leads' },
  { type: 'metrics', title: 'Metrics', desc: 'Leads, pipeline, and sales', defaultWidth: 'full', category: 'Sales' },
  { type: 'pipeline', title: 'Pipeline', desc: 'Open leads by stage', defaultWidth: 'half', category: 'Sales' },
  { type: 'quotas', title: 'Quotas', desc: 'Track quota progress', defaultWidth: 'half', category: 'Sales' },
  { type: 'hot_leads', title: 'Hot leads', desc: 'Lead list · top priority', defaultWidth: 'half', category: 'Leads' },
  { type: 'revenue_trend', title: 'Revenue trend', desc: 'Sales velocity over time', defaultWidth: 'full', category: 'Reports' },
]

export function createDefaultSalesDashboard(ownerId: string, ownerName: string): SalesDashboardConfig {
  return {
    id: 'default-sales',
    name: ownerName ? `${ownerName.split(' ')[0]}'s dashboard` : 'Sales dashboard',
    ownerId,
    ownerName: ownerName || 'Workspace Owner',
    visibility: 'private',
    isDefault: true,
    dateSpec: DEFAULT_DATE_SPEC,
    widgets: [
      {
        id: 'w-metrics',
        type: 'metrics',
        title: 'Sales metrics',
        width: 'full',
        visibleMetrics: ['newLeads', 'openLeads', 'sales', 'wonDeals', 'conversionRate'],
      },
      { id: 'w-quotas', type: 'quotas', title: 'Sales and activity quotas', width: 'half' },
      { id: 'w-hot-leads', type: 'hot_leads', title: 'Hot leads', width: 'half', hotThreshold: 0, maxRows: 5 },
      { id: 'w-pipeline', type: 'pipeline', title: 'Pipeline by stage', width: 'half' },
      { id: 'w-leaderboard', type: 'leaderboard', title: 'Sales leaderboard', width: 'half' },
    ],
    updatedAt: new Date().toISOString(),
  }
}
