# CRM API Validation Report

## Scope

Static review of API middleware and the affected public-resource/platform endpoints, plus Vitest requests through the Hono Worker using an in-memory D1 test double. No live API or D1 service was configured.

| Area | Validation | Result |
|---|---|---|
| Platform API unauthenticated access | Request to platform organizations endpoint without session | 401 in regression test |
| Tenant owner platform access | Tenant owner session requests platform API | 403 in regression test |
| Platform admin access | Platform-admin session requests platform API | 200 in regression test |
| Platform login privilege | Tenant owner credentials against platform login | 401; no platform-admin promotion in regression test |
| Public form scoped lookup | Two organizations share `contact` slug | Each scoped API returns its own form in regression test |
| Public form ambiguous legacy lookup | Shared slug without org ID | 409 `AMBIGUOUS_SLUG` in regression test |
| Public form submit | Scoped Org B submit | 201; Org B lead/submission/counter only in regression test |
| Public page lookup | Two orgs share `promo` slug | Scoped reads succeed; unscoped lookup returns 409 in regression test |
| Durable rate limit | 12 requests accepted, next blocked | 429 in D1 test double regression test |
| Rate-limit storage failure | D1 upsert throws | 503 and no lead write in regression test |

The full ~200-route API registry was not executed. Runtime status of unrelated routes remains **Not Verified**.
