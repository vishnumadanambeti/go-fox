// Single source of truth for the D1 schema. Applied idempotently on the first
// request an isolate handles (see db.ts). Every business table carries org_id;
// tenant scoping is enforced in queries, never trusted from the client.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orgs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  currencies TEXT NOT NULL DEFAULT 'USD,EUR,GBP,INR,AED',
  timezone TEXT NOT NULL DEFAULT 'Asia/Calcutta',
  locale TEXT NOT NULL DEFAULT 'en',
  website TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  country TEXT,
  tax_id TEXT,
  logo_url TEXT,
  letterhead TEXT,
  subscription_id TEXT,
  plan_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  trial_start TEXT,
  trial_end TEXT,
  storage_used_mb INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL,
  title TEXT,
  phone TEXT,
  avatar_hue INTEGER NOT NULL DEFAULT 24,
  avatar_url TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  theme TEXT NOT NULL DEFAULT 'light',
  locale TEXT NOT NULL DEFAULT 'en',
  timezone TEXT,
  last_login TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  org_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_idx ON sessions(token_hash);

CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  invited_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  domain TEXT,
  industry TEXT,
  size TEXT,
  rating REAL DEFAULT 0,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  owner_id TEXT,
  description TEXT,
  tags TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS companies_org_idx ON companies(org_id, deleted_at);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT,
  designation TEXT,
  company_id TEXT,
  email TEXT,
  email_opt_out INTEGER NOT NULL DEFAULT 0,
  phone TEXT,
  tags TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  linkedin TEXT,
  twitter TEXT,
  owner_id TEXT,
  source TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  photo_url TEXT,
  avatar_url TEXT,
  from_lead_id TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS contacts_org_idx ON contacts(org_id, deleted_at);
CREATE INDEX IF NOT EXISTS contacts_org_status_idx ON contacts(org_id, status, deleted_at);
CREATE INDEX IF NOT EXISTS contacts_org_email_idx ON contacts(org_id, email);
CREATE INDEX IF NOT EXISTS contacts_org_company_idx ON contacts(org_id, company_id);

