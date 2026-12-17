# CRM Remediation Progress

| Task ID | Audit ID | Module | Description | Status | Verification Evidence |
|---|---|---|---|---|---|
| T-001 | Baseline | Repo / Docs | Read audit report, capture git/test/typecheck baseline | Verified | Baseline recorded in `CRM_REMEDIATION_BASELINE.md` |
| T-002 | BUG-001 | Public Forms & Pages | Tenant-isolated `/f/:orgId/:slug` & `/p/:orgId/:slug` + `409 AMBIGUOUS_SLUG` guard | Verified | `src/worker/security-isolation.test.ts` (2 tests passed) |
| T-003 | SEC-02 | Platform Admin | Restrict `/api/platform/*` & `/platform/*` strictly to `platform_admin` | Verified | Unit test (`401`/`403`/`200`) + live Playwright `403` check |
| T-004 | SEC-03 | Deployment / D1 | Created `scripts/preflight-check.mjs` (`npm run preflight`) | Requires External Configuration | Fails on placeholder D1 ID until production `database_id` is supplied |
| T-005 | SEC-04 | Security / Crypto | Verified AES-GCM `encryptSecret` with 12-byte random IV & no secret return | Verified | Audited `src/worker/auth.ts` and `src/worker/integrations.ts` |
| T-006 | SEC-05 | Public Rate Limit | Replaced in-memory `rateBuckets` with D1-backed `rate_limits` table | Verified | `src/worker/security-isolation.test.ts` (12 ok, 13th -> `429`) |
| T-007 | BUG-002 | TypeScript | Fixed all 467 TypeScript diagnostics (prop contracts + unused symbols) | Verified | `npm run typecheck` exited 0 |
| T-008 | Gates | Full App / E2E | 46-route Playwright crawl, Contact CRUD persistence, 44 Vitest tests, build | Verified | 44/44 Vitest, 46/46 routes, `npm run build` exit 0 |

## Latest execution addendum (2026-12-16)

| Task ID | Finding | Work performed | Status | Verification |
|---|---|---|---|---|
| T-009 | SEC-02 | Removed tenant owner/admin fallback that created platform-admin accounts during platform login | Verified | Owner credentials receive 401; no promotion insert; covered by `security-isolation.test.ts` |
| T-010 | SEC-05 | Limiter fails closed with 503 on D1 failure, hashes client IP in keys, and prunes expired buckets in scheduled event | Verified in test double | Storage failure returns 503 without lead write; scheduled cleanup assertion |
| T-011 | Automation | Added Cloudflare `scheduled` handler to tick each active/trial organization independently of browser traffic | Unit verified | Scheduled-event test sees each org ticked; live Cloudflare cron remains unverified |
| T-012 | BUG-001 | Updated remaining editor links/subtitles to use tenant-scoped public paths | Source/build verified | Typecheck/build pass; no live browser test in this session |

Latest validation in this session: 46 Vitest tests passed (12 files), `npm run typecheck` passed, `npm run build` passed, `git diff --check` passed. `npm run preflight` remains blocked by the placeholder D1 ID. No deploy or production DB write was attempted.

## Product transformation pass (2026-12-16)

