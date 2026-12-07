# F11 — four level-3 verification points are kept as they are

## .the fork

- `enroll-verif-snapshot-coverage` and `enroll-verif-snapshot-blemishes`, round 1. four points are
  not code repairs here:
  1. the runtime critipath (a cold burst asks aws once) has only a proxy test: the floor is at or
     above `0.1.7`
  2. the `[case7]` plan reads `[NO_CHANGE]` while a below-the-floor `devDependencies` copy stays
  3. the plan between the applies, after one apply leaves the raw marker, is not snapped
  4. the plan diff for an absent dep marks `@aws-sdk/client-iam` changed, though its only change is
     a comma that drops out; and the bare-call clamp snaps no list of the pairs it checked
- options: (a) build each now · (b) keep each as is, with the edge named and caught

## .taken, why

- (b) for all four.
  1. the burst runs in `ehmpathy/sdk-environment`, which this route may not touch. the catalog now
     says "delegated upstream", and the [case0] guard keeps every declared floor at or above the
     fix release. a real burst test would call the aws account api, and it already runs upstream
  2. the stale copy is declapract's blind spot: `check.minVersion` grades `dependencies` only. no
     harm ships, since a runtime resolves `dependencies`. the fix is a bad-practice that flags the
     line, caught as `.dream/v2026_12_07.feature.flag-a-stale-sdk-environment-devdependency.md`,
     and the release notes and the commit body name the line to drop
  3. the middle plan exists only for one declarer alone, which no shipped usecase runs (every
     usecase has both, and one apply lands the floor). a third plan per scene costs ~2s for a shape
     outside every adopter's path
  4. the comma diff is declapract's own output (`.dream/v2026_12_07.reseed.declapract-plan-diff-labels-name-the-check.md`
     names that family). the bare-call clamp's [t0] self-test proves what it reads, and a snapshot
     of its pairs would list every bin of every template in a file that changes with each practice

## .rework

- clean for 3 and 4: one more plan per scene, one more snapshot
- dirty for 2 if the council wants the flag now: a new declaration, its fixture and acceptance
  cases, and an answer for this repo's own self-applied devDependency

## .confidence: 80%, why not higher

- a peer reads "clean" beside a stale line as a surprise; the release notes may not reach every
  adopter

## .where

- `.reviews/peer/5.3.verification._.review.i002.*.r010._.given.by_peer.enroll-verif-snapshot-coverage.md`
- `.reviews/peer/5.3.verification._.review.i002.*.r011._.given.by_peer.enroll-verif-snapshot-blemishes.md`

## .verdict

- awaits council
