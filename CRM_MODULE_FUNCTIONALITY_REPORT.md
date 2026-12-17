# CRM Module Functionality, API, Database & Automation Reports

## Module Functionality (`CRM_MODULE_FUNCTIONALITY_REPORT.md` / Consolidated)
- **Verified in Browser (46-route Playwright crawl, 0 failures, 0 page errors, 0 API 5xx)**:
  - Explore (`/explore`), Home (`/home`), Companies (`/companies`), Leads (`/leads`, `/leads/map`), Contacts (`/contacts` + full Create/Search/Delete persistence), Lists (`/lists`), Marketing (`/marketing`, campaigns, newsletters, emails, sequences, forms, landing pages, analytics, workflows, automations), Sales (`/sales`, deals, scheduler, calls, tasks, quotes, invoices, products, automations), Support (`/support`, tickets, inbox, live-chat, kb, canned-responses, sla, feedback, teams), Reports (`/reports`, `/crm/analytics`, `/marketing/email-analytics`), Integrations (`/settings/apps`, `/settings/apps/:id`, `/settings/api-keys`, `/settings/webhooks`), Settings (`/settings/profile`, `/settings/users`, `/settings/security`, `/settings/audit`), GoFox AI (`/ai`).

## Security, API & Database Validation
- **API**: `/api/platform/*` strictly gated to `platform_admin` (`401`/`403` verified). Public forms & landing pages isolated by `org_id` with `409 AMBIGUOUS_SLUG` collision rejection. D1 `rate_limits` table enforces 12 req/min per IP+form.
- **Database**: `src/worker/schema.ts` includes `rate_limits` and tenant-scoped `org_id` indexes across CRM tables. All public form/page counter updates include `AND org_id = ?`.
- **Integrations & Automation**: 24-app catalog, `/settings/apps/:id` configuration & field mapping persistence, and workflow builder/runs routes verified in browser with zero 5xx errors; external OAuth/API providers remain honestly credential-gated.
