import { SCHEMA } from './schema'

export type Env = {
  ASSETS: Fetcher
  DB: D1Database
  /** Public Firebase project id used to verify Google SSO ID tokens. */
  FIREBASE_PROJECT_ID?: string
  /** Canonical public origin for OAuth redirect URIs (falls back to request headers). */
  APP_ORIGIN?: string
  /** Alternative public base URL used to build OAuth redirect URIs. */
  APP_BASE_URL?: string
  /** Google OAuth web client. Both values are required for Gmail to connect. */
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  /** Exact redirect URI registered in Google Cloud Console. */
  GOOGLE_REDIRECT_URI?: string
  /** Optional HMAC secret used to sign the OAuth state parameter. */
  GOOGLE_OAUTH_STATE_SECRET?: string
  MICROSOFT_CLIENT_ID?: string
  MICROSOFT_CLIENT_SECRET?: string
}

export const nowIso = () => new Date().toISOString()
export const uid = () => crypto.randomUUID()

export function jsonParse<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback
  if (typeof raw !== 'string') return raw as T
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function toJson(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value ?? null)
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime())
  d.setUTCDate(d.getUTCDate() + days)
  return d
}

export function addMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60_000)
}

/** Deterministic PRNG so seeded demo data is stable between resets. */
export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Applies the schema once per isolate and seeds the demo organisation on an
 * empty database. Schema statements are idempotent, so a cold start after a
 * deployment is safe.
 */
let ready: Promise<void> | null = null

