# CRM Automation and Workflow Report

The existing `tick(env, orgId)` processes due workflow runs, scheduled campaigns, and sequence enrollments. Before this remediation batch it was reachable through an authenticated user endpoint, while Wrangler declared a per-minute cron but the Worker exported no scheduled handler.

This session adds a named Cloudflare Worker `scheduled` handler. It loads active/trial organization IDs and invokes the existing tick once per organization, isolates tick failures so one tenant does not block another, then removes expired rate-limit buckets. A regression test validates that each returned organization is ticked and cleanup executes.

Workflow execution against D1, delayed action timing, provider delivery, retries, concurrent scheduler behavior, and duplicate side-effect behavior remain unverified in a live/isolated Cloudflare environment. The test double does not prove campaign or workflow business effects.
