# F4 — a cross-practice floor-consistency test is deferred, not built here

## .the fork

- the `enroll-impl-arch-defects` lane proposed an invariant, *"every practice that declares
  sdk-environment declares one floor, and the root pin is at or above it"*, enforced by a devtime
  test that reads every `src/practices/**/package.json` and asserts the floors agree
- its stated premise: #837, #838, #840, #841 are four reports of one missed bump
- options: (a) build the test in this pr · (b) defer it as a dream, and say why

## .taken, why

- (b). the premise is false: `git log -S "minVersion('0.1.5')"` → both declarers took `0.1.5`
  in one commit (#504, `4d26568`) and kept it together until this pr. the four issues are four
  sends of one ask after a new npm release, not a site missed in a bump. the proposed test would
  have stayed green through all of it
- the guard is still worth a home, generically: many deps repeat across practices (`sdk-logs`,
  `typescript`, `@aws-sdk/*`). but a test that grades every shared dep fails CLEAN: it reaches
  every practice's `package.json`, and any extant disagreement it surfaces becomes this pr's work.
  a version scoped to `sdk-environment` alone is a special case (`rule.forbid.special-case-fixes`)
- caught with the shape of the fix: `.dream/v2026_12_07.feature.shared-dep-floors-agree-across-practices.md`

## .rework

- clean: the test is a new file plus a fix per disagreement it surfaces; no caller in this pr leans
  on its absence

## .confidence: 90%, why not higher

- the call to defer rests on scope. a reviewer who weighs the guard above scope could want it now

## .where

- `.reviews/peer/5.1.execution.from_vision._.review.i003.*.r011._.given.by_peer.enroll-impl-arch-defects.md`, its second item

## .verdict

- awaits council
