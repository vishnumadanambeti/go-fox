# CRM Production Deployment Checklist

## Blockers

- [ ] Configure the correct production D1 `database_id` through the deployment owner; checked-in Wrangler value remains a placeholder.
- [ ] Run `npm run preflight`; current result is expected to fail until the D1 ID is corrected.
- [ ] Verify production OAuth/provider secrets and callback URLs in the provider consoles.
- [ ] Apply and verify the additive rate-limit index/table schema on an isolated D1 database before production.
- [ ] Verify cron invocation of the named `scheduled` handler in a staging Worker and inspect per-tenant failure logging.
- [ ] Perform staging browser/API regression and rollback rehearsal with test data.

## Verified in this workspace

- [x] TypeScript check (`npm run typecheck`, exit code 0).
- [x] Vitest suite.
- [x] Production build.
- [x] Build post-processing removes hidden `.dev.vars` from final distribution output.
- [x] No deployment or production database mutation performed.

Do not deploy until external configuration and staging verification are complete. This checklist is not deployment approval.
