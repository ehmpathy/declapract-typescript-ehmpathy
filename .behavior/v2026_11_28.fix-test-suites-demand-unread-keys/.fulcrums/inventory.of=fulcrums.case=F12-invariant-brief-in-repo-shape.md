# F12: the invariant brief keeps this repo's `define.invariant.*` shape

## .the fork
a reviewer asks the brief to carry an `[i00n]` id, to drop the test names from its `.enforcement` and evidence, and to itemize each assumption as an `[a00n]` entry in an inventory.
- (a) keep the repo's shape: no id, an `.enforcement` section that names the clamp tests, assumptions in a table inside the brief, now with a review-by date
- (b) start an itemized inventory (`inventory.of=invariant`, `inventory.of=assumption`) with ids, here, for one invariant

## .taken
(a). every `define.invariant.*` brief in `.agent/repo=.this/role=any/briefs/` has no id, and each names its clamp test under `.enforcement` (`define.invariant.github-environment-set.md` names `github-environment-set.declapract.test.ts`). the declaration itself (`.what`, `.invariant`, boundary cases) names no enforcement. (b) would make this the one brief of its kind with ids and an inventory no peer brief joins; a repo-wide migration to itemized inventories is its own change.

## .rework
clean: one brief, plus a citation in the integration test's jsdoc.

## .confidence
80%. the open part is whether the director wants this repo to begin itemized inventories with this invariant.

## .where
`.agent/repo=.this/role=any/briefs/define.invariant.test-suites-demand-only-own-keys.md`

## .verdict
open — for the director at the end.
