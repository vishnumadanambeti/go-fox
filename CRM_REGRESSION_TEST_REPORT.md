# CRM Regression Test Report

**Latest run:** `npm test -- --reporter=dot`
**Result:** 12 test files passed; 46 tests passed.

The suite includes regression coverage for public form/page tenant isolation, form submissions/counters, platform role restrictions and owner-login rejection, D1-backed rate-limit thresholds/storage outage, and scheduler iteration/cleanup. `npm run typecheck` passed with exit code 0, and `npm run build` passed with a non-fatal third-party Rolldown directive warning.

No full browser E2E suite was run during this session. Existing claims in other working-tree documents are not independently verified here.
