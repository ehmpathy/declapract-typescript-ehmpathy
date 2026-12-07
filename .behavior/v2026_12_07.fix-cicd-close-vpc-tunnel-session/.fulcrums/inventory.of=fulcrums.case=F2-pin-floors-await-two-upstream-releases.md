# F2 — the pin floors await two upstream releases

- fork: ship the close step now with the extant floors, or wait for the floors that carry the close
- taken: wait. with today's floors, `--close` exits 2 `unknown option` on every run (ghlitch 0.4.0), or closes sigterm-only and leaks anyway (declastruct-aws 1.13.2). the step would be noise that claims a fix
- the chain:
  - declastruct-aws#149 → pr declastruct-aws#154 (open, unit + type checks green) → release R1
  - ghlitch#244 → `use.vpc.tunnel --close`, which declares `CLOSED` through declastruct-aws → release R2
  - this route: `cicd-service/best-practice/package.json` raises `declastruct-aws` to `minVersion(R1)` and declares `rhachet-roles-ghlitch` at `minVersion(R2)` (see F5 for why both live in cicd-service)
- rework: clean — two version strings
- confidence: 95% that the step must not ship before both floors exist
- where: `src/practices/cicd-service/best-practice/package.json`
- verdict: — (the route halts here at execution until R1 and R2 exist)
