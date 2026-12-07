# F8 — one shared declarer-scan transformer is deferred, not extracted here

## .the fork

- the `enroll-impl-arch-defects` lane (round 5, its fourth item): `getFloorOf` and `getAllDeclarers`
  in the floor suite repeat what the bin and import clamps read; extract one
  `getAllPracticesThatDeclareDep({ dep })` into `src/utils`, shared by all three
- options: (a) extract now, and repoint the two clamps · (b) keep each reader local; record the
  extraction as the shape of the shared-floor dream

## .taken, why

- (b). the three readers answer three different questions over one file:
  - the import clamp counts deps a `package.json.declapract.ts` writes in code, and skips an
    `.ifInstalled()` floor, since a floor installs naught
  - the bin clamp counts `dependencies` and `devDependencies` by key, across the practices present
    in every usecase with the caller
  - the floor suite reads the floor value itself
  one transformer that serves all three needs a mode per caller, which is three readers behind one
  name. the honest shared seam is the dream's repo-wide floor-agreement test, which needs exactly
  the floor reader
- an extraction here repoints two suites this pr only widens, a ripple the CLEAN test refuses
  (`rule.always.fix-forward-under-scouts-honor`)

## .rework

- clean: one file in `src/utils`, three call sites repointed

## .confidence: 85%, why not higher

- the bin clamp and the floor suite do read the same template by the same path; a narrow
  `getOnePracticePackageJson` share between those two is cheap

## .where

- `.reviews/peer/5.1.execution.from_vision._.review.i005.*.r011._.given.by_peer.enroll-impl-arch-defects.md`, item 4
- dream: `.dream/v2026_12_07.feature.shared-dep-floors-agree-across-practices.md`, its fix shape

## .verdict

- awaits council
