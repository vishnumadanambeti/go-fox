# CRM Security Remediation Report

- **BUG-001 (Resolved & Verified)**: Public form & landing page endpoints enforce `org_id` scoping (`/api/public/forms/:orgId/:slug`, `/api/public/pages/:orgId/:slug`) and reject ambiguous unscoped slugs (`409 AMBIGUOUS_SLUG`). All DB writes/updates bind `org_id`.
- **SEC-02 (Resolved & Verified)**: `/api/platform/*` middleware (`src/worker/index.ts:187`) and `/platform/*` router (`src/App.tsx`) reject unauthenticated (`401`) and tenant `owner` (`403`) requests, allowing only `platform_admin`.
- **SEC-03 (Mitigated via Preflight)**: `scripts/preflight-check.mjs` (`npm run preflight`) blocks deployment when `wrangler.jsonc` contains the all-zero placeholder D1 `database_id`.
- **SEC-04 (Audited)**: `encryptSecret` in `src/worker/auth.ts` uses AES-GCM with a fresh 12-byte random IV per encryption; `integration_tokens` secrets are never returned to clients.
- **SEC-05 (Resolved & Verified)**: `checkRateLimit` uses D1 `rate_limits` table with atomic upsert for cross-isolate enforcement.
- **Additional SEC-02 escalation path closed**: Removed platform login fallback that promoted tenant owner/admin credentials into `platform_admins`. A direct login regression test asserts HTTP 401 and no promotion write.
- **SEC-05 failure behavior**: D1 rate-limit failures now reject form/tracking requests with 503 rather than silently disabling throttling. Keys contain a SHA-256 IP digest, and the scheduled handler removes expired keys. Verified with test doubles; live D1 is not configured.
- **Release status**: `npm run preflight` still blocks because the production D1 ID remains a placeholder; no production identifier was changed.
