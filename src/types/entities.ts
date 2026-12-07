/**
 * Entity type definitions for the GoFox CRM application.
 * These types replace the generic `Row` type with proper TypeScript types.
 */

export type BaseRow = {
  id: string
  created_at: string
  updated_at: string
  deleted_at?: string | null
}

export type Company = BaseRow & {
  name: string
  domain?: string | null
  industry?: string | null
  city?: string | null
  country?: string | null
  phone?: string | null
  email?: string | null
  owner_id?: string | null
  status?: string | null
}

export type Contact = BaseRow & {
  first_name: string
  last_name?: string | null
  email?: string | null
  phone?: string | null
  designation?: string | null
  company_id?: string | null
  owner_id?: string | null
  status?: string | null
  score?: number | null
  tags?: string | null
}

export type Lead = BaseRow & {
  first_name: string
  last_name?: string | null
  email?: string | null
  phone?: string | null
  company?: string | null
  company_name?: string | null
  source?: string | null
  status?: string | null
  owner_id?: string | null
}

export type Deal = BaseRow & {
  name: string
  value?: number | null
  currency?: string | null
  stage_id?: string | null
  probability?: number | null
  expected_close?: string | null
  company_id?: string | null
  contact_id?: string | null
  owner_id?: string | null
  status?: string | null
}

export type Task = BaseRow & {
  title: string
  description?: string | null
  due_date?: string | null
  status?: string | null
  priority?: string | null
  assignee_id?: string | null
  contact_id?: string | null
  deal_id?: string | null
  company_id?: string | null
}

export type Ticket = BaseRow & {
  subject: string
  description?: string | null
  status?: string | null
  priority?: string | null
  contact_id?: string | null
  assignee_id?: string | null
  company_id?: string | null
}

export type User = BaseRow & {
  name: string
  email: string
  role: 'owner' | 'admin' | 'manager' | 'sales' | 'marketer' | 'support'
  title?: string | null
  avatar_hue?: number | null
}

export type Stage = BaseRow & {
  name: string
  pipeline_id?: string | null
  order?: number | null
  probability?: number | null
}

export type List = BaseRow & {
  name: string
  description?: string | null
  entity_type?: string | null
}

export type Campaign = BaseRow & {
  name: string
  status?: string | null
  channel?: string | null
  subject?: string | null
}

export type Sequence = BaseRow & {
  name: string
  status?: string | null
}

export type Document = BaseRow & {
  name: string
  doc_type?: 'proposal' | 'quote' | 'invoice' | null
  status?: string | null
  total?: number | null
  currency?: string | null
  due_date?: string | null
  issue_date?: string | null
}

export type Product = BaseRow & {
  name: string
  description?: string | null
  unit_price?: number | null
  currency?: string | null
}

export type Workflow = BaseRow & {
  name: string
  trigger_type?: string | null
  module?: string | null
  status?: string | null
  nodes?: string | null
}

export type WorkflowRun = BaseRow & {
  workflow_id?: string | null
  workflow_name?: string | null
  module?: string | null
  trigger_event?: string | null
  status?: string | null
  log?: string | null
}

export type Template = BaseRow & {
  name: string
  category?: string | null
  subject?: string | null
  status?: string | null
}

export type Form = BaseRow & {
  name: string
  status?: string | null
}

export type LandingPage = BaseRow & {
  name: string
  slug?: string | null
  status?: string | null
  published_at?: string | null
  views?: number | null
}

export type SlaPolicy = BaseRow & {
  name: string
  description?: string | null
}

export type File = BaseRow & {
  name: string
  size?: number | null
  mime_type?: string | null
}

export type Notification = BaseRow & {
  title: string
  body?: string | null
  entity_type?: string | null
  entity_id?: string | null
  read_at?: string | null
}

// Generic row type for backward compatibility (use sparingly)
// Using `any` for backward compatibility with existing codebase
export type Row = Record<string, any>
