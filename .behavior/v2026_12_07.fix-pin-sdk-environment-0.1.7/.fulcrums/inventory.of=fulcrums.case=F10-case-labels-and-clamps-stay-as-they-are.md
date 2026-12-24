# F10 — the case labels repeat per declarer, and the two widened clamps stay in this pr

## .the fork

- verification round 1, two nitpicks:
  - `ergo-acceptance-journey-coverage`: the `[caseN]` tokens repeat across declarers; put the
    declarer in the token
  - `behavior-experience-coverage`: the two widened clamps (#672 bins, #656 imports) have no entry
    in this wish's catalog; split them to their own wishes or confirm with the wisher
- options: (a) take both · (b) keep the labels and keep the clamps here

## .taken, why

- (b) for both.
  - labels: each `given` title names its practice, so the run output reads. a token change would
    rename every extant snapshot key in the suite for a label. the case number names the catalog
    cell, and a cell is per behavior, never per declarer
  - clamps: they prove the wish's "and any other" practice, that the floor reaches each practice
    that imports or calls sdk-environment (F5). a split would leave serverless, node-service and
    persist-with-rds unproven

## .rework

- clean: a rename of the tokens plus one re-snap; or a move of each clamp to its own pr with its
  own catalog

## .confidence: 82%, why not higher

- a reader who scans only the case tokens must read the title to tell the declarer apart
- the clamps carry the names of two older issues, which can read as scope drift to a wisher

## .where

- `.reviews/peer/5.3.verification._.review.i001.*.r004._.given.by_peer.ergo-acceptance-journey-coverage.report.md`, nitpick.1
- `.reviews/peer/5.3.verification._.review.i001.*.r005._.given.by_peer.behavior-experience-coverage.report.md`, nitpick.1

## .verdict

- clamps, ruled by the commander: the #656 import scan (`.js` + `require()`) splits out of #999,
  reverted here and caught as `.dream/v2026_12_07.reseed.template-import-clamp-scans-js-and-require.md`.
  the #672 bare-call clamp stays
- labels: awaits council
