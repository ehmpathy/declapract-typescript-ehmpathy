# F10 — the clamps run the command under `sh -c` and prove the upgrade by apply

- **fork:** a peer reviewer asks for more scenes: a plan run beside the apply in the adopter upgrade, a real remote that the fetch hint cures, the `npm run` banner, a non-`origin` remote, and a second old command shape
  - (a) add each scene to this pull
  - (b) keep the clamps as they are: the command runs under `sh -c`, the base is set by `update-ref`, and the upgrade is proven by `executeApply` twice
- **taken:** (b)
- **why:**
  - the wish is nano: a range fix and its clamp, red below the base and green on the pull. the clamps that prove the wish are in
  - `sh -c` is the shell `npm run` uses, so a bashism reds here too; the banner npm adds is npm's output, not this command's contract
  - the fetch hint is a plain `git fetch origin main`; a real remote scene proves git, not this practice
  - an apply that rewrites the old value and a second apply that changes no byte prove the upgrade lands; a plan run reads the same check
  - a remote not named `origin` and a second old command shape are the same fork as F01: the base is named in the command
  - each range clamp runs both shipped commands, the root and the template: the parity test pins that the two are equal, and the double run proves that each copy runs; the cost is one more set of temp repos, a few seconds
  - the aggregate `npm run test` path and a clean multi-commit green are covered by composition: the same command, one more commit in the pull
- **rework:** clean. each scene is an added case, and none changes the command
- **confidence 70%, why not higher:** a human first meets a red under `npm run`, and the banner there is not snapped
- **where:** `src/practices/conventional-commits/commitlint-squash-body.declapract.integration.test.ts` · `src/practices/conventional-commits/adopter-upgrade.declapract.integration.test.ts`
- **verdict:** open