| Task ID | Module | Work performed | Status | Verification |
|---|---|---|---|---|
| P-001 | Navigation / Responsive shell | Fixed the mobile Home destination so it opens `/home`; added route-aware active-state handling and `aria-current` to mobile and nested navigation. | Verified | `src/components/shell.test.ts` |
| P-002 | Navigation / Themes | Changed desktop active navigation styling to use the selected theme's accent tokens; opening a group no longer marks it as the current page. | Source/typecheck verified; shell visual review pending | TypeScript check passes; authenticated application shell was not visually reviewed in this pass |
| P-003 | Public pricing | Built pricing cards from the canonical All-in-One plan matrix; aligned monthly, yearly (10%), and biennial (20%) amounts, included seats, capacity limits, and add-on seat prices. | Verified | `src/lib/public-pricing.test.ts`; local public pricing preview |
| P-004 | Public site trust / product preview | Removed unsupported support-response and SLA claims from sample replies; labeled example metrics and routed preview actions to the support console without claiming a live session. | Verified | Source review and local public-page preview |
| P-005 | Design system | Updated the navigation specification to describe the implemented light hierarchical sidebar and theme-aware active colors. | Complete | Cross-checked against `src/components/shell.tsx`, `src/styles.css`, and `src/lib/theme.ts` |
| P-006 | Membership plans | Replaced duplicated tier values with selected-family plan-matrix values, corrected billing-term copy, removed unsupported popularity/SLA/feature claims, and made comparison icons accessible. | Verified | `src/lib/plan-comparison.test.ts`; local plan page showed yearly pricing and product-family changes without horizontal overflow |
| P-007 | Subscription activation | Moved tenant activation out of `/api/platform/*`; restricted activation to authorized owners/admins, allowed free All-in-One Launch only, rejected paid activation before writes, and batched free subscription/org updates. | Unit verified; external checkout unavailable | Free Launch activation and paid zero-amount bypass covered in `src/worker/security-isolation.test.ts`; payment provider is not configured |
| P-008 | Compliance | Replaced unsupported framework scores with organization-scoped operational counts and disclosed limits on export/erasure scope. | Unit/source verified; page layout pending visual review | `src/worker/compliance.test.ts`; no authenticated compliance-page browser review this pass |
| P-009 | Campaigns / Gmail delivery | Replaced inferred delivery metrics with database-backed counters; added server-side campaign and recipient search/pagination; made archive/trash actions explicit; removed invented wizard defaults; added persisted preview/reply-to settings and Gmail sender headers; blocked sends when content, audience, provider, or public tracking base is unavailable. | Source, delivery logic, and campaign summary/recipient route tests verified; authenticated UI review pending | Full suite: 62 tests passed, including campaign send guards, Gmail headers, org-scoped aggregates, recipient search, status filtering, and pagination; typecheck and production build passed; preflight blocked by placeholder D1 ID; no authenticated campaign browser session |
| P-010 | Marketing / Newsletters | Create an actual campaign draft from an editable starter template for each newsletter edition, persist its campaign ID, link the edition to the campaign editor, and show live campaign status when available. Replaced unsupported schedule/engagement claims with the actual draft workflow. | Source reviewed; authenticated workflow test pending | Requires `marketing.write` and `settings.write`; campaign API persistence exists; browser workflow not exercised |
| P-011 | Shell / Scheduler / Calls | Aligned the command bar and shared table/card surfaces to the supplied screen reference; replaced the fake public booking link and fixed-date slots with a labeled internal test preview; surfaced settings load/save errors; removed inactive calendar/reminder/Google Tasks toggles; added manual calls with search/pagination and assigned new logs to the signed-in owner. | Source and API regression test verified; authenticated UI workflow test pending | Full suite now has 63 tests; call API test covers validation, tenant/owner assignment, and persistence. Public booking/calendar sync remain unavailable; Twilio click-to-call is provider-gated and automatic phone-provider sync is not active |

### Module completion snapshot

This snapshot is a current verification tracker, not a release-completion claim. Previous reports contain historical browser-test assertions that were not rerun during this pass.

| Module group | UI / route inventory | API, persistence, permissions, and full workflow QA |
|---|---|---|
| Global shell, search, quick-create, notifications | Present; navigation and responsive active-state fixes in this pass | Partial; current pass covers route mapping and shell behavior only |
| Explore and Home dashboard | Present in the current route inventory | Not reverified in this pass |
| Companies, Contacts, Leads, Lists | Present in the current route inventory | Not reverified in this pass |
| Sales, Deals, Pipelines, Tasks, Calendar, Products | Sales calls now support manual persisted logs and the global shell retains configured Twilio click-to-call; scheduler is an internal template/test-preview flow | Dedicated authenticated UI verification remains open; public booking, calendar sync, and invitations are not implemented. Automatic sync from phone providers is unavailable. Deals, pipelines, tasks, and products remain not reverified |
| Marketing, Campaigns, Email, Forms, Landing Pages | Present; campaigns and newsletter draft linking changed in P-009/P-010 | Campaign send logic and Gmail headers have unit coverage; campaign list/recipient API route tests pass; authenticated newsletter/campaign UI workflow remains pending. Gmail is the only campaign delivery provider, and tracking requires a configured public base URL. Email/forms/landing-page workflows remain not reverified |
| Automation and Workflow Builder | Present in the current route inventory | Not reverified in this pass |
| Support, Inbox, Tickets, Chat, Knowledge Base | Present in the current route inventory | Public product-preview claims corrected; module workflows not reverified |
| Integrations and Administration | Present in the current route inventory | Provider credential-dependent behavior and full permission matrix not reverified |
| Reports and Analytics | Present in the current route inventory | Not reverified in this pass |

The current pass does not close the whole-product transformation. The module groups above remain open until their workflows, APIs and database behavior, permissions, validations, error/loading states, responsive layouts, and automated regression coverage are independently verified. Previous 46-route crawl results remain historical and were not rerun during this pass.

Latest validation: `npm test -- --reporter=dot` passed 63 tests in 17 files; `npm run typecheck`, `npm run build`, and `git diff --check` passed. `npm run preflight` remains blocked by the placeholder D1 ID. Local browser navigation to `/sales/scheduler` redirects to sign-in, so authenticated campaign/newsletter/scheduler/call workflows and live Gmail/calendar round-trips were not run.