export function ensureDb(env: Env): Promise<void> {
  if (!ready) {
    ready = (async () => {
      // Strip SQL comments before splitting: a `;` inside a comment would otherwise cut a
      // statement in half and D1 would reject the fragment with a syntax error.
      const statements = SCHEMA.replace(/--[^\n]*/g, '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => env.DB.prepare(s))
      for (let i = 0; i < statements.length; i += 40) {
        await env.DB.batch(statements.slice(i, i + 40))
      }
      const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM orgs').first<{ n: number }>()
      if (!row || row.n === 0) {
        const { seed } = await import('./seed')
        await seed(env)
      }
      // Columns added after the first deployment. ALTER TABLE has no IF NOT EXISTS in D1, so a
      // duplicate-column error means the migration already ran and is safe to ignore.
      for (const statement of [
        'ALTER TABLE integrations ADD COLUMN config TEXT',
        'ALTER TABLE integration_tokens ADD COLUMN config TEXT',
        'ALTER TABLE workflows ADD COLUMN edges TEXT',
        'ALTER TABLE landing_pages ADD COLUMN html TEXT',
        'ALTER TABLE landing_pages ADD COLUMN css TEXT',
        'ALTER TABLE landing_pages ADD COLUMN css_custom TEXT',
        'ALTER TABLE email_templates ADD COLUMN html TEXT',
        'ALTER TABLE email_templates ADD COLUMN css TEXT',
        'ALTER TABLE email_templates ADD COLUMN plain_text TEXT',
        'ALTER TABLE email_templates ADD COLUMN builder TEXT',
        'ALTER TABLE email_templates ADD COLUMN thumbnail TEXT',
        'ALTER TABLE email_templates ADD COLUMN document_json TEXT',
        'ALTER TABLE companies ADD COLUMN size TEXT',
        'ALTER TABLE companies ADD COLUMN rating REAL DEFAULT 0',
        'ALTER TABLE leads ADD COLUMN lead_type TEXT NOT NULL DEFAULT "person"',
        'ALTER TABLE leads ADD COLUMN birthday TEXT',
        'ALTER TABLE leads ADD COLUMN value REAL NOT NULL DEFAULT 0',
        'ALTER TABLE leads ADD COLUMN currency TEXT NOT NULL DEFAULT "USD"',
        'ALTER TABLE leads ADD COLUMN industry TEXT',
        'ALTER TABLE users ADD COLUMN avatar_url TEXT',
        'ALTER TABLE contacts ADD COLUMN photo_url TEXT',
        'ALTER TABLE contacts ADD COLUMN avatar_url TEXT',
        'ALTER TABLE leads ADD COLUMN photo_url TEXT',
        'ALTER TABLE leads ADD COLUMN avatar_url TEXT',
        'ALTER TABLE companies ADD COLUMN logo_url TEXT',
        'ALTER TABLE lists ADD COLUMN criteria TEXT',
        'ALTER TABLE campaigns ADD COLUMN body_html TEXT',
        'ALTER TABLE campaigns ADD COLUMN reply_to TEXT',
        'ALTER TABLE campaigns ADD COLUMN preview_text TEXT',
        'ALTER TABLE campaigns ADD COLUMN send_days TEXT',
        'ALTER TABLE campaigns ADD COLUMN failed_count INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE forms ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE tickets ADD COLUMN team_id TEXT',
        'ALTER TABLE tickets ADD COLUMN tags TEXT',
        'ALTER TABLE tickets ADD COLUMN satisfaction_score INTEGER',
        'ALTER TABLE tickets ADD COLUMN satisfaction_comment TEXT',
        'ALTER TABLE tickets ADD COLUMN closed_at TEXT',
        'ALTER TABLE ticket_messages ADD COLUMN attachments TEXT',
        'ALTER TABLE kb_articles ADD COLUMN helpful_count INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE kb_articles ADD COLUMN unhelpful_count INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE kb_articles ADD COLUMN tags TEXT',
        'ALTER TABLE campaign_recipients ADD COLUMN tracking_id TEXT',
        'ALTER TABLE campaign_recipients ADD COLUMN provider_message_id TEXT',
        'ALTER TABLE campaign_recipients ADD COLUMN bounce_type TEXT',
        'ALTER TABLE campaign_recipients ADD COLUMN bounce_reason TEXT',
        'ALTER TABLE campaign_recipients ADD COLUMN unsubscribed_at TEXT',
        'ALTER TABLE campaign_recipients ADD COLUMN open_count INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE campaign_recipients ADD COLUMN click_count INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE campaigns ADD COLUMN unsubscribed INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE campaigns ADD COLUMN hard_bounced INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE campaigns ADD COLUMN soft_bounced INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE campaigns ADD COLUMN spam_complaints INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE campaigns ADD COLUMN audience_config TEXT',
        'ALTER TABLE deals ADD COLUMN base_amount REAL',
        'ALTER TABLE deals ADD COLUMN base_currency TEXT',
        'ALTER TABLE deals ADD COLUMN exchange_rate REAL',
        'ALTER TABLE deals ADD COLUMN rate_timestamp TEXT',
        'ALTER TABLE documents ADD COLUMN base_amount REAL',
        'ALTER TABLE documents ADD COLUMN base_currency TEXT',
        'ALTER TABLE documents ADD COLUMN exchange_rate REAL',
        'ALTER TABLE documents ADD COLUMN rate_timestamp TEXT',
        // Slugs were globally unique, which broke tenant isolation and made re-creating a
        // soft-deleted slug throw a 500. Scope them per organisation and ignore deleted rows.
        'DROP INDEX IF EXISTS pages_slug_idx',
        'DROP INDEX IF EXISTS forms_slug_idx',
        'CREATE UNIQUE INDEX IF NOT EXISTS pages_slug_org_idx ON landing_pages(org_id, slug) WHERE deleted_at IS NULL',
        'CREATE UNIQUE INDEX IF NOT EXISTS forms_slug_org_idx ON forms(org_id, slug) WHERE deleted_at IS NULL',
        'CREATE INDEX IF NOT EXISTS idx_list_members_org_list ON list_members(org_id, list_id)',
        'CREATE INDEX IF NOT EXISTS idx_users_org_status ON users(org_id, status)',
        'CREATE INDEX IF NOT EXISTS idx_deals_org_deleted_created ON deals(org_id, deleted_at, created_at DESC)',
        'CREATE INDEX IF NOT EXISTS idx_documents_org_deleted_created ON documents(org_id, deleted_at, created_at DESC)',
        'CREATE INDEX IF NOT EXISTS idx_products_org_deleted ON products(org_id, deleted_at)',
        'CREATE INDEX IF NOT EXISTS idx_sequences_org_deleted ON sequences(org_id, deleted_at)',
        'CREATE INDEX IF NOT EXISTS idx_lists_org_deleted ON lists(org_id, deleted_at)',
        'CREATE INDEX IF NOT EXISTS idx_campaigns_org_deleted_created ON campaigns(org_id, deleted_at, created_at DESC)',
        'CREATE INDEX IF NOT EXISTS idx_tasks_org_deleted_due ON tasks(org_id, deleted_at, due_at)',
        `CREATE TABLE IF NOT EXISTS lead_stages (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          name TEXT NOT NULL,
          slug TEXT NOT NULL,
          outcome TEXT NOT NULL DEFAULT 'OPEN',
          position INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          is_system INTEGER NOT NULL DEFAULT 0,
          color TEXT DEFAULT '#FF5A1F',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
        'CREATE INDEX IF NOT EXISTS idx_lead_stages_org ON lead_stages(org_id, position)',
        `CREATE TABLE IF NOT EXISTS lead_buckets (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          name TEXT NOT NULL,
          type TEXT NOT NULL DEFAULT 'static',
          description TEXT,
          criteria TEXT,
          lead_count INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
        'CREATE INDEX IF NOT EXISTS idx_lead_buckets_org ON lead_buckets(org_id)',
        `CREATE TABLE IF NOT EXISTS lead_bucket_members (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          bucket_id TEXT NOT NULL,
          lead_id TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`,
        'CREATE UNIQUE INDEX IF NOT EXISTS idx_lead_bucket_members_uniq ON lead_bucket_members(bucket_id, lead_id)',
        `CREATE TABLE IF NOT EXISTS lead_automation_rules (
          org_id TEXT PRIMARY KEY,
          auto_convert_enabled INTEGER NOT NULL DEFAULT 0,
          convert_require_email INTEGER NOT NULL DEFAULT 1,
          convert_create_deal INTEGER NOT NULL DEFAULT 0,
          convert_skip_existing_email INTEGER NOT NULL DEFAULT 1,
          convert_channels TEXT NOT NULL DEFAULT '[]',
          auto_promote_enabled INTEGER NOT NULL DEFAULT 0,
          promote_require_email INTEGER NOT NULL DEFAULT 0,
          promote_require_phone INTEGER NOT NULL DEFAULT 0,
          promote_require_name_or_company INTEGER NOT NULL DEFAULT 0,
          promote_block_duplicates INTEGER NOT NULL DEFAULT 1,
          promote_channels TEXT NOT NULL DEFAULT '["Embedded forms","Landing pages","Meta ads","Google ads","LinkedIn ads","Website"]',
          updated_at TEXT NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS list_categories (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
        'CREATE UNIQUE INDEX IF NOT EXISTS idx_list_categories_org_name ON list_categories(org_id, lower(name))',
        `CREATE TABLE IF NOT EXISTS org_goals (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          owner_id TEXT,
          team TEXT,
          goal_type TEXT NOT NULL DEFAULT 'revenue',
          target_value REAL NOT NULL DEFAULT 100000,
          current_value REAL NOT NULL DEFAULT 0,
          start_date TEXT,
          target_date TEXT,
          status TEXT NOT NULL DEFAULT 'on_track',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
        'CREATE INDEX IF NOT EXISTS idx_org_goals_org ON org_goals(org_id)',
        `CREATE TABLE IF NOT EXISTS dashboard_preferences (
          org_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          dashboard_id TEXT NOT NULL,
          layout_json TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (org_id, user_id, dashboard_id)
        )`,
      ]) {
        try {
          await env.DB.prepare(statement).run()
        } catch {
          /* column already exists */
        }
      }

      // Ensure email_accounts table exists and backfill any active integration tokens
      try {
        await env.DB.prepare(`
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
          )
        `).run()
        await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_email_accounts_org_user ON email_accounts (org_id, user_id)').run()
        await env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_email_accounts_user_provider_email ON email_accounts (org_id, user_id, provider, account_email)').run()

        const existingTokens = await env.DB.prepare("SELECT * FROM integration_tokens WHERE provider IN ('gmail','microsoft365')").all<Record<string, unknown>>()
        for (const tok of existingTokens.results ?? []) {
          if (tok.account && tok.org_id) {
            const firstUser = await env.DB.prepare('SELECT id FROM users WHERE org_id = ? ORDER BY created_at ASC LIMIT 1').bind(tok.org_id).first<{ id: string }>()
            if (firstUser) {
              await env.DB.prepare(`
                INSERT OR IGNORE INTO email_accounts
                (id, org_id, user_id, provider, account_email, display_name, connection_status, access_token, refresh_token, token_type, scope, expires_at, is_default, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, 'connected', ?, ?, ?, ?, ?, 1, ?, ?)
              `).bind(
                'acc_' + (tok.id || Date.now()),
                tok.org_id,
                firstUser.id,
                tok.provider,
                tok.account,
                String(tok.account).split('@')[0],
                tok.access_token || '',
                tok.refresh_token || '',
                tok.token_type || 'Bearer',
                tok.scope || '',
                tok.expires_at || '',
                tok.created_at || new Date().toISOString(),
                tok.updated_at || new Date().toISOString()
              ).run().catch(() => {})
            }
          }
        }
      } catch {
        /* safely handled */
      }

      // Support & Omnichannel Messaging tables
      try {
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS support_canned_responses (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            title TEXT NOT NULL,
            shortcut TEXT NOT NULL,
            content TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'General',
            created_by TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )
        `).run()
        await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_canned_org ON support_canned_responses (org_id)').run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS live_chat_sessions (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            visitor_name TEXT NOT NULL,
            visitor_email TEXT NOT NULL,
            contact_id TEXT,
            agent_id TEXT,
            status TEXT NOT NULL DEFAULT 'active',
            channel TEXT NOT NULL DEFAULT 'chat',
            unread_count INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )
        `).run()
        await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_chat_sessions_org ON live_chat_sessions (org_id, status)').run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS live_chat_messages (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            session_id TEXT NOT NULL,
            sender_type TEXT NOT NULL DEFAULT 'visitor',
            sender_id TEXT,
            sender_name TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL
          )
        `).run()
        await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON live_chat_messages (session_id, created_at)').run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS live_chat_configs (
            org_id TEXT PRIMARY KEY,
            config_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS support_teams (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            name TEXT NOT NULL,
            description TEXT,
            routing_rule TEXT NOT NULL DEFAULT 'round-robin',
            lead_id TEXT,
            members_json TEXT NOT NULL DEFAULT '[]',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS support_feedback (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            session_id TEXT,
            ticket_id TEXT,
            customer_name TEXT,
            customer_email TEXT,
            rating INTEGER NOT NULL,
            comment TEXT,
            created_at TEXT NOT NULL
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS support_chat_automations (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            name TEXT NOT NULL,
            trigger_event TEXT NOT NULL,
            condition_json TEXT NOT NULL DEFAULT '{}',
            action_json TEXT NOT NULL DEFAULT '{}',
            status TEXT NOT NULL DEFAULT 'active',
            execution_count INTEGER NOT NULL DEFAULT 0,
            last_executed_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )
        `).run()
      } catch {
        /* safely handled */
      }

      await repairLegacyWorkflowActions(env)

      // Platform administration tables (add if not exists)
      try {
        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS subscription_items (
            id TEXT PRIMARY KEY,
            subscription_id TEXT NOT NULL,
            plan_id TEXT NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1,
            unit_price REAL NOT NULL,
            currency TEXT NOT NULL DEFAULT 'USD',
            created_at TEXT NOT NULL,
            FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
          )
        `).run()

        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS usage_records (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            metric_name TEXT NOT NULL,
            period_start TEXT NOT NULL,
            period_end TEXT NOT NULL,
            value REAL NOT NULL DEFAULT 0,
            recorded_at TEXT NOT NULL,
            FOREIGN KEY (org_id) REFERENCES orgs(id) ON DELETE CASCADE
          )
        `).run()

        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS system_health_metrics (
            id TEXT PRIMARY KEY,
            metric_name TEXT NOT NULL,
            metric_value REAL NOT NULL,
            metric_unit TEXT,
            tags TEXT,
            recorded_at TEXT NOT NULL
          )
        `).run()

        await env.DB.prepare(`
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
          )
        `).run()

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS exchange_rates (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            from_currency TEXT NOT NULL,
            to_currency TEXT NOT NULL,
            rate REAL NOT NULL,
            source TEXT NOT NULL DEFAULT 'manual',
            effective_date TEXT NOT NULL,
            created_by TEXT,
            created_at TEXT NOT NULL
          )
        `).run()
        await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_exchange_rates_org_pair ON exchange_rates(org_id, from_currency, to_currency, effective_date DESC)').run()

        // Add indexes for platform tables
        const platformIndexes = [
          'CREATE INDEX IF NOT EXISTS idx_subscriptions_org ON subscriptions(org_id)',
          'CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status)',
          'CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(org_id)',
          'CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status)',
          'CREATE INDEX IF NOT EXISTS idx_invoices_subscription ON invoices(subscription_id)',
          'CREATE INDEX IF NOT EXISTS idx_payments_org ON payments(org_id)',
          'CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)',
          'CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_org_metric_period ON usage_records(org_id, metric_name, period_start, period_end)',
          'CREATE INDEX IF NOT EXISTS idx_platform_audit_admin ON platform_audit_logs(admin_id)',
          'CREATE INDEX IF NOT EXISTS idx_platform_audit_org ON platform_audit_logs(org_id)',
          'CREATE INDEX IF NOT EXISTS idx_platform_audit_created ON platform_audit_logs(created_at)',
          'CREATE INDEX IF NOT EXISTS idx_health_metric_name ON system_health_metrics(metric_name)',
          'CREATE INDEX IF NOT EXISTS idx_health_recorded ON system_health_metrics(recorded_at)',
        ]
        for (const idx of platformIndexes) {
          try {
            await env.DB.prepare(idx).run()
          } catch {
            /* index may already exist */
          }
        }

        // Add org columns for subscription tracking
        const orgMigrations = [
          'ALTER TABLE orgs ADD COLUMN subscription_id TEXT',
          'ALTER TABLE orgs ADD COLUMN plan_id TEXT',
          'ALTER TABLE orgs ADD COLUMN status TEXT NOT NULL DEFAULT "active"',
          'ALTER TABLE orgs ADD COLUMN trial_start TEXT',
          'ALTER TABLE orgs ADD COLUMN trial_end TEXT',
          'ALTER TABLE orgs ADD COLUMN storage_used_mb INTEGER NOT NULL DEFAULT 0',
          'ALTER TABLE orgs ADD COLUMN updated_at TEXT',
        ]
        for (const mig of orgMigrations) {
          try {
            await env.DB.prepare(mig).run()
          } catch {
            /* column may already exist */
          }
        }

        // Seed default platform plans if none exist
        const planCount = await env.DB.prepare('SELECT COUNT(*) AS n FROM platform_plans').first<{ n: number }>()
        if (!planCount || planCount.n === 0) {
          const defaultPlans = [
            {
              id: uid(),
              name: 'Launch',
              slug: 'launch',
              description: 'Essential CRM for small teams getting started',
              monthly_price: 0,
              annual_price: 0,
              trial_days: 0,
              included_users: 3,
              additional_user_price: 0,
              max_contacts: 1000,
              max_leads: 500,
              email_quota_monthly: 1000,
              sequence_quota_monthly: 0,
              whatsapp_quota_monthly: 0,
              sms_quota_monthly: 0,
              ai_credits_monthly: 50,
              storage_quota_mb: 1000,
              features: JSON.stringify({
                crm: true,
                contacts: true,
                companies: true,
                leads: true,
                lists: true,
                support_basic: true,
                live_chat: true,
                email_templates: true,
                forms: true,
              }),
              limits: JSON.stringify({
                users: 3,
                contacts: 1000,
                leads: 500,
                email_sends: 1000,
              }),
              overage_rules: JSON.stringify({
                hard_limit: true,
                upgrade_required: true,
              }),
              grace_period_days: 0,
              sort_order: 1,
              is_public: 1,
            },
            {
              id: uid(),
              name: 'Core',
              slug: 'core',
              description: 'Full-featured CRM and support for growing teams',
              monthly_price: 29,
              annual_price: 24,
              trial_days: 14,
              included_users: 5,
              additional_user_price: 15,
              max_contacts: 10000,
              max_leads: 5000,
              email_quota_monthly: 10000,
              sequence_quota_monthly: 100,
              whatsapp_quota_monthly: 0,
              sms_quota_monthly: 100,
              ai_credits_monthly: 500,
              storage_quota_mb: 10000,
              features: JSON.stringify({
                crm: true,
                contacts: true,
                companies: true,
                leads: true,
                lists: true,
                support_full: true,
                live_chat: true,
                knowledge_base: true,
                sla_policies: true,
                email_templates: true,
                forms: true,
                campaigns: true,
                sequences: true,
                workflows: true,
                web_analytics: true,
              }),
              limits: JSON.stringify({
                users: 5,
                contacts: 10000,
                leads: 5000,
                email_sends: 10000,
                sequences: 100,
              }),
              overage_rules: JSON.stringify({
                hard_limit: false,
                overage_rate: 0.02,
              }),
              grace_period_days: 7,
              sort_order: 2,
              is_public: 1,
            },
            {
              id: uid(),
              name: 'Prime',
              slug: 'prime',
              description: 'Advanced automation and multi-channel engagement',
              monthly_price: 79,
              annual_price: 65,
              trial_days: 14,
              included_users: 10,
              additional_user_price: 25,
              max_contacts: 50000,
              max_leads: 25000,
              email_quota_monthly: 50000,
              sequence_quota_monthly: 500,
              whatsapp_quota_monthly: 1000,
              sms_quota_monthly: 500,
              ai_credits_monthly: 2000,
              storage_quota_mb: 50000,
              features: JSON.stringify({
                crm: true,
                contacts: true,
                companies: true,
                leads: true,
                lists: true,
                support_full: true,
                live_chat: true,
                knowledge_base: true,
                sla_policies: true,
                email_templates: true,
                forms: true,
                campaigns: true,
                sequences: true,
                workflows: true,
                web_analytics: true,
                landing_pages: true,
                social_publishing: true,
                whatsapp: true,
                advanced_workflows: true,
                api_access: true,
                webhooks: true,
                custom_reports: true,
              }),
              limits: JSON.stringify({
                users: 10,
                contacts: 50000,
                leads: 25000,
                email_sends: 50000,
                sequences: 500,
              }),
              overage_rules: JSON.stringify({
                hard_limit: false,
                overage_rate: 0.015,
              }),
              grace_period_days: 7,
              sort_order: 3,
              is_public: 1,
            },
            {
              id: uid(),
              name: 'Elite',
              slug: 'elite',
              description: 'Enterprise-grade platform with dedicated support',
              monthly_price: 199,
              annual_price: 165,
              trial_days: 30,
              included_users: 25,
              additional_user_price: 35,
              max_contacts: null,
              max_leads: null,
              email_quota_monthly: 250000,
              sequence_quota_monthly: 2000,
              whatsapp_quota_monthly: 10000,
              sms_quota_monthly: 2000,
              ai_credits_monthly: 10000,
              storage_quota_mb: 500000,
              features: JSON.stringify({
                crm: true,
                contacts: true,
                companies: true,
                leads: true,
                lists: true,
                support_full: true,
                live_chat: true,
                knowledge_base: true,
                sla_policies: true,
                email_templates: true,
                forms: true,
                campaigns: true,
                sequences: true,
                workflows: true,
                web_analytics: true,
                landing_pages: true,
                social_publishing: true,
                whatsapp: true,
                advanced_workflows: true,
                api_access: true,
                webhooks: true,
                custom_reports: true,
                sso: true,
                dedicated_support: true,
                custom_integrations: true,
                white_label: true,
                priority_support: true,
              }),
              limits: JSON.stringify({
                users: 25,
                contacts: null,
                leads: null,
                email_sends: 250000,
                sequences: 2000,
              }),
              overage_rules: JSON.stringify({
                hard_limit: false,
                overage_rate: 0.01,
              }),
              grace_period_days: 14,
              sort_order: 4,
              is_public: 1,
            },
          ]
          for (const plan of defaultPlans) {
            await insertRow(env, 'platform_plans', {
              ...plan,
              features: typeof plan.features === 'string' ? plan.features : JSON.stringify(plan.features),
              limits: typeof plan.limits === 'string' ? plan.limits : JSON.stringify(plan.limits),
              overage_rules: typeof plan.overage_rules === 'string' ? plan.overage_rules : JSON.stringify(plan.overage_rules),
              created_at: nowIso(),
              updated_at: nowIso(),
            })
          }
        }

        // Seed default platform admin if none exists
        const adminCount = await env.DB.prepare('SELECT COUNT(*) AS n FROM platform_admins').first<{ n: number }>()
        if (!adminCount || adminCount.n === 0) {
          const salt = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'
          const enc = new TextEncoder()
          const key = await crypto.subtle.importKey('raw', enc.encode('gofox1234'), 'PBKDF2', false, ['deriveBits'])
          const saltBytes = Uint8Array.from(salt.match(/.{2}/g)!.map((h) => parseInt(h, 16)))
          const bits = await crypto.subtle.deriveBits(
            { name: 'PBKDF2', salt: saltBytes, iterations: 100_000, hash: 'SHA-256' },
            key,
            256,
          )
          const pwdHash = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('')

          await env.DB.prepare(`
            INSERT INTO platform_admins (id, email, name, password_hash, salt, status, permissions, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(
            'admin_primary',
            'admin@gofox.dev',
            'Platform Administrator',
            pwdHash,
            salt,
            'active',
            JSON.stringify(['*']),
            nowIso(),
            nowIso()
          ).run()
        }

        // Seed default subscriptions and demo tenant orgs
        const subCount = await env.DB.prepare('SELECT COUNT(*) AS n FROM subscriptions').first<{ n: number }>()
        if (!subCount || subCount.n === 0) {
          const plans = await env.DB.prepare('SELECT id, slug FROM platform_plans').all<{ id: string; slug: string }>()
          const planMap = Object.fromEntries((plans.results ?? []).map((p) => [p.slug, p.id]))

          const firstOrg = await env.DB.prepare('SELECT id, name FROM orgs ORDER BY created_at ASC LIMIT 1').first<{ id: string; name: string }>()
          if (firstOrg && planMap['prime']) {
            const subId = uid()
            const now = new Date()
            const mStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
            const mEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString()

            // Update primary org
            await env.DB.prepare('UPDATE orgs SET subscription_id = ?, plan_id = ?, status = "active", storage_used_mb = 142 WHERE id = ?')
              .bind(subId, planMap['prime'], firstOrg.id)
              .run()

            // Insert subscription
            await insertRow(env, 'subscriptions', {
              id: subId,
              org_id: firstOrg.id,
              plan_id: planMap['prime'],
              status: 'active',
              billing_interval: 'monthly',
              started_at: new Date(Date.now() - 60 * 86_400_000).toISOString(),
              current_period_start: mStart,
              current_period_end: mEnd,
              cancel_at_period_end: 0,
              created_at: nowIso(),
              updated_at: nowIso(),
            })

            // Insert invoice
            const invId = uid()
            await insertRow(env, 'invoices', {
              id: invId,
              org_id: firstOrg.id,
              subscription_id: subId,
              number: 'INV-2026-001',
              status: 'paid',
              currency: 'USD',
              subtotal: 79.0,
              tax_amount: 0.0,
              total: 79.0,
              paid_at: nowIso(),
              due_date: mEnd,
              line_items: JSON.stringify([{ description: 'GoFox Prime Plan - Monthly', amount: 79.0 }]),
              created_at: nowIso(),
              updated_at: nowIso(),
            })

            // Insert payment
            await insertRow(env, 'payments', {
              id: uid(),
              org_id: firstOrg.id,
              invoice_id: invId,
              subscription_id: subId,
              amount: 79.0,
              currency: 'USD',
              status: 'succeeded',
              payment_method: 'Visa •••• 4242',
              created_at: nowIso(),
              updated_at: nowIso(),
            })

            // Add 3 realistic multi-tenant demo organizations if only 1 exists
            const orgCount = await env.DB.prepare('SELECT COUNT(*) AS n FROM orgs').first<{ n: number }>()
            if (orgCount && orgCount.n <= 1) {
              const demoOrgs = [
                {
                  id: uid(),
                  name: 'Acme Global Logistics',
                  slug: 'acme-logistics',
                  currency: 'USD',
                  timezone: 'Europe/London',
                  locale: 'en',
                  status: 'active',
                  plan_slug: 'core',
                  sub_status: 'active',
                  price: 29.0,
                  interval: 'monthly',
                  storage: 88,
                },
                {
                  id: uid(),
                  name: 'Hyperion Health Systems',
                  slug: 'hyperion-health',
                  currency: 'EUR',
                  timezone: 'Europe/Berlin',
                  locale: 'de',
                  status: 'active',
                  plan_slug: 'elite',
                  sub_status: 'trial',
                  price: 199.0,
                  interval: 'annual',
                  storage: 420,
                  trial_days: 14,
                },
                {
                  id: uid(),
                  name: 'Starlight Digital Studio',
                  slug: 'starlight-digital',
                  currency: 'INR',
                  timezone: 'Asia/Kolkata',
                  locale: 'en',
                  status: 'suspended',
                  plan_slug: 'launch',
                  sub_status: 'canceled',
                  price: 0.0,
                  interval: 'monthly',
                  storage: 24,
                },
              ]

              for (const demo of demoOrgs) {
                const sId = uid()
                const pId = planMap[demo.plan_slug] || planMap['core']
                await insertRow(env, 'orgs', {
                  id: demo.id,
                  name: demo.name,
                  slug: demo.slug,
                  currency: demo.currency,
                  currencies: `${demo.currency},USD`,
                  timezone: demo.timezone,
                  locale: demo.locale,
                  status: demo.status,
                  subscription_id: sId,
                  plan_id: pId,
                  storage_used_mb: demo.storage,
                  trial_start: demo.trial_days ? nowIso() : null,
                  trial_end: demo.trial_days ? new Date(Date.now() + demo.trial_days * 86_400_000).toISOString() : null,
                  created_at: new Date(Date.now() - 45 * 86_400_000).toISOString(),
                  updated_at: nowIso(),
                })

                await insertRow(env, 'subscriptions', {
                  id: sId,
                  org_id: demo.id,
                  plan_id: pId,
                  status: demo.sub_status,
                  billing_interval: demo.interval,
                  started_at: new Date(Date.now() - 45 * 86_400_000).toISOString(),
                  current_period_start: mStart,
                  current_period_end: mEnd,
                  cancel_at_period_end: demo.sub_status === 'canceled' ? 1 : 0,
                  canceled_at: demo.sub_status === 'canceled' ? nowIso() : null,
                  created_at: nowIso(),
                  updated_at: nowIso(),
                })

                if (demo.price > 0 && demo.sub_status === 'active') {
                  const invDemoId = uid()
                  await insertRow(env, 'invoices', {
                    id: invDemoId,
                    org_id: demo.id,
                    subscription_id: sId,
                    number: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
                    status: 'paid',
                    currency: demo.currency,
                    subtotal: demo.price,
                    tax_amount: 0,
                    total: demo.price,
                    paid_at: nowIso(),
                    due_date: mEnd,
                    line_items: JSON.stringify([{ description: `${demo.name} Subscription`, amount: demo.price }]),
                    created_at: nowIso(),
                    updated_at: nowIso(),
                  })
                }

                // Initial audit log
                await insertRow(env, 'platform_audit_logs', {
                  id: uid(),
                  admin_id: 'admin_primary',
                  action: 'org.provisioned',
                  entity_type: 'organization',
                  entity_id: demo.id,
                  org_id: demo.id,
                  before_json: null,
                  after_json: JSON.stringify({ name: demo.name, plan: demo.plan_slug }),
                  ip: '127.0.0.1',
                  user_agent: 'GoFox Super Admin Engine',
                  created_at: new Date(Date.now() - 20 * 86_400_000).toISOString(),
                })
              }
            }
          }
        }
      } catch {
        /* safely handled */
      }
    })().catch((error) => {
      ready = null
      throw error
    })
  }
  return ready
}

/**
 * One-off, idempotent data repair for demo workflows written by an earlier seed: their action nodes
 * had no `action` field, so the engine fell back to sending a notification and a node labelled
 * "Create follow-up task" never created a task. Records are rewritten in place — nothing is deleted.
 * Safe to run on every cold start: it only touches nodes that still have no action.
 */
async function repairLegacyWorkflowActions(env: Env) {
  const { results } = await env.DB.prepare('SELECT id, nodes FROM workflows').all<{ id: string; nodes: string }>()
  if (!results?.length) return
  const infer = (label: string): string | null => {
    const text = label.toLowerCase()
    if (text.includes('create') && text.includes('task')) return 'create_task'
    if (text.includes('escalation') || text.includes('escalate')) return 'create_task'
    if (text.includes('notify')) return 'notify'
    if (text.includes('tag')) return 'add_tag'
    if (text.includes('assign')) return 'assign_owner'
    if (text.includes('note') || text.includes('timeline') || text.includes('activity')) return 'add_note'
    return null
  }
  for (const workflow of results) {
    let nodes: { type?: string; action?: string; label?: string }[]
    try {
      nodes = JSON.parse(workflow.nodes) as typeof nodes
    } catch {
      continue
    }
    let changed = false
    for (const node of nodes) {
      if (node.type !== 'action' || node.action) continue
      const action = infer(String(node.label ?? ''))
      if (action) {
        node.action = action
        changed = true
      }
    }
    if (changed) {
      await env.DB.prepare('UPDATE workflows SET nodes = ? WHERE id = ?')
        .bind(JSON.stringify(nodes), workflow.id)
        .run()
    }
  }
}

export async function insertRow(env: Env, table: string, values: Record<string, unknown>) {
  const keys = Object.keys(values)
  const placeholders = keys.map(() => '?').join(', ')
  const binds = keys.map((k) => {
    const v = values[k]
    if (v === undefined || v === null) return null
    if (typeof v === 'boolean') return v ? 1 : 0
    if (typeof v === 'object') return JSON.stringify(v)
    return v as string | number
  })
  await env.DB.prepare(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`)
    .bind(...binds)
    .run()
}

export async function insertMany(env: Env, table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const stmts = rows.map((values) => {
    const keys = Object.keys(values)
    const binds = keys.map((k) => {
      const v = values[k]
      if (v === undefined || v === null) return null
      if (typeof v === 'boolean') return v ? 1 : 0
      if (typeof v === 'object') return JSON.stringify(v)
      return v as string | number
    })
    return env.DB.prepare(
      `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
    ).bind(...binds)
  })
  for (let i = 0; i < stmts.length; i += 40) {
    await env.DB.batch(stmts.slice(i, i + 40))
  }
}