CREATE TABLE IF NOT EXISTS import_history (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'contacts',
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  total_rows INTEGER NOT NULL DEFAULT 0,
  successful_rows INTEGER NOT NULL DEFAULT 0,
  failed_rows INTEGER NOT NULL DEFAULT 0,
  skipped_rows INTEGER NOT NULL DEFAULT 0,
  error_details TEXT,
  imported_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS import_history_org_idx ON import_history(org_id, entity_type, created_at DESC);

CREATE TABLE IF NOT EXISTS contact_saved_views (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_shared INTEGER NOT NULL DEFAULT 0,
  filter_config TEXT NOT NULL,
  columns_config TEXT,
  sort_by TEXT,
  sort_dir TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS contact_saved_views_org_user_idx ON contact_saved_views(org_id, user_id);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  lead_type TEXT NOT NULL DEFAULT 'person',
  first_name TEXT NOT NULL,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  company_name TEXT,
  job_title TEXT,
  source TEXT NOT NULL DEFAULT 'Manual',
  status TEXT NOT NULL DEFAULT 'new',
  owner_id TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  priority TEXT NOT NULL DEFAULT 'medium',
  address TEXT,
  website TEXT,
  description TEXT,
  tags TEXT,
  birthday TEXT,
  value REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  industry TEXT,
  photo_url TEXT,
  avatar_url TEXT,
  opt_out INTEGER NOT NULL DEFAULT 0,
  converted_contact_id TEXT,
  converted_deal_id TEXT,
  converted_company_id TEXT,
  converted_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS leads_org_idx ON leads(org_id, deleted_at);

CREATE TABLE IF NOT EXISTS lists (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'static',
  category TEXT NOT NULL DEFAULT 'General',
  description TEXT,
  criteria TEXT,
  owner_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS list_members (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  list_id TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'contact',
  entity_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS list_members_uniq ON list_members(list_id, entity_id);

CREATE TABLE IF NOT EXISTS pipelines (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stages (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  pipeline_id TEXT NOT NULL,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  probability INTEGER NOT NULL DEFAULT 10,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  contact_id TEXT,
  company_id TEXT,
  pipeline_id TEXT,
  stage_id TEXT,
  value REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  probability INTEGER NOT NULL DEFAULT 10,
  expected_close TEXT,
  owner_id TEXT,
  source TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  description TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS deals_org_idx ON deals(org_id, deleted_at);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'task',
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  owner_id TEXT,
  assignee_id TEXT,
  due_date TEXT,
  recurrence TEXT,
  related_type TEXT,
  related_id TEXT,
  completed_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tasks_org_idx ON tasks(org_id, deleted_at);
CREATE INDEX IF NOT EXISTS tasks_related_idx ON tasks(org_id, related_type, related_id);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  all_day INTEGER NOT NULL DEFAULT 0,
  location TEXT,
  meeting_url TEXT,
  type TEXT NOT NULL DEFAULT 'meeting',
  owner_id TEXT,
  attendees TEXT,
  related_type TEXT,
  related_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_org_idx ON events(org_id, start_at);

CREATE TABLE IF NOT EXISTS calls (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'outbound',
  number TEXT NOT NULL,
  contact_id TEXT,
  owner_id TEXT,
  started_at TEXT NOT NULL,
  duration INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'logged',
  outcome TEXT,
  notes TEXT,
  provider TEXT,
  recording_url TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sla_policies (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium',
  first_response_mins INTEGER NOT NULL DEFAULT 60,
  resolution_mins INTEGER NOT NULL DEFAULT 480,
  business_hours TEXT NOT NULL DEFAULT 'Mon-Fri 09:00-18:00',
  status TEXT NOT NULL DEFAULT 'active',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  contact_id TEXT,
  company_id TEXT,
  channel TEXT NOT NULL DEFAULT 'email',
  category TEXT NOT NULL DEFAULT 'General',
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  assignee_id TEXT,
  sla_policy_id TEXT,
  first_response_due TEXT,
  resolution_due TEXT,
  first_response_at TEXT,
  resolved_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tickets_org_idx ON tickets(org_id, deleted_at);

CREATE TABLE IF NOT EXISTS ticket_messages (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  ticket_id TEXT NOT NULL,
  author_type TEXT NOT NULL DEFAULT 'agent',
  author_id TEXT,
  body TEXT NOT NULL,
  internal INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS kb_articles (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  body TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  views INTEGER NOT NULL DEFAULT 0,
  author_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_templates (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  subject TEXT,
  preview_text TEXT,
  body TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  owner_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'email',
  type TEXT NOT NULL DEFAULT 'broadcast',
  category TEXT NOT NULL DEFAULT 'General',
  sender TEXT,
  reply_to TEXT,
  preview_text TEXT,
  list_id TEXT,
  template_id TEXT,
  subject TEXT,
  content TEXT,
  scheduled_at TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  send_days TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  audience_count INTEGER NOT NULL DEFAULT 0,
  suppressed_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  delivered INTEGER NOT NULL DEFAULT 0,
  opened INTEGER NOT NULL DEFAULT 0,
  clicked INTEGER NOT NULL DEFAULT 0,
  bounced INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  provider TEXT,
  sent_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaign_recipients (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  contact_id TEXT,
  contact_name TEXT,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'delivered',
  delivered_at TEXT,
  opened_at TEXT,
  clicked_at TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_campaign ON campaign_recipients(org_id, campaign_id);

CREATE TABLE IF NOT EXISTS sequences (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  exit_on_reply INTEGER NOT NULL DEFAULT 1,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sequence_steps (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  sequence_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'email',
  subject TEXT,
  body TEXT,
  delay_days INTEGER NOT NULL DEFAULT 0,
  template_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sequence_enrolments (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  sequence_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  current_step INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  next_run_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS forms (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  fields TEXT NOT NULL DEFAULT '[]',
  success_message TEXT,
  mapping TEXT NOT NULL DEFAULT 'lead',
  consent_text TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  submission_count INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS forms_slug_org_idx ON forms(org_id, slug) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS form_submissions (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  form_id TEXT NOT NULL,
  data TEXT NOT NULL,
  contact_id TEXT,
  lead_id TEXT,
  source TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS form_views (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  form_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS form_views_org_form_created_idx ON form_views(org_id, form_id, created_at);
CREATE INDEX IF NOT EXISTS form_views_org_created_form_idx ON form_views(org_id, created_at, form_id);
CREATE INDEX IF NOT EXISTS form_submissions_org_form_created_idx ON form_submissions(org_id, form_id, created_at);
CREATE INDEX IF NOT EXISTS form_submissions_org_created_form_idx ON form_submissions(org_id, created_at, form_id);

CREATE TABLE IF NOT EXISTS landing_pages (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  template TEXT NOT NULL DEFAULT 'lead-magnet',
  blocks TEXT NOT NULL DEFAULT '[]',
  form_id TEXT,
  seo_title TEXT,
  seo_description TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS pages_slug_org_idx ON landing_pages(org_id, slug) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'blog',
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  body TEXT,
  excerpt TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  author_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  published_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  folder TEXT NOT NULL DEFAULT 'All files',
  mime TEXT,
  size INTEGER NOT NULL DEFAULT 0,
  provider TEXT NOT NULL DEFAULT 'local',
  data TEXT,
  related_type TEXT,
  related_id TEXT,
  owner_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sku TEXT,
  type TEXT NOT NULL DEFAULT 'service',
  description TEXT,
  unit_price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  tax_rate REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'quote',
  number TEXT NOT NULL,
  title TEXT,
  contact_id TEXT,
  company_id TEXT,
  deal_id TEXT,
  issue_date TEXT,
  due_date TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  discount REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 0,
  lines TEXT NOT NULL DEFAULT '[]',
  subtotal REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  notes TEXT,
  terms TEXT,
  locked INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  document_id TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  provider TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  provider_ref TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workflows (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  module TEXT NOT NULL DEFAULT 'marketing',
  status TEXT NOT NULL DEFAULT 'draft',
  trigger_type TEXT NOT NULL,
  trigger_config TEXT NOT NULL DEFAULT '{}',
  nodes TEXT NOT NULL DEFAULT '[]',
  edges TEXT DEFAULT '[]',
  version INTEGER NOT NULL DEFAULT 1,
  owner_id TEXT,
  description TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workflow_runs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  workflow_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  trigger_event TEXT,
  entity_type TEXT,
  entity_id TEXT,
  status TEXT NOT NULL DEFAULT 'running',
  current_node TEXT,
  log TEXT NOT NULL DEFAULT '[]',
  resume_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  finished_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS wf_runs_idem_idx ON workflow_runs(idempotency_key);

CREATE TABLE IF NOT EXISTS integrations (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_connected',
  mode TEXT NOT NULL DEFAULT 'live',
  account TEXT,
  scopes TEXT,
  note TEXT,
  last_sync TEXT,
  config TEXT,
  created_at TEXT NOT NULL
);

-- OAuth tokens live server-side only, never sent to the client.
CREATE TABLE IF NOT EXISTS integration_tokens (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  account TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_type TEXT,
  scope TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_integration_tokens_org_provider ON integration_tokens (org_id, provider);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  actor_id TEXT,
  type TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  summary TEXT NOT NULL,
  metadata TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS activities_org_idx ON activities(org_id, created_at);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  entity_type TEXT,
  entity_id TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications(org_id, user_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  actor_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  before_json TEXT,
  after_json TEXT,
  ip TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  metrics TEXT,
  filters TEXT,
  visibility TEXT NOT NULL DEFAULT 'team',
  owner_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS web_events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  visitor_id TEXT,
  event TEXT NOT NULL,
  url TEXT,
  referrer TEXT,
  utm_source TEXT,
  utm_campaign TEXT,
  contact_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'linkedin',
  content TEXT,
  media TEXT,
  account TEXT,
  scheduled_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  provider_id TEXT,
  error TEXT,
  author_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  body TEXT NOT NULL,
  sources TEXT,
  created_at TEXT NOT NULL
);

-- ---------------------------------------------------------------- Gmail
-- Synchronised mailbox messages. Provider ids are unique per tenant+provider so a re-sync
-- never duplicates a message. Bodies are stored server-side and the raw MIME is not persisted.
CREATE TABLE IF NOT EXISTS email_messages (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'gmail',
  account TEXT,
  provider_message_id TEXT NOT NULL,
  thread_id TEXT,
  direction TEXT NOT NULL DEFAULT 'inbound',
  folder TEXT NOT NULL DEFAULT 'inbox',
  from_email TEXT,
  from_name TEXT,
  to_emails TEXT,
  cc_emails TEXT,
  bcc_emails TEXT,
  subject TEXT,
  snippet TEXT,
  body_html TEXT,
  body_text TEXT,
  attachments TEXT,
  labels TEXT,
  has_attachments INTEGER NOT NULL DEFAULT 0,
  unread INTEGER NOT NULL DEFAULT 0,
  starred INTEGER NOT NULL DEFAULT 0,
  rfc_message_id TEXT,
  received_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS email_messages_provider_idx ON email_messages(org_id, provider, provider_message_id);
CREATE INDEX IF NOT EXISTS email_messages_list_idx ON email_messages(org_id, folder, received_at DESC);
CREATE INDEX IF NOT EXISTS email_messages_thread_idx ON email_messages(org_id, thread_id);

-- Checkpoint for Gmail history-based incremental sync.
CREATE TABLE IF NOT EXISTS email_sync_state (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'gmail',
  account TEXT,
  history_id TEXT,
  cursor TEXT,
  status TEXT NOT NULL DEFAULT 'idle',
  last_sync TEXT,
  last_error TEXT,
  messages_synced INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- User-level multi-account email integrations (Gmail, Microsoft Outlook, IMAP/SMTP).
CREATE TABLE IF NOT EXISTS email_accounts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  account_email TEXT NOT NULL,
  display_name TEXT,
  connection_status TEXT NOT NULL DEFAULT 'connected',
  access_token TEXT,
  refresh_token TEXT,
  encrypted_refresh_token TEXT,
  token_type TEXT DEFAULT 'Bearer',
  scope TEXT,
  expires_at TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  imap_host TEXT,
  imap_port INTEGER,
  imap_security TEXT,
  smtp_host TEXT,
  smtp_port INTEGER,
  smtp_security TEXT,
  smtp_username TEXT,
  smtp_password TEXT,
  last_sync TEXT,
  last_error TEXT,
  messages_synced INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_accounts_org_user ON email_accounts (org_id, user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_email_accounts_user_provider_email ON email_accounts (org_id, user_id, provider, account_email);

-- ---------------------------------------------------------------- PLATFORM ADMINISTRATION
-- Platform-wide membership plans
CREATE TABLE IF NOT EXISTS platform_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  monthly_price REAL NOT NULL DEFAULT 0,
  annual_price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  trial_days INTEGER NOT NULL DEFAULT 14,
  included_users INTEGER NOT NULL DEFAULT 1,
  additional_user_price REAL NOT NULL DEFAULT 0,
  max_contacts INTEGER,
  max_leads INTEGER,
  email_quota_monthly INTEGER,
  sequence_quota_monthly INTEGER,
  whatsapp_quota_monthly INTEGER,
  sms_quota_monthly INTEGER,
  ai_credits_monthly INTEGER,
  storage_quota_mb INTEGER,
  features TEXT NOT NULL DEFAULT '{}',
  limits TEXT NOT NULL DEFAULT '{}',
  overage_rules TEXT NOT NULL DEFAULT '{}',
  grace_period_days INTEGER NOT NULL DEFAULT 7,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_public INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Organization subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL UNIQUE,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'trial',
  billing_interval TEXT NOT NULL DEFAULT 'monthly',
  started_at TEXT NOT NULL,
  trial_ends_at TEXT,
  current_period_start TEXT NOT NULL,
  current_period_end TEXT NOT NULL,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  canceled_at TEXT,
  payment_provider TEXT,
  payment_provider_subscription_id TEXT,
  billing_email TEXT,
  billing_name TEXT,
  billing_address TEXT,
  billing_city TEXT,
  billing_state TEXT,
  billing_postal_code TEXT,
  billing_country TEXT,
  tax_id TEXT,
  tax_rate REAL NOT NULL DEFAULT 0,
  metadata TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (org_id) REFERENCES orgs(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES platform_plans(id)
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_org ON subscriptions(org_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);

-- Subscription items (for multi-component plans)
CREATE TABLE IF NOT EXISTS subscription_items (
  id TEXT PRIMARY KEY,
  subscription_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  created_at TEXT NOT NULL,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft',
  currency TEXT NOT NULL DEFAULT 'USD',
  subtotal REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  due_date TEXT,
  paid_at TEXT,
  voided_at TEXT,
  payment_provider TEXT,
  payment_provider_invoice_id TEXT,
  billing_url TEXT,
  pdf_url TEXT,
  line_items TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (org_id) REFERENCES orgs(id) ON DELETE CASCADE,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(org_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_subscription ON invoices(subscription_id);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  invoice_id TEXT,
  subscription_id TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending',
  payment_provider TEXT,
  payment_provider_payment_id TEXT,
  payment_method TEXT,
  failure_code TEXT,
  failure_message TEXT,
  metadata TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (org_id) REFERENCES orgs(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_payments_org ON payments(org_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Usage tracking for entitlement enforcement
CREATE TABLE IF NOT EXISTS usage_records (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  value REAL NOT NULL DEFAULT 0,
  recorded_at TEXT NOT NULL,
  FOREIGN KEY (org_id) REFERENCES orgs(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_org_metric_period ON usage_records(org_id, metric_name, period_start, period_end);

-- Platform administrators (separate from org users)
CREATE TABLE IF NOT EXISTS platform_admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  permissions TEXT NOT NULL DEFAULT '[]',
  last_login TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Platform audit log (separate from org audit logs)
CREATE TABLE IF NOT EXISTS platform_audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  org_id TEXT,
  before_json TEXT,
  after_json TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_platform_audit_admin ON platform_audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_platform_audit_org ON platform_audit_logs(org_id);
CREATE INDEX IF NOT EXISTS idx_platform_audit_created ON platform_audit_logs(created_at);

-- System health metrics
CREATE TABLE IF NOT EXISTS system_health_metrics (
  id TEXT PRIMARY KEY,
  metric_name TEXT NOT NULL,
  metric_value REAL NOT NULL,
  metric_unit TEXT,
  tags TEXT,
  recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_health_metric_name ON system_health_metrics(metric_name);
CREATE INDEX IF NOT EXISTS idx_health_recorded ON system_health_metrics(recorded_at);

-- Platform incidents
CREATE TABLE IF NOT EXISTS platform_incidents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  description TEXT,
  affected_services TEXT NOT NULL DEFAULT '[]',
  started_at TEXT NOT NULL,
  resolved_at TEXT,
  resolved_by TEXT,
  postmortem_url TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ================================================================
-- EMAIL ANALYTICS, TRACKING & WEBHOOK ENGINE
-- ================================================================

-- Individual raw email delivery records and tracking events
CREATE TABLE IF NOT EXISTS email_tracking_events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  campaign_id TEXT,
  recipient_id TEXT,
  contact_id TEXT,
  event_type TEXT NOT NULL, -- 'sent', 'delivered', 'open', 'click', 'bounce', 'soft_bounce', 'hard_bounce', 'unsubscribe', 'complaint'
  tracking_id TEXT,
  provider TEXT,
  provider_message_id TEXT,
  provider_event_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  is_bot INTEGER NOT NULL DEFAULT 0,
  link_id TEXT,
  target_url TEXT,
  bounce_code TEXT,
  bounce_reason TEXT,
  event_timestamp TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_events_org_time ON email_tracking_events(org_id, event_timestamp);
CREATE INDEX IF NOT EXISTS idx_email_events_camp_type ON email_tracking_events(org_id, campaign_id, event_type);
CREATE INDEX IF NOT EXISTS idx_email_events_recipient ON email_tracking_events(recipient_id);
CREATE INDEX IF NOT EXISTS idx_email_events_contact ON email_tracking_events(org_id, contact_id);
CREATE INDEX IF NOT EXISTS idx_email_events_track ON email_tracking_events(tracking_id);
CREATE INDEX IF NOT EXISTS idx_email_events_prov_msg ON email_tracking_events(provider_message_id);

-- Individual tracked hyperlinks rewritten in outgoing emails
CREATE TABLE IF NOT EXISTS email_tracking_links (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  campaign_id TEXT,
  recipient_id TEXT,
  tracking_id TEXT NOT NULL UNIQUE,
  original_url TEXT NOT NULL,
  click_count INTEGER NOT NULL DEFAULT 0,
  unique_clickers INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_links_camp ON email_tracking_links(org_id, campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_links_track ON email_tracking_links(tracking_id);

-- Webhook ingestion audit log for multi-provider support (SES, SendGrid, Mailgun, Resend)
CREATE TABLE IF NOT EXISTS email_webhook_logs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  event_id TEXT,
  event_type TEXT,
  payload TEXT,
  processing_status TEXT NOT NULL DEFAULT 'processed', -- 'processed', 'ignored', 'failed', 'duplicate'
  error_message TEXT,
  received_at TEXT NOT NULL,
  processed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_email_wh_prov_event ON email_webhook_logs(provider, event_id);

-- Organization-level unsubscribe & suppression list
CREATE TABLE IF NOT EXISTS email_unsubscribes (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  contact_id TEXT,
  email_address TEXT NOT NULL,
  campaign_id TEXT,
  reason TEXT,
  source TEXT NOT NULL DEFAULT 'link', -- 'link', 'webhook', 'manual', 'bounce'
  unsubscribed_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_email_unsub_org_email ON email_unsubscribes(org_id, email_address);
CREATE INDEX IF NOT EXISTS idx_email_unsub_contact ON email_unsubscribes(org_id, contact_id);

-- Durable D1 rate-limiting buckets for public endpoints
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limits_reset_idx ON rate_limits(reset_at);
`;
