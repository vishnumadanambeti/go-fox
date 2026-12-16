# CRM Performance Report

## Measurements available from the production build

- Production build succeeded.
- Client output includes a 402.41 KB raw main entry chunk (about 102.90 KB gzip), CRM route chunk 242.11 KB raw (49.37 KB gzip), marketing route chunk 164.27 KB raw (33.50 KB gzip), and flow vendor chunk 247.52 KB raw (85.12 KB gzip).
- These are artifact sizes, not user-perceived latency measurements.
- No 1k/10k/50k dataset benchmark, D1 query-plan analysis, import/export timing, or browser rendering measurement was run.

The build reports a non-fatal Rolldown warning that a third-party `use no memo` module directive may not be preserved. Review compiler/runtime behavior before changing package or build configuration.
