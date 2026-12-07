# F7 — the floor suite keeps every catalog cell, not only below-the-floor

## .the fork

- the `enroll-impl-arch-defects` lane (round 5, its fifth item): cases 2–6 (range, absent, at, above,
  linked) test declapract's `minVersion` semantics, not this repo's practice; keep [case0] and [case1],
  drop the rest or merge them into one parameterized test
- the `enroll-impl-behavior-intent` lane asked for the opposite in round 4 (its second blocker: the
  absent and linked cells untested) and round 5 (its second and third items: the clean cells must
  assert a positive `[NO_CHANGE]`, and the both-declarer cell must run)
- options: (a) keep every cell the vision's `case=_` names · (b) keep only below-the-floor and agreement

## .taken, why

- (a). each cell is an entry of the experience catalog the vision was approved on, and
  `rule.require.experience-catalog-evolution` owes each catalog critipath a real test by verification.
  case=2 (at the floor stays clean) is a critipath, so the at-floor cell cannot go
- the cells prove what an adopter of THIS practice meets, through this repo's templates: a floor
  template that read `.ifInstalled()`, or sat under `devDependencies`, would change the absent and
  devDep verdicts with no change to declapract. that is this repo's surface
- the cost is bounded: 45 tests, 71s, inside one suite well under the 420s bound; the every-declarer
  cell runs over a two-practice fixture use case, not the whole usecase
- two reviewers that demand opposites is the sanctioned escalation; the catalog settles it

## .rework

- clean: drop cases 2, 5, 6 (alterpaths) if the council prefers the lean set; the at-floor cell stays

## .confidence: 88%, why not higher

- a declapract upgrade that changes `minVersion` on ranges would redden case2 in this repo, which is
  noise to a reader who only owns the floor value

## .where

- `.reviews/peer/5.1.execution.from_vision._.review.i005.*.r011._.given.by_peer.enroll-impl-arch-defects.md`, item 5
- `.reviews/peer/5.1.execution.from_vision._.review.i005.*.r010._.given.by_peer.enroll-impl-behavior-intent.md`, items 2–3

## .update, verification round 1

- the verification lanes (`ergo-contract-snapshots`, `ergo-acceptance-journey-coverage`) required a
  snapshot of every cell, and the arch lane's brittleness case is met by the mask, so every cell
  now snaps (`asSceneRecord`). the keep-every-cell choice stands; the snap choice follows the
  verification rule

## .verdict

- awaits council
