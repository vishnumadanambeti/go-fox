# CRM Remediation Baseline

**Date:** 2026-12-16
**Branch:** `working-code`
**Base Commit:** `2775572 Restore previous FOXY CRM UI and original branding`
**Primary Specification:** `COMPLETE_CRM_APPLICATION_TECHNICAL_AUDIT_REPORT.md`

## Baseline Tooling & Verification State
- **Production Build (`npm run build`):** Passes (dist/worker.js + client chunks generated).
- **Unit Tests (`npm test`):** 11 test files, 40/40 tests passing.
- **TypeScript (`npm run typecheck`):** Fails with **467** diagnostics across frontend components, pages, and worker modules.
- **Runtime / E2E:** 46-route Playwright crawler passes against local dev server (`http://localhost:3001`), but security isolation (`BUG-001`, `SEC-02`), durable rate limiting (`SEC-05`), and D1 preflight (`SEC-03`) require remediation and dedicated automated tests.

## Confirmed Security & Quality Findings at Baseline
1. **BUG-001 (High / P1):** Public form (`/api/public/forms/:slug`, `/api/public/forms/:slug/submit`) and public landing page (`/api/public/pages/:slug`) query by `slug` without tenant/site disambiguation while `forms` and `landing_pages` enforce `(org_id, slug)` uniqueness.
2. **SEC-02 (Critical):** `app.use('/api/platform/*')` in `src/worker/index.ts:187` permits `user.role === 'owner'` (any tenant organization owner) in addition to `platform_admin`. Frontend `/platform/*` guard in `src/App.tsx` checks only `me` truthiness without checking `platform_admin`.
3. **SEC-03 (Deployment Blocker):** `wrangler.jsonc` contains placeholder D1 `database_id: "00000000-0000-0000-0000-000000000001"`. Requires explicit preflight validation script before production deploy.
4. **SEC-04 (Risk):** Secret encryption (`encryptSecret` / `decryptSecret`) and logging require verification for versioned ciphertext, key-management checks, and zero secret exposure.
5. **SEC-05 (Medium):** Public form submission and tracking use an in-memory `Map` (`rateBuckets`) that does not coordinate across Cloudflare Worker isolates.
6. **BUG-002 (P1 Release Gate):** 467 TypeScript errors prevent `npm run typecheck` from passing.
