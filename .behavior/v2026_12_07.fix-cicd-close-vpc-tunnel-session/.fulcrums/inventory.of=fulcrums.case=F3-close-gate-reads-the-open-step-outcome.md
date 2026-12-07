# F3 — the close gate reads the open step's outcome

- fork: `if: always()` alone (the issue's shape), or `always()` plus a check that the open ran
- taken: `if: always() && steps.vpc-tunnel-open.outcome && steps.vpc-tunnel-open.outcome != 'skipped'`
  - bare `always()` runs `npx rhx` after a failed cache restore or with `needs-vpn-for-acceptance: false`, which fails and paints a false annotation on green runs
  - github documents `skipped` as an outcome value but not whether a step that never ran is present in `steps`; the guard is true only for success, failure, or cancelled, under either interpretation
  - it reuses the open's gate rather than repeat `inputs.needs-vpn-for-acceptance`
- rework: clean — one expression per site
- confidence: 90%; the unverified half (presence of a skipped step) is neutralized by the guard
- where: three close steps
- verdict: —
