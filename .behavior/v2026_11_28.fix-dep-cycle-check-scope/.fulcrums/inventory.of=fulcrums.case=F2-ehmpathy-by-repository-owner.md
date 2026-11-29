# F2 — "ehmpathy package" = `repository` owner is `ehmpathy`

## .the fork
how does the grader know a dep is ours, so it names each cycle for an upstream cure?
- (a) the dep's `package.json` `repository` url names `github.com/ehmpathy/…`
- (b) a declared list of owners (`ehmpathy`, `whodisio`, `whodis`) in `.dpdmrc.yaml`
- (c) the npm maintainer

## .taken
(a). it is read from data every published ehmpathy package already carries, needs no new config key, and matches the wish's word "ehmpathy package".

## .rework
clean. (b) adds one key and widens one predicate.

## .confidence
75%. whodis-sdk (`whodisio/whodis-sdk`) and simple-hmackey-auth (`whodis/simple-hmackey-auth`) share a maintainer with ehmpathy (`npm view … maintainers`). under (a) they show as third-party, counted, not named per cycle. if the wisher treats them as ours, (b) is the fix.

## .where
`1.vision.yield.md` § the contract · `case=2`

## .verdict
ruled by the director at vision approval (seed S1): (a) — ours = owner `ehmpathy` only; whodis-owned packages are third-party.
