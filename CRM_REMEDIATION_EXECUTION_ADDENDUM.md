# CRM Remediation Execution Addendum

**Session date:** 2026-12-16
**Branch:** `codex/crm-enterprise-remediation`
**Starting commit:** `277557202ba93fed4188f36751592d21d02157a3`
**Important:** The workspace already contained extensive uncommitted changes when this session began. They were preserved; no reset, stash, commit, push, deployment, or production database operation was performed.

## Changes made in this session

1. Removed the platform login fallback that automatically promoted tenant owners/admins into `platform_admins`. Platform login now authenticates only an existing active platform-admin row.
2. Made public form and tracking rate limiting fail closed if durable D1 storage is unavailable (`503`); removed per-request DDL from the limiter. Rate-limit keys now contain a SHA-256 digest of the client IP rather than the raw IP.
3. Added a named Worker `scheduled` handler. It initializes the schema, runs the existing workflow/campaign/sequence tick for each active/trial organization, isolates failures per organization, and removes expired throttle buckets. Added an index for expiration cleanup.
4. Updated remaining form and landing-page editor links/subtitles to generate organization-scoped public paths when the record has an organization ID.
5. Added regression coverage for owner-to-platform promotion and rate-limit storage failure; added a scheduled-event test for per-organization ticks and expired limiter cleanup.

Files touched by this session: `src/worker/index.ts`, `src/worker/schema.ts`, `src/worker/security-isolation.test.ts`, `src/pages/marketing.tsx`, and `src/pages/landing-editor.tsx`. These files already contained uncommitted user changes; the listed paths are not an attribution of every line in their Git diff.

## Verification performed

- `npm test -- --reporter=dot`: **46 tests passed across 12 files**.
- `npm run typecheck`: **passed** with exit code 0.
- `npm run build`: passed; worker and client outputs generated. Rolldown reports a third-party `use no memo` directive warning.
- `npm run preflight`: correctly fails because `wrangler.jsonc` still contains the placeholder D1 ID. No production ID was invented or changed.
- `git diff --check`: passed (Git emitted only a line-ending advisory for an already modified integration file).
- The build's intermediate `dist/gofox_crm/.dev.vars` copy is removed by `scripts/postbuild.mjs`; final `dist` was checked and contains neither `dist/gofox_crm/.dev.vars` nor `dist/client/.dev.vars`.

## Remaining limitations

- No live D1 instance, browser session, external provider credentials, or production deployment was used.
- Existing Playwright claims in other working-tree documents were not independently rerun in this session.
- D1 rate-limit behavior and scheduled work were validated with a test double, not a Cloudflare D1 deployment.
- A production database ID and provider credentials remain external configuration requirements.
- This work is a bounded remediation batch, not verification of every CRM module or a production-readiness sign-off.
