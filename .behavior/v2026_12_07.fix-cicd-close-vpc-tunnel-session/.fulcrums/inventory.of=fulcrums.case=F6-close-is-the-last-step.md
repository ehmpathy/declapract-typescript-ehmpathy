# F6 — the close is the job's last step

- fork: place the close right after the work (before `alarm on failure` in deploy-sls assure), or last in the job
- taken: last
  - the alarm is gated on `failure()`; a close before it would make the alarm's correctness depend on how a `continue-on-error` failure feeds `failure()`, which the github contexts doc does not pin
  - last-in-job is also the shape the clamp can assert simply, for all three sites
- rework: clean
- confidence: 95%
- where: three close steps
- verdict: —
