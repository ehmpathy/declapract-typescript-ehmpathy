# F4 — a failed close marks the step, never the job

- fork: `continue-on-error: true`, or `|| true` in the run line, or let a failed close fail the job
- taken: `continue-on-error: true` plus `timeout-minutes: 2`
  - the issue requires a failed close not to fail the job
  - `|| true` buries the error behind a green step (failhide); `continue-on-error` keeps outcome `failure` and conclusion `success`, so the annotation shows
  - `timeout-minutes` answers github's own caveat on `always()`: a hung step under it can stall the job to its timeout
- rework: clean
- confidence: 92%
- where: three close steps
- verdict: —
