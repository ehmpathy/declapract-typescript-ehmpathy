# inventory.of=fulcrums — v2026_12_07.fix-cicd-close-vpc-tunnel-session

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F1-close-verb-is-a-flag-on-use-vpc-tunnel | the close is `use.vpc.tunnel --close`, not a peer skill | clean | best-guessed | 80% |
| F2-pin-floors-await-two-upstream-releases | the ghlitch + declastruct-aws floors are unknown until both ship | clean | open — blocks ship | 95% |
| F3-close-gate-reads-the-open-step-outcome | the close runs iff the open step ran, read off its outcome | clean | best-guessed | 90% |
| F4-close-failure-via-continue-on-error | a failed close marks the step, never the job | clean | best-guessed | 92% |
| F5-ghlitch-floor-lives-in-cicd-service | the close-capable ghlitch floor is declared in cicd-service, not rhachet | clean | best-guessed | 85% |
| F6-close-is-the-last-step | the close sits after every other step, the pagerduty alarm included | clean | best-guessed | 95% |
| F8-ship-only-after-both-upstream-releases | the pr merges only once declastruct-aws (#154) and ghlitch (#244) releases exist and the floors name them | clean | best-guessed | 90% |
| F9-ahbode-grant-is-not-a-merge-gate | ahbode/infrastructure#145 is not a gate for this pr; the close is harmless (c6) until the grant lands | clean | best-guessed | 85% |
| F10-c18-ask-stays-a-dream-not-a-gh-comment | the ghlitch#244 ask is caught as a reseed dream, not posted to github by this route | clean | best-guessed | 80% |
| F11-no-whole-workflow-snapshot | the declapract exact-match check is the whole-file guard; the clamp snapshots only the parsed close steps | clean | best-guessed | 88% |
| F12-leak-rule-stays-in-the-clamp-docblock | the open-needs-a-close rule is declared in the clamp header; this repo has no invariant inventory to add it to | clean | best-guessed | 82% |
| F13-three-wet-copies-no-post-action | three template copies plus a clamp, no repo-local post action | clean | best-guessed | 80% |
| F14-real-service-proof-of-the-close-is-upstream | the real session end is proven in declastruct-aws and ghlitch; this repo proves the template, clamp, apply, and links run evidence in the pr | clean | best-guessed | 78% |
| F15-floor-pair-critipaths-wait-for-the-floors | c11 and the shared raise of both floors in c18 land with the floors, since a test of a placeholder version asserts a guess | clean | best-guessed | 85% |
| F16-open-to-close-snapshot-is-step-names-only | the open-to-close snapshot records step names; the close is snapped whole in its own entry | clean | best-guessed | 80% |
| F17-close-snapshot-prints-in-jest-format-at-each-site | the close snapshot keeps jest format and one entry per site, with no custom serializer and no dedupe | clean | best-guessed | 75% |
| F7-split-floors-close-fails-loud | under split floors (ghlitch at floor, declastruct-aws below) the close fails loud; ghlitch#244 owes it | clean | best-guessed — ask owed to ghlitch#244 | 75% |
